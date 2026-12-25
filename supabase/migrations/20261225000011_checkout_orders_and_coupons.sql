-- Phase 08: Checkout & Order Management System
-- Forward-only migration: idempotency, order address snapshots, staff-only internal notes,
-- inventory commitment/release flags, atomic server-side coupon validation, order placement,
-- customer cancellation, and validated admin order-status transitions.

-- 1. Orders: idempotency key + atomic inventory lifecycle flags
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS idempotency_key text,
  ADD COLUMN IF NOT EXISTS inventory_committed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS inventory_released boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_user_idempotency
  ON public.orders (user_id, idempotency_key)
  WHERE user_id IS NOT NULL AND idempotency_key IS NOT NULL;

-- 2. Order addresses: snapshot division, email, and delivery instructions
ALTER TABLE public.order_addresses
  ADD COLUMN IF NOT EXISTS division text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS delivery_instructions text;

-- 3. Staff-only internal notes table (strictly isolated from customer reads)
CREATE TABLE IF NOT EXISTS public.order_internal_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  note text NOT NULL CHECK (btrim(note) <> ''),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_internal_notes_order
  ON public.order_internal_notes (order_id, created_at DESC);

ALTER TABLE public.order_internal_notes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.order_internal_notes FROM anon;
GRANT SELECT, INSERT, DELETE ON TABLE public.order_internal_notes TO authenticated;

DROP POLICY IF EXISTS order_internal_notes_select_staff ON public.order_internal_notes;
CREATE POLICY order_internal_notes_select_staff
  ON public.order_internal_notes
  FOR SELECT
  TO authenticated
  USING ((SELECT public.is_admin_or_staff()));

DROP POLICY IF EXISTS order_internal_notes_insert_staff ON public.order_internal_notes;
CREATE POLICY order_internal_notes_insert_staff
  ON public.order_internal_notes
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT public.is_admin_or_staff()) AND created_by = (SELECT auth.uid()));

DROP POLICY IF EXISTS order_internal_notes_delete_staff ON public.order_internal_notes;
CREATE POLICY order_internal_notes_delete_staff
  ON public.order_internal_notes
  FOR DELETE
  TO authenticated
  USING ((SELECT public.is_admin_or_staff()));

-- 4. Upgrade order status history trigger to capture transaction-local notes
CREATE OR REPLACE FUNCTION public.log_order_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_note text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.order_status_history (order_id, old_status, new_status, note, changed_by)
    VALUES (NEW.id, NULL, NEW.order_status, 'Order created', auth.uid());
  ELSIF TG_OP = 'UPDATE' AND OLD.order_status IS DISTINCT FROM NEW.order_status THEN
    v_note := NULLIF(btrim(current_setting('app.order_status_note', true)), '');
    INSERT INTO public.order_status_history (order_id, old_status, new_status, note, changed_by)
    VALUES (NEW.id, OLD.order_status, NEW.order_status, v_note, auth.uid());
  END IF;
  RETURN NEW;
END;
$function$;

-- 5. Server-side helper: compute coupon discount against a trusted server subtotal
CREATE OR REPLACE FUNCTION public._compute_coupon_discount(
  p_coupon public.coupons,
  p_subtotal numeric
)
RETURNS numeric
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO ''
AS $function$
DECLARE
  v_discount numeric;
BEGIN
  IF p_coupon.discount_type = 'percentage'::public.discount_type_enum THEN
    v_discount := round((p_subtotal * p_coupon.discount_value) / 100.0, 2);
    IF p_coupon.max_discount IS NOT NULL AND v_discount > p_coupon.max_discount THEN
      v_discount := round(p_coupon.max_discount, 2);
    END IF;
  ELSE
    v_discount := round(p_coupon.discount_value, 2);
  END IF;

  IF v_discount > p_subtotal THEN
    v_discount := round(p_subtotal, 2);
  END IF;
  IF v_discount < 0 THEN
    v_discount := 0;
  END IF;
  RETURN v_discount;
END;
$function$;

REVOKE ALL ON FUNCTION public._compute_coupon_discount(public.coupons, numeric) FROM PUBLIC, anon, authenticated;

-- 6. RPC: validate_checkout_coupon — computes live subtotal strictly from user's server cart
CREATE OR REPLACE FUNCTION public.validate_checkout_coupon(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_code text := upper(btrim(COALESCE(p_code, '')));
  v_coupon public.coupons%ROWTYPE;
  v_cart_id uuid;
  v_subtotal numeric := 0;
  v_user_uses integer := 0;
  v_discount numeric := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  IF v_code = '' THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error_code', 'EMPTY_CODE',
      'error_message', 'Please enter a coupon code.'
    );
  END IF;

  SELECT id INTO v_cart_id FROM public.carts WHERE user_id = v_uid;
  IF v_cart_id IS NULL THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error_code', 'CART_EMPTY',
      'error_message', 'Add items to your bag before applying a coupon.'
    );
  END IF;

  SELECT COALESCE(sum(round((p.price + COALESCE(pv.price_adjustment, 0)) * ci.quantity, 2)), 0)
  INTO v_subtotal
  FROM public.cart_items ci
  JOIN public.products p ON p.id = ci.product_id AND p.is_active = true
  LEFT JOIN public.product_variants pv
    ON pv.id = ci.variant_id AND pv.product_id = p.id AND pv.is_active = true
  WHERE ci.cart_id = v_cart_id
    AND (ci.variant_id IS NULL OR pv.id IS NOT NULL);

  IF v_subtotal <= 0 THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error_code', 'CART_EMPTY',
      'error_message', 'Your shopping bag has no available items.'
    );
  END IF;

  SELECT * INTO v_coupon FROM public.coupons WHERE upper(code) = v_code;
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error_code', 'NOT_FOUND',
      'error_message', 'That coupon code was not found.'
    );
  END IF;

  IF NOT v_coupon.is_active THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error_code', 'INACTIVE',
      'error_message', 'This coupon is no longer active.'
    );
  END IF;

  IF v_coupon.start_at IS NOT NULL AND v_coupon.start_at > now() THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error_code', 'NOT_STARTED',
      'error_message', 'This coupon is not active yet.'
    );
  END IF;

  IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at <= now() THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error_code', 'EXPIRED',
      'error_message', 'This coupon has expired.'
    );
  END IF;

  IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error_code', 'USAGE_LIMIT_REACHED',
      'error_message', 'This coupon has reached its maximum usage limit.'
    );
  END IF;

  IF v_coupon.per_user_limit IS NOT NULL THEN
    SELECT count(*) INTO v_user_uses
    FROM public.coupon_redemptions
    WHERE coupon_id = v_coupon.id AND user_id = v_uid;

    IF v_user_uses >= v_coupon.per_user_limit THEN
      RETURN jsonb_build_object(
        'valid', false,
        'error_code', 'USER_LIMIT_REACHED',
        'error_message', 'You have already used this coupon the maximum number of times.'
      );
    END IF;
  END IF;

  IF v_subtotal < v_coupon.min_order_amount THEN
    RETURN jsonb_build_object(
      'valid', false,
      'error_code', 'MIN_ORDER_NOT_MET',
      'error_message', 'Add ৳' || round(v_coupon.min_order_amount - v_subtotal, 0)::text
        || ' more to use code ' || v_coupon.code || '.',
      'min_order_amount', v_coupon.min_order_amount
    );
  END IF;

  v_discount := public._compute_coupon_discount(v_coupon, v_subtotal);

  RETURN jsonb_build_object(
    'valid', true,
    'code', v_coupon.code,
    'description', v_coupon.description,
    'discount_type', v_coupon.discount_type,
    'discount_value', v_coupon.discount_value,
    'max_discount', v_coupon.max_discount,
    'min_order_amount', v_coupon.min_order_amount,
    'subtotal', v_subtotal,
    'discount_amount', v_discount
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.validate_checkout_coupon(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.validate_checkout_coupon(text) TO authenticated;

-- 7. RPC: place_order — atomic server-trusted order placement
CREATE OR REPLACE FUNCTION public.place_order(
  p_idempotency_key text,
  p_address_id uuid DEFAULT NULL,
  p_shipping_full_name text DEFAULT NULL,
  p_shipping_phone text DEFAULT NULL,
  p_shipping_email text DEFAULT NULL,
  p_shipping_division text DEFAULT NULL,
  p_shipping_district text DEFAULT NULL,
  p_shipping_city text DEFAULT NULL,
  p_shipping_area text DEFAULT NULL,
  p_shipping_address_line text DEFAULT NULL,
  p_shipping_postal_code text DEFAULT NULL,
  p_delivery_instructions text DEFAULT NULL,
  p_shipping_method_code text DEFAULT 'standard',
  p_payment_method public.payment_method_enum DEFAULT 'cod',
  p_coupon_code text DEFAULT NULL,
  p_customer_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_idem text := btrim(COALESCE(p_idempotency_key, ''));
  v_existing public.orders%ROWTYPE;

  v_addr public.addresses%ROWTYPE;
  v_full_name text;
  v_phone text;
  v_phone_clean text;
  v_email text;
  v_division text;
  v_district text;
  v_city text;
  v_area text;
  v_address_line text;
  v_postal_code text;
  v_delivery_instructions text;

  v_pm public.payment_methods%ROWTYPE;
  v_zone public.shipping_zones%ROWTYPE;
  v_method public.shipping_methods%ROWTYPE;
  v_cart_id uuid;

  v_item_count integer := 0;
  v_subtotal numeric := 0;
  v_discount_amount numeric := 0;
  v_zone_fee numeric := 0;
  v_shipping_amount numeric := 0;
  v_tax_amount numeric := 0;
  v_total_amount numeric := 0;

  v_coupon public.coupons%ROWTYPE;
  v_coupon_applied boolean := false;
  v_coupon_code text := upper(btrim(COALESCE(p_coupon_code, '')));
  v_user_uses integer := 0;

  v_order public.orders%ROWTYPE;
  v_row record;
  v_unit_price numeric;
  v_line_total numeric;
  v_variant_snapshot jsonb;
  v_primary_img text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  IF v_idem = '' OR length(v_idem) > 128 THEN
    RAISE EXCEPTION 'INVALID_IDEMPOTENCY_KEY' USING ERRCODE = '22023';
  END IF;

  -- Serialize duplicate submissions from the same customer + idempotency key
  PERFORM pg_advisory_xact_lock(hashtextextended(v_uid::text || ':' || v_idem, 0));

  SELECT * INTO v_existing
  FROM public.orders
  WHERE user_id = v_uid AND idempotency_key = v_idem;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'order_id', v_existing.id,
      'order_number', v_existing.order_number,
      'order_status', v_existing.order_status,
      'payment_status', v_existing.payment_status,
      'payment_method', v_existing.payment_method,
      'subtotal', v_existing.subtotal,
      'discount_amount', v_existing.discount_amount,
      'shipping_amount', v_existing.shipping_amount,
      'total_amount', v_existing.total_amount,
      'currency', v_existing.currency,
      'deduplicated', true
    );
  END IF;

  -- Verify payment method against DB config (Phase 08 boundary: COD only; gateways activate in Phase 09)
  SELECT * INTO v_pm
  FROM public.payment_methods
  WHERE code = p_payment_method AND is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_METHOD_UNAVAILABLE' USING ERRCODE = '22023';
  END IF;

  IF p_payment_method <> 'cod'::public.payment_method_enum THEN
    RAISE EXCEPTION 'PAYMENT_METHOD_PHASE09_PENDING' USING ERRCODE = '22023';
  END IF;

  -- Resolve shipping address snapshot (saved address owned by auth.uid(), or inline form fields)
  IF p_address_id IS NOT NULL THEN
    SELECT * INTO v_addr
    FROM public.addresses
    WHERE id = p_address_id AND user_id = v_uid;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'ADDRESS_NOT_FOUND' USING ERRCODE = '42501';
    END IF;

    v_full_name := btrim(v_addr.full_name);
    v_phone := btrim(v_addr.phone);
    v_division := NULLIF(btrim(COALESCE(v_addr.division, '')), '');
    v_district := btrim(v_addr.district);
    v_city := btrim(v_addr.city);
    v_area := NULLIF(btrim(COALESCE(v_addr.area, '')), '');
    v_address_line := btrim(v_addr.address_line);
    v_postal_code := NULLIF(btrim(COALESCE(v_addr.postal_code, '')), '');
  ELSE
    v_full_name := btrim(COALESCE(p_shipping_full_name, ''));
    v_phone := btrim(COALESCE(p_shipping_phone, ''));
    v_division := NULLIF(btrim(COALESCE(p_shipping_division, '')), '');
    v_district := btrim(COALESCE(p_shipping_district, ''));
    v_city := btrim(COALESCE(p_shipping_city, ''));
    v_area := NULLIF(btrim(COALESCE(p_shipping_area, '')), '');
    v_address_line := btrim(COALESCE(p_shipping_address_line, ''));
    v_postal_code := NULLIF(btrim(COALESCE(p_shipping_postal_code, '')), '');
  END IF;

  v_email := NULLIF(btrim(COALESCE(p_shipping_email, '')), '');
  v_delivery_instructions := NULLIF(btrim(COALESCE(p_delivery_instructions, '')), '');
  v_phone_clean := regexp_replace(v_phone, '[\s\-]+', '', 'g');

  IF v_full_name = '' OR length(v_full_name) < 2 THEN
    RAISE EXCEPTION 'INVALID_RECIPIENT_NAME' USING ERRCODE = '22023';
  END IF;
  IF v_phone_clean !~ '^(\+?88)?01[3-9][0-9]{8}$' THEN
    RAISE EXCEPTION 'INVALID_BD_PHONE' USING ERRCODE = '22023';
  END IF;
  IF v_district = '' OR v_city = '' OR v_address_line = '' OR length(v_address_line) < 5 THEN
    RAISE EXCEPTION 'INVALID_ADDRESS' USING ERRCODE = '22023';
  END IF;
  IF v_postal_code IS NOT NULL AND v_postal_code !~ '^[0-9]{4}$' THEN
    RAISE EXCEPTION 'INVALID_POSTAL_CODE' USING ERRCODE = '22023';
  END IF;

  -- Match shipping zone strictly from active DB shipping_zones by district
  SELECT * INTO v_zone
  FROM public.shipping_zones
  WHERE is_active = true
    AND EXISTS (
      SELECT 1 FROM unnest(districts) AS d
      WHERE lower(btrim(d)) = lower(v_district)
    )
  ORDER BY delivery_fee ASC
  LIMIT 1;

  IF NOT FOUND THEN
    SELECT * INTO v_zone
    FROM public.shipping_zones
    WHERE is_active = true
      AND EXISTS (
        SELECT 1 FROM unnest(districts) AS d
        WHERE lower(btrim(d)) = 'other'
      )
    ORDER BY delivery_fee ASC
    LIMIT 1;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPPING_ZONE_UNAVAILABLE' USING ERRCODE = '22023';
  END IF;

  -- Resolve shipping method strictly from DB shipping_methods
  SELECT * INTO v_method
  FROM public.shipping_methods
  WHERE is_active = true AND code = lower(btrim(COALESCE(p_shipping_method_code, 'standard')));

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPPING_METHOD_UNAVAILABLE' USING ERRCODE = '22023';
  END IF;

  IF v_method.code = 'express' AND lower(btrim(v_zone.zone_name)) <> 'inside dhaka' THEN
    RAISE EXCEPTION 'EXPRESS_DHAKA_ONLY' USING ERRCODE = '22023';
  END IF;

  -- Lock customer's cart
  SELECT id INTO v_cart_id
  FROM public.carts
  WHERE user_id = v_uid
  FOR UPDATE;

  IF v_cart_id IS NULL THEN
    RAISE EXCEPTION 'CART_EMPTY' USING ERRCODE = '22023';
  END IF;

  -- Lock cart items + inventory rows in deterministic order to eliminate deadlocks & overselling
  FOR v_row IN
    SELECT
      ci.id AS cart_item_id,
      ci.product_id,
      ci.variant_id,
      ci.quantity,
      p.name AS product_name,
      p.sku AS product_sku,
      p.price AS product_price,
      p.thumbnail_url,
      p.is_active AS product_active,
      pv.variant_name,
      pv.sku AS variant_sku,
      pv.color AS variant_color,
      pv.size AS variant_size,
      pv.price_adjustment,
      pv.is_active AS variant_active,
      pv.product_id AS variant_product_id
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id
    LEFT JOIN public.product_variants pv ON pv.id = ci.variant_id
    WHERE ci.cart_id = v_cart_id
    ORDER BY ci.product_id, ci.variant_id NULLS FIRST
  LOOP
    v_item_count := v_item_count + 1;

    IF NOT v_row.product_active THEN
      RAISE EXCEPTION 'PRODUCT_UNAVAILABLE:%', v_row.product_name USING ERRCODE = '23514';
    END IF;

    IF v_row.variant_id IS NOT NULL AND (
      v_row.variant_active IS DISTINCT FROM true
      OR v_row.variant_product_id IS DISTINCT FROM v_row.product_id
    ) THEN
      RAISE EXCEPTION 'VARIANT_UNAVAILABLE:%', v_row.product_name USING ERRCODE = '23514';
    END IF;

    DECLARE
      v_inv public.inventory%ROWTYPE;
    BEGIN
      SELECT * INTO v_inv
      FROM public.inventory
      WHERE product_id = v_row.product_id
        AND variant_id IS NOT DISTINCT FROM v_row.variant_id
      FOR UPDATE;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'INSUFFICIENT_STOCK:%:0', v_row.product_name USING ERRCODE = '23514';
      END IF;

      IF (v_inv.stock_quantity - v_inv.reserved_quantity) < v_row.quantity THEN
        RAISE EXCEPTION 'INSUFFICIENT_STOCK:%:%',
          v_row.product_name,
          GREATEST(0, v_inv.stock_quantity - v_inv.reserved_quantity)
          USING ERRCODE = '23514';
      END IF;
    END;

    v_unit_price := round(v_row.product_price + COALESCE(v_row.price_adjustment, 0), 2);
    v_line_total := round(v_unit_price * v_row.quantity, 2);
    v_subtotal := round(v_subtotal + v_line_total, 2);
  END LOOP;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION 'CART_EMPTY' USING ERRCODE = '22023';
  END IF;

  -- Lock & re-validate coupon strictly on server
  IF v_coupon_code <> '' THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE upper(code) = v_coupon_code
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'COUPON_NOT_FOUND' USING ERRCODE = '22023';
    END IF;
    IF NOT v_coupon.is_active THEN
      RAISE EXCEPTION 'COUPON_INACTIVE' USING ERRCODE = '22023';
    END IF;
    IF v_coupon.start_at IS NOT NULL AND v_coupon.start_at > now() THEN
      RAISE EXCEPTION 'COUPON_NOT_STARTED' USING ERRCODE = '22023';
    END IF;
    IF v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at <= now() THEN
      RAISE EXCEPTION 'COUPON_EXPIRED' USING ERRCODE = '22023';
    END IF;
    IF v_coupon.usage_limit IS NOT NULL AND v_coupon.used_count >= v_coupon.usage_limit THEN
      RAISE EXCEPTION 'COUPON_USAGE_LIMIT' USING ERRCODE = '22023';
    END IF;
    IF v_coupon.per_user_limit IS NOT NULL THEN
      SELECT count(*) INTO v_user_uses
      FROM public.coupon_redemptions
      WHERE coupon_id = v_coupon.id AND user_id = v_uid;

      IF v_user_uses >= v_coupon.per_user_limit THEN
        RAISE EXCEPTION 'COUPON_USER_LIMIT' USING ERRCODE = '22023';
      END IF;
    END IF;
    IF v_subtotal < v_coupon.min_order_amount THEN
      RAISE EXCEPTION 'COUPON_MIN_ORDER:%', v_coupon.min_order_amount USING ERRCODE = '22023';
    END IF;

    v_discount_amount := public._compute_coupon_discount(v_coupon, v_subtotal);
    v_coupon_applied := true;
  END IF;

  -- Server-trusted shipping calculation
  v_zone_fee := CASE
    WHEN v_zone.free_shipping_threshold IS NOT NULL AND v_subtotal >= v_zone.free_shipping_threshold
      THEN 0
    ELSE v_zone.delivery_fee
  END;
  v_shipping_amount := round(v_zone_fee + v_method.base_fee, 2);
  v_tax_amount := 0;
  v_total_amount := round((v_subtotal - v_discount_amount) + v_shipping_amount + v_tax_amount, 2);

  -- Create order (order_number + initial status history handled by triggers)
  INSERT INTO public.orders (
    order_number,
    user_id,
    shipping_zone_id,
    shipping_method_id,
    coupon_id,
    coupon_code_snapshot,
    subtotal,
    discount_amount,
    shipping_amount,
    tax_amount,
    total_amount,
    currency,
    payment_method,
    payment_status,
    order_status,
    customer_note,
    idempotency_key
  )
  VALUES (
    '',
    v_uid,
    v_zone.id,
    v_method.id,
    CASE WHEN v_coupon_applied THEN v_coupon.id ELSE NULL END,
    CASE WHEN v_coupon_applied THEN v_coupon.code ELSE NULL END,
    v_subtotal,
    v_discount_amount,
    v_shipping_amount,
    v_tax_amount,
    v_total_amount,
    'BDT',
    p_payment_method,
    'pending'::public.payment_status_enum,
    'pending'::public.order_status_enum,
    NULLIF(btrim(COALESCE(p_customer_note, '')), ''),
    v_idem
  )
  RETURNING * INTO v_order;

  -- Snapshot shipping address
  INSERT INTO public.order_addresses (
    order_id,
    address_type,
    full_name,
    phone,
    email,
    division,
    district,
    city,
    area,
    address_line,
    postal_code,
    country,
    delivery_instructions
  )
  VALUES (
    v_order.id,
    'shipping'::public.order_address_type_enum,
    v_full_name,
    v_phone,
    v_email,
    v_division,
    v_district,
    v_city,
    v_area,
    v_address_line,
    v_postal_code,
    'Bangladesh',
    v_delivery_instructions
  );

  -- Snapshot order items & atomically reserve inventory
  FOR v_row IN
    SELECT
      ci.product_id,
      ci.variant_id,
      ci.quantity,
      p.name AS product_name,
      p.sku AS product_sku,
      p.price AS product_price,
      p.thumbnail_url,
      pv.variant_name,
      pv.sku AS variant_sku,
      pv.color AS variant_color,
      pv.size AS variant_size,
      pv.price_adjustment
    FROM public.cart_items ci
    JOIN public.products p ON p.id = ci.product_id
    LEFT JOIN public.product_variants pv ON pv.id = ci.variant_id
    WHERE ci.cart_id = v_cart_id
    ORDER BY ci.product_id, ci.variant_id NULLS FIRST
  LOOP
    SELECT pi.image_url INTO v_primary_img
    FROM public.product_images pi
    WHERE pi.product_id = v_row.product_id
    ORDER BY pi.is_primary DESC, pi.sort_order ASC
    LIMIT 1;

    v_unit_price := round(v_row.product_price + COALESCE(v_row.price_adjustment, 0), 2);
    v_line_total := round(v_unit_price * v_row.quantity, 2);

    v_variant_snapshot := CASE
      WHEN v_row.variant_id IS NOT NULL THEN jsonb_build_object(
        'variant_name', v_row.variant_name,
        'color', v_row.variant_color,
        'size', v_row.variant_size
      )
      ELSE NULL
    END;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      variant_id,
      product_name_snapshot,
      sku_snapshot,
      variant_snapshot,
      image_url_snapshot,
      unit_price,
      quantity,
      line_total
    )
    VALUES (
      v_order.id,
      v_row.product_id,
      v_row.variant_id,
      v_row.product_name,
      COALESCE(v_row.variant_sku, v_row.product_sku),
      v_variant_snapshot,
      COALESCE(v_primary_img, v_row.thumbnail_url),
      v_unit_price,
      v_row.quantity,
      v_line_total
    );

    PERFORM public.reserve_inventory_item(
      v_row.product_id,
      v_row.variant_id,
      v_row.quantity,
      v_order.id
    );
  END LOOP;

  -- Record coupon redemption atomically
  IF v_coupon_applied THEN
    INSERT INTO public.coupon_redemptions (coupon_id, user_id, order_id, discount_amount)
    VALUES (v_coupon.id, v_uid, v_order.id, v_discount_amount);

    UPDATE public.coupons
    SET used_count = used_count + 1, updated_at = now()
    WHERE id = v_coupon.id;
  END IF;

  -- Clear customer cart strictly AFTER order + reservation succeed
  DELETE FROM public.cart_items WHERE cart_id = v_cart_id;

  -- Notify customer in-app
  INSERT INTO public.notifications (user_id, type, title, message, action_url)
  VALUES (
    v_uid,
    'order'::public.notification_type_enum,
    'Order Placed: #' || v_order.order_number,
    'Thank you for shopping with Aesthetic Accessory. Your Cash on Delivery order is pending confirmation.',
    '/account/orders/' || v_order.id::text
  );

  RETURN jsonb_build_object(
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'order_status', v_order.order_status,
    'payment_status', v_order.payment_status,
    'payment_method', v_order.payment_method,
    'subtotal', v_order.subtotal,
    'discount_amount', v_order.discount_amount,
    'shipping_amount', v_order.shipping_amount,
    'total_amount', v_order.total_amount,
    'currency', v_order.currency,
    'deduplicated', false
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.place_order(
  text, uuid, text, text, text, text, text, text, text, text, text, text,
  text, public.payment_method_enum, text, text
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(
  text, uuid, text, text, text, text, text, text, text, text, text, text,
  text, public.payment_method_enum, text, text
) TO authenticated;

-- 8. RPC: cancel_own_order — customers may cancel only pending/confirmed orders
CREATE OR REPLACE FUNCTION public.cancel_own_order(
  p_order_id uuid,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_order public.orders%ROWTYPE;
  v_item record;
  v_note text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_order.order_status NOT IN (
    'pending'::public.order_status_enum,
    'confirmed'::public.order_status_enum
  ) THEN
    RAISE EXCEPTION 'ORDER_NOT_CANCELLABLE' USING ERRCODE = '22023';
  END IF;

  v_note := CASE
    WHEN NULLIF(btrim(COALESCE(p_reason, '')), '') IS NOT NULL
      THEN 'Cancelled by customer: ' || btrim(p_reason)
    ELSE 'Cancelled by customer'
  END;

  PERFORM set_config('app.order_status_note', v_note, true);

  UPDATE public.orders
  SET order_status = 'cancelled'::public.order_status_enum,
      inventory_released = CASE WHEN NOT inventory_committed THEN true ELSE inventory_released END,
      updated_at = now()
  WHERE id = v_order.id;

  IF NOT v_order.inventory_committed AND NOT v_order.inventory_released THEN
    FOR v_item IN
      SELECT product_id, variant_id, quantity
      FROM public.order_items
      WHERE order_id = v_order.id AND product_id IS NOT NULL
      ORDER BY product_id, variant_id NULLS FIRST
    LOOP
      PERFORM public.release_inventory_item(
        v_item.product_id,
        v_item.variant_id,
        v_item.quantity,
        v_order.id,
        'Released after customer order cancellation'
      );
    END LOOP;
  END IF;

  IF v_order.coupon_id IS NOT NULL THEN
    DELETE FROM public.coupon_redemptions
    WHERE coupon_id = v_order.coupon_id AND order_id = v_order.id;
    IF FOUND THEN
      UPDATE public.coupons
      SET used_count = GREATEST(0, used_count - 1), updated_at = now()
      WHERE id = v_order.coupon_id;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'order_status', 'cancelled'
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.cancel_own_order(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_own_order(uuid, text) TO authenticated;

-- 9. RPC: admin_update_order_status — validated state machine + inventory commit/release
CREATE OR REPLACE FUNCTION public.admin_update_order_status(
  p_order_id uuid,
  p_new_status public.order_status_enum,
  p_note text DEFAULT NULL,
  p_payment_status public.payment_status_enum DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_order public.orders%ROWTYPE;
  v_old public.order_status_enum;
  v_valid boolean := false;
  v_commit_now boolean := false;
  v_release_now boolean := false;
  v_item record;
  v_next_payment public.payment_status_enum;
BEGIN
  IF NOT (SELECT public.is_admin_or_staff()) THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  v_old := v_order.order_status;
  v_next_payment := COALESCE(p_payment_status, v_order.payment_status);

  IF p_new_status = v_old THEN
    -- Allow payment-status-only updates cleanly without creating duplicate status rows
    IF p_payment_status IS NOT NULL AND p_payment_status IS DISTINCT FROM v_order.payment_status THEN
      UPDATE public.orders
      SET payment_status = p_payment_status, updated_at = now()
      WHERE id = v_order.id;
    END IF;
    RETURN jsonb_build_object(
      'order_id', v_order.id,
      'order_number', v_order.order_number,
      'order_status', v_order.order_status,
      'payment_status', v_next_payment
    );
  END IF;

  v_valid := CASE v_old
    WHEN 'pending'::public.order_status_enum THEN
      p_new_status IN ('confirmed', 'processing', 'cancelled')
    WHEN 'confirmed'::public.order_status_enum THEN
      p_new_status IN ('processing', 'packed', 'cancelled')
    WHEN 'processing'::public.order_status_enum THEN
      p_new_status IN ('packed', 'shipped', 'cancelled')
    WHEN 'packed'::public.order_status_enum THEN
      p_new_status IN ('shipped', 'out_for_delivery', 'cancelled')
    WHEN 'shipped'::public.order_status_enum THEN
      p_new_status IN ('out_for_delivery', 'delivered', 'returned')
    WHEN 'out_for_delivery'::public.order_status_enum THEN
      p_new_status IN ('delivered', 'returned')
    WHEN 'delivered'::public.order_status_enum THEN
      p_new_status = 'returned'
    ELSE false
  END;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'INVALID_STATUS_TRANSITION:%->%', v_old, p_new_status USING ERRCODE = '22023';
  END IF;

  IF p_new_status IN ('shipped', 'out_for_delivery', 'delivered')
     AND NOT v_order.inventory_committed
     AND NOT v_order.inventory_released THEN
    v_commit_now := true;
  ELSIF p_new_status = 'cancelled'
     AND NOT v_order.inventory_committed
     AND NOT v_order.inventory_released THEN
    v_release_now := true;
  END IF;

  PERFORM set_config('app.order_status_note', COALESCE(btrim(p_note), ''), true);

  UPDATE public.orders
  SET order_status = p_new_status,
      payment_status = v_next_payment,
      inventory_committed = CASE WHEN v_commit_now THEN true ELSE inventory_committed END,
      inventory_released = CASE WHEN v_release_now THEN true ELSE inventory_released END,
      updated_at = now()
  WHERE id = v_order.id;

  IF v_commit_now THEN
    FOR v_item IN
      SELECT product_id, variant_id, quantity
      FROM public.order_items
      WHERE order_id = v_order.id AND product_id IS NOT NULL
      ORDER BY product_id, variant_id NULLS FIRST
    LOOP
      PERFORM public.commit_inventory_sale(
        v_item.product_id,
        v_item.variant_id,
        v_item.quantity,
        v_order.id,
        true
      );
    END LOOP;
  ELSIF v_release_now THEN
    FOR v_item IN
      SELECT product_id, variant_id, quantity
      FROM public.order_items
      WHERE order_id = v_order.id AND product_id IS NOT NULL
      ORDER BY product_id, variant_id NULLS FIRST
    LOOP
      PERFORM public.release_inventory_item(
        v_item.product_id,
        v_item.variant_id,
        v_item.quantity,
        v_order.id,
        COALESCE(NULLIF(btrim(COALESCE(p_note, '')), ''), 'Released after admin order cancellation')
      );
    END LOOP;

    IF v_order.coupon_id IS NOT NULL THEN
      DELETE FROM public.coupon_redemptions
      WHERE coupon_id = v_order.coupon_id AND order_id = v_order.id;
      IF FOUND THEN
        UPDATE public.coupons
        SET used_count = GREATEST(0, used_count - 1), updated_at = now()
        WHERE id = v_order.coupon_id;
      END IF;
    END IF;
  END IF;

  IF v_order.user_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, type, title, message, action_url)
    VALUES (
      v_order.user_id,
      'order'::public.notification_type_enum,
      'Order #' || v_order.order_number || ' ' || replace(initcap(p_new_status::text), '_', ' '),
      COALESCE(
        NULLIF(btrim(COALESCE(p_note, '')), ''),
        'Your order status has been updated to ' || replace(p_new_status::text, '_', ' ') || '.'
      ),
      '/account/orders/' || v_order.id::text
    );
  END IF;

  RETURN jsonb_build_object(
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'order_status', p_new_status,
    'payment_status', v_next_payment,
    'inventory_committed', (v_order.inventory_committed OR v_commit_now),
    'inventory_released', (v_order.inventory_released OR v_release_now)
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_update_order_status(
  uuid, public.order_status_enum, text, public.payment_status_enum
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_update_order_status(
  uuid, public.order_status_enum, text, public.payment_status_enum
) TO authenticated;
