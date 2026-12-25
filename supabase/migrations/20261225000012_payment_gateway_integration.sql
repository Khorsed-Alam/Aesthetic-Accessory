-- =============================================================================
-- Migration 000012: Phase 09 — Bangladesh Payment Gateway Integration
-- Forward-only migration:
--   1. Activate cod, sslcommerz, bkash, nagad, aamarpay in payment_methods
--   2. Extend payments with attempt tracking, idempotency, session & reconciliation
--   3. Extend payment_webhook_events with order/payment links & staff read policy
--   4. Create payment_reconciliations audit table with staff-only RLS
--   5. Payment status transition validation trigger
--   6. Redacting get_admin_payment_gateway_response() helper
--   7. Upgrade place_order() to allow online gateways without clearing cart early
--   8. Add service_role-only record_payment_attempt() & finalize_verified_payment()
--   9. Add authenticated get_customer_payment_status() & admin_record_refund()
-- =============================================================================

-- 1. Activate Phase 09 payment methods cleanly (sandbox-first)
UPDATE public.payment_methods
SET is_active = true,
    sort_order = CASE code
      WHEN 'cod'::public.payment_method_enum THEN 1
      WHEN 'sslcommerz'::public.payment_method_enum THEN 2
      WHEN 'bkash'::public.payment_method_enum THEN 3
      WHEN 'nagad'::public.payment_method_enum THEN 4
      WHEN 'aamarpay'::public.payment_method_enum THEN 5
      ELSE sort_order
    END,
    name = CASE code
      WHEN 'cod'::public.payment_method_enum THEN 'Cash on Delivery'
      WHEN 'sslcommerz'::public.payment_method_enum THEN 'SSLCOMMERZ (Cards / MFS)'
      WHEN 'bkash'::public.payment_method_enum THEN 'bKash'
      WHEN 'nagad'::public.payment_method_enum THEN 'Nagad'
      WHEN 'aamarpay'::public.payment_method_enum THEN 'aamarPay'
      ELSE name
    END,
    instructions = CASE code
      WHEN 'cod'::public.payment_method_enum THEN 'Pay with cash when your parcel arrives.'
      WHEN 'sslcommerz'::public.payment_method_enum THEN 'Pay via Visa, Mastercard, bKash, Nagad, Rocket, or Internet Banking on SSLCOMMERZ.'
      WHEN 'bkash'::public.payment_method_enum THEN 'Pay securely using bKash Tokenized Checkout.'
      WHEN 'nagad'::public.payment_method_enum THEN 'Pay securely using Nagad Checkout.'
      WHEN 'aamarpay'::public.payment_method_enum THEN 'Pay via cards or mobile banking through aamarPay.'
      ELSE instructions
    END,
    updated_at = now()
WHERE code IN (
  'cod'::public.payment_method_enum,
  'sslcommerz'::public.payment_method_enum,
  'bkash'::public.payment_method_enum,
  'nagad'::public.payment_method_enum,
  'aamarpay'::public.payment_method_enum
);

-- Disable placeholder manual verification rows in favor of official gateway flows
UPDATE public.payment_methods
SET is_active = false, updated_at = now()
WHERE code IN (
  'bkash_manual'::public.payment_method_enum,
  'nagad_manual'::public.payment_method_enum
);

-- 2. Extend public.payments
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS attempt_number integer NOT NULL DEFAULT 1 CHECK (attempt_number > 0),
  ADD COLUMN IF NOT EXISTS idempotency_key text,
  ADD COLUMN IF NOT EXISTS gateway_session_id text,
  ADD COLUMN IF NOT EXISTS gateway_redirect_url text,
  ADD COLUMN IF NOT EXISTS environment text NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'live')),
  ADD COLUMN IF NOT EXISTS failure_reason text,
  ADD COLUMN IF NOT EXISTS reconciled_at timestamptz,
  ADD COLUMN IF NOT EXISTS reconciled_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_order_idempotency
  ON public.payments (order_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_one_paid_per_order
  ON public.payments (order_id)
  WHERE payment_status = 'paid'::public.payment_status_enum;

CREATE INDEX IF NOT EXISTS idx_payments_gateway_session
  ON public.payments (gateway, gateway_session_id)
  WHERE gateway_session_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_payments_order_attempt
  ON public.payments (order_id, attempt_number DESC);

-- Re-assert strict column privilege revocation on sensitive gateway_response
REVOKE SELECT (gateway_response), INSERT (gateway_response), UPDATE (gateway_response)
  ON public.payments FROM PUBLIC, anon, authenticated;

-- 3. Extend public.payment_webhook_events
ALTER TABLE public.payment_webhook_events
  ADD COLUMN IF NOT EXISTS payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS http_headers_redacted jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_webhook_events_payment_id
  ON public.payment_webhook_events (payment_id)
  WHERE payment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_webhook_events_order_id
  ON public.payment_webhook_events (order_id)
  WHERE order_id IS NOT NULL;

DROP POLICY IF EXISTS webhook_events_select_admin ON public.payment_webhook_events;
DROP POLICY IF EXISTS webhook_events_select_staff ON public.payment_webhook_events;
CREATE POLICY webhook_events_select_staff
  ON public.payment_webhook_events
  FOR SELECT
  TO authenticated
  USING ((SELECT public.is_admin_or_staff()));

-- 4. Create public.payment_reconciliations audit table
CREATE TABLE IF NOT EXISTS public.payment_reconciliations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  gateway public.payment_method_enum NOT NULL,
  triggered_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  trigger_source text NOT NULL CHECK (trigger_source IN ('admin_manual', 'customer_return', 'webhook', 'scheduled')),
  previous_status public.payment_status_enum NOT NULL,
  resolved_status public.payment_status_enum NOT NULL,
  gateway_status_raw text,
  amount_matched boolean,
  currency_matched boolean,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_reconciliations_payment
  ON public.payment_reconciliations (payment_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_payment_reconciliations_order
  ON public.payment_reconciliations (order_id, created_at DESC);

ALTER TABLE public.payment_reconciliations ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.payment_reconciliations FROM anon;
GRANT SELECT, INSERT ON TABLE public.payment_reconciliations TO authenticated;

DROP POLICY IF EXISTS payment_reconciliations_select_staff ON public.payment_reconciliations;
CREATE POLICY payment_reconciliations_select_staff
  ON public.payment_reconciliations
  FOR SELECT
  TO authenticated
  USING ((SELECT public.is_admin_or_staff()));

DROP POLICY IF EXISTS payment_reconciliations_insert_staff ON public.payment_reconciliations;
CREATE POLICY payment_reconciliations_insert_staff
  ON public.payment_reconciliations
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT public.is_admin_or_staff()));

-- 5. Payment status transition validation trigger
CREATE OR REPLACE FUNCTION public.validate_payment_status_transition()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
DECLARE
  v_valid boolean := false;
BEGIN
  IF NEW.payment_status = OLD.payment_status THEN
    RETURN NEW;
  END IF;

  v_valid := CASE OLD.payment_status
    WHEN 'pending'::public.payment_status_enum THEN
      NEW.payment_status IN ('awaiting_verification', 'paid', 'failed', 'cancelled')
    WHEN 'awaiting_verification'::public.payment_status_enum THEN
      NEW.payment_status IN ('paid', 'failed', 'cancelled')
    WHEN 'paid'::public.payment_status_enum THEN
      NEW.payment_status IN ('refunded', 'partially_refunded')
    WHEN 'partially_refunded'::public.payment_status_enum THEN
      NEW.payment_status = 'refunded'
    ELSE false
  END;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'INVALID_PAYMENT_TRANSITION:%->%', OLD.payment_status, NEW.payment_status
      USING ERRCODE = '22023';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_payments_validate_transition ON public.payments;
CREATE TRIGGER trg_payments_validate_transition
  BEFORE UPDATE OF payment_status ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.validate_payment_status_transition();

-- 6. Recursive JSON redaction helper + upgraded get_admin_payment_gateway_response()
CREATE OR REPLACE FUNCTION public._redact_sensitive_json(p_input jsonb)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO ''
AS $function$
DECLARE
  v_result jsonb := '{}'::jsonb;
  v_key text;
  v_val jsonb;
  v_lower text;
  v_str text;
BEGIN
  IF p_input IS NULL THEN
    RETURN NULL;
  END IF;

  IF jsonb_typeof(p_input) = 'object' THEN
    FOR v_key, v_val IN SELECT * FROM jsonb_each(p_input)
    LOOP
      v_lower := lower(v_key);
      IF v_lower IN (
        'store_passwd', 'signature_key', 'app_secret', 'password',
        'id_token', 'refresh_token', 'private_key', 'verify_sign',
        'verify_key', 'access_token', 'authorization', 'x-app-key',
        'x-km-api-v', 'secret', 'api_key'
      ) THEN
        v_result := v_result || jsonb_build_object(v_key, '[REDACTED]');
      ELSIF v_lower = 'card_no' AND jsonb_typeof(v_val) = 'string' THEN
        v_str := v_val #>> '{}';
        IF length(v_str) > 4 THEN
          v_result := v_result || jsonb_build_object(v_key, repeat('*', GREATEST(4, length(v_str) - 4)) || right(v_str, 4));
        ELSE
          v_result := v_result || jsonb_build_object(v_key, v_val);
        END IF;
      ELSIF jsonb_typeof(v_val) IN ('object', 'array') THEN
        v_result := v_result || jsonb_build_object(v_key, public._redact_sensitive_json(v_val));
      ELSE
        v_result := v_result || jsonb_build_object(v_key, v_val);
      END IF;
    END LOOP;
    RETURN v_result;
  ELSIF jsonb_typeof(p_input) = 'array' THEN
    SELECT COALESCE(jsonb_agg(public._redact_sensitive_json(elem)), '[]'::jsonb)
    INTO v_result
    FROM jsonb_array_elements(p_input) AS elem;
    RETURN v_result;
  ELSE
    RETURN p_input;
  END IF;
END;
$function$;

REVOKE ALL ON FUNCTION public._redact_sensitive_json(jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_admin_payment_gateway_response(p_payment_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_response jsonb;
BEGIN
  IF NOT (SELECT public.is_admin_or_staff()) THEN
    RAISE EXCEPTION 'Forbidden: admin or staff role required'
      USING ERRCODE = '42501';
  END IF;

  SELECT p.gateway_response INTO v_response
  FROM public.payments p
  WHERE p.id = p_payment_id;

  RETURN public._redact_sensitive_json(v_response);
END;
$function$;

REVOKE ALL ON FUNCTION public.get_admin_payment_gateway_response(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_payment_gateway_response(uuid) TO authenticated, service_role;

-- 7. Upgrade place_order() — allow active online gateways; clear cart ONLY for COD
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
  v_inv public.inventory%ROWTYPE;
  v_unit_price numeric;
  v_line_total numeric;
  v_variant_snapshot jsonb;
  v_primary_img text;
  v_notif_msg text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  IF v_idem = '' OR length(v_idem) > 128 THEN
    RAISE EXCEPTION 'INVALID_IDEMPOTENCY_KEY' USING ERRCODE = '22023';
  END IF;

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

  -- Verify payment method is active and supported in Phase 09
  SELECT * INTO v_pm
  FROM public.payment_methods
  WHERE code = p_payment_method AND is_active = true;

  IF NOT FOUND OR p_payment_method NOT IN (
    'cod'::public.payment_method_enum,
    'sslcommerz'::public.payment_method_enum,
    'bkash'::public.payment_method_enum,
    'nagad'::public.payment_method_enum,
    'aamarpay'::public.payment_method_enum
  ) THEN
    RAISE EXCEPTION 'PAYMENT_METHOD_UNAVAILABLE' USING ERRCODE = '22023';
  END IF;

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

  SELECT * INTO v_method
  FROM public.shipping_methods
  WHERE is_active = true AND code = lower(btrim(COALESCE(p_shipping_method_code, 'standard')));

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPPING_METHOD_UNAVAILABLE' USING ERRCODE = '22023';
  END IF;

  IF v_method.code = 'express' AND lower(btrim(v_zone.zone_name)) <> 'inside dhaka' THEN
    RAISE EXCEPTION 'EXPRESS_DHAKA_ONLY' USING ERRCODE = '22023';
  END IF;

  SELECT id INTO v_cart_id
  FROM public.carts
  WHERE user_id = v_uid
  FOR UPDATE;

  IF v_cart_id IS NULL THEN
    RAISE EXCEPTION 'CART_EMPTY' USING ERRCODE = '22023';
  END IF;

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

    v_unit_price := round(v_row.product_price + COALESCE(v_row.price_adjustment, 0), 2);
    v_line_total := round(v_unit_price * v_row.quantity, 2);
    v_subtotal := round(v_subtotal + v_line_total, 2);
  END LOOP;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION 'CART_EMPTY' USING ERRCODE = '22023';
  END IF;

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

  v_zone_fee := CASE
    WHEN v_zone.free_shipping_threshold IS NOT NULL AND v_subtotal >= v_zone.free_shipping_threshold
      THEN 0
    ELSE v_zone.delivery_fee
  END;
  v_shipping_amount := round(v_zone_fee + v_method.base_fee, 2);
  v_tax_amount := 0;
  v_total_amount := round((v_subtotal - v_discount_amount) + v_shipping_amount + v_tax_amount, 2);

  INSERT INTO public.orders (
    order_number, user_id, shipping_zone_id, shipping_method_id,
    coupon_id, coupon_code_snapshot, subtotal, discount_amount, shipping_amount,
    tax_amount, total_amount, currency, payment_method, payment_status,
    order_status, customer_note, idempotency_key
  )
  VALUES (
    '', v_uid, v_zone.id, v_method.id,
    CASE WHEN v_coupon_applied THEN v_coupon.id ELSE NULL END,
    CASE WHEN v_coupon_applied THEN v_coupon.code ELSE NULL END,
    v_subtotal, v_discount_amount, v_shipping_amount,
    v_tax_amount, v_total_amount, 'BDT', p_payment_method,
    'pending'::public.payment_status_enum,
    'pending'::public.order_status_enum,
    NULLIF(btrim(COALESCE(p_customer_note, '')), ''),
    v_idem
  )
  RETURNING * INTO v_order;

  INSERT INTO public.order_addresses (
    order_id, address_type, full_name, phone, email, division, district,
    city, area, address_line, postal_code, country, delivery_instructions
  )
  VALUES (
    v_order.id, 'shipping'::public.order_address_type_enum, v_full_name, v_phone,
    v_email, v_division, v_district, v_city, v_area, v_address_line,
    v_postal_code, 'Bangladesh', v_delivery_instructions
  );

  FOR v_row IN
    SELECT
      ci.product_id, ci.variant_id, ci.quantity,
      p.name AS product_name, p.sku AS product_sku, p.price AS product_price, p.thumbnail_url,
      pv.variant_name, pv.sku AS variant_sku, pv.color AS variant_color, pv.size AS variant_size,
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
      order_id, product_id, variant_id, product_name_snapshot, sku_snapshot,
      variant_snapshot, image_url_snapshot, unit_price, quantity, line_total
    )
    VALUES (
      v_order.id, v_row.product_id, v_row.variant_id, v_row.product_name,
      COALESCE(v_row.variant_sku, v_row.product_sku), v_variant_snapshot,
      COALESCE(v_primary_img, v_row.thumbnail_url), v_unit_price, v_row.quantity, v_line_total
    );

    PERFORM public.reserve_inventory_item(
      v_row.product_id, v_row.variant_id, v_row.quantity, v_order.id
    );
  END LOOP;

  IF v_coupon_applied THEN
    INSERT INTO public.coupon_redemptions (coupon_id, user_id, order_id, discount_amount)
    VALUES (v_coupon.id, v_uid, v_order.id, v_discount_amount);

    UPDATE public.coupons
    SET used_count = used_count + 1, updated_at = now()
    WHERE id = v_coupon.id;
  END IF;

  -- Clear cart immediately ONLY for Cash on Delivery.
  -- Online gateway orders retain cart_items until finalize_verified_payment() verifies 'paid'.
  IF p_payment_method = 'cod'::public.payment_method_enum THEN
    DELETE FROM public.cart_items WHERE cart_id = v_cart_id;
    v_notif_msg := 'Thank you for shopping with Aesthetic Accessory. Your Cash on Delivery order is pending confirmation.';
  ELSE
    v_notif_msg := 'Your order is created and awaiting online payment confirmation via ' || v_pm.name || '.';
  END IF;

  INSERT INTO public.notifications (user_id, type, title, message, action_url)
  VALUES (
    v_uid,
    'order'::public.notification_type_enum,
    'Order Placed: #' || v_order.order_number,
    v_notif_msg,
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

-- 8a. service_role-only RPC: record_payment_attempt()
CREATE OR REPLACE FUNCTION public.record_payment_attempt(
  p_order_id uuid,
  p_user_id uuid,
  p_gateway public.payment_method_enum,
  p_idempotency_key text,
  p_environment text DEFAULT 'sandbox'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_order public.orders%ROWTYPE;
  v_existing public.payments%ROWTYPE;
  v_attempt integer;
  v_tx_id text;
  v_env text := CASE WHEN lower(btrim(COALESCE(p_environment, 'sandbox'))) = 'live' THEN 'live' ELSE 'sandbox' END;
  v_payment public.payments%ROWTYPE;
BEGIN
  IF p_gateway NOT IN (
    'sslcommerz'::public.payment_method_enum,
    'bkash'::public.payment_method_enum,
    'nagad'::public.payment_method_enum,
    'aamarpay'::public.payment_method_enum
  ) THEN
    RAISE EXCEPTION 'PAYMENT_METHOD_NOT_ONLINE' USING ERRCODE = '22023';
  END IF;

  IF p_idempotency_key IS NULL OR btrim(p_idempotency_key) = '' OR length(btrim(p_idempotency_key)) > 128 THEN
    RAISE EXCEPTION 'INVALID_IDEMPOTENCY_KEY' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND OR v_order.user_id IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_order.order_status IN ('cancelled'::public.order_status_enum, 'returned'::public.order_status_enum) THEN
    RAISE EXCEPTION 'ORDER_NOT_PAYABLE' USING ERRCODE = '22023';
  END IF;

  IF v_order.payment_status = 'paid'::public.payment_status_enum THEN
    RAISE EXCEPTION 'ORDER_ALREADY_PAID' USING ERRCODE = '23505';
  END IF;

  SELECT * INTO v_existing
  FROM public.payments
  WHERE order_id = p_order_id AND idempotency_key = btrim(p_idempotency_key);

  IF FOUND THEN
    RETURN jsonb_build_object(
      'payment_id', v_existing.id,
      'transaction_id', v_existing.transaction_id,
      'attempt_number', v_existing.attempt_number,
      'order_id', v_order.id,
      'order_number', v_order.order_number,
      'gateway', v_existing.gateway,
      'amount', v_existing.amount,
      'currency', v_existing.currency,
      'payment_status', v_existing.payment_status,
      'environment', v_existing.environment,
      'deduplicated', true
    );
  END IF;

  SELECT COALESCE(max(attempt_number), 0) + 1 INTO v_attempt
  FROM public.payments
  WHERE order_id = p_order_id;

  v_tx_id := 'AA-'
    || upper(p_gateway::text)
    || '-'
    || replace(v_order.order_number, 'AA-', '')
    || '-A' || v_attempt::text
    || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.payments (
    order_id, user_id, gateway, transaction_id, amount, currency,
    payment_status, attempt_number, idempotency_key, environment
  )
  VALUES (
    v_order.id, p_user_id, p_gateway, v_tx_id, v_order.total_amount, v_order.currency,
    'pending'::public.payment_status_enum, v_attempt, btrim(p_idempotency_key), v_env
  )
  RETURNING * INTO v_payment;

  -- Sync order payment_method if customer switched gateway on retry
  IF v_order.payment_method IS DISTINCT FROM p_gateway THEN
    UPDATE public.orders
    SET payment_method = p_gateway, updated_at = now()
    WHERE id = v_order.id;
  END IF;

  RETURN jsonb_build_object(
    'payment_id', v_payment.id,
    'transaction_id', v_payment.transaction_id,
    'attempt_number', v_payment.attempt_number,
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'gateway', v_payment.gateway,
    'amount', v_payment.amount,
    'currency', v_payment.currency,
    'payment_status', v_payment.payment_status,
    'environment', v_payment.environment,
    'deduplicated', false
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.record_payment_attempt(
  uuid, uuid, public.payment_method_enum, text, text
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_payment_attempt(
  uuid, uuid, public.payment_method_enum, text, text
) TO service_role;

-- 8b. service_role-only RPC: finalize_verified_payment()
CREATE OR REPLACE FUNCTION public.finalize_verified_payment(
  p_payment_id uuid,
  p_target_status public.payment_status_enum,
  p_gateway_transaction_id text,
  p_verified_amount numeric,
  p_verified_currency text,
  p_gateway_response jsonb,
  p_failure_reason text DEFAULT NULL,
  p_trigger_source text DEFAULT 'webhook',
  p_actor_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_payment public.payments%ROWTYPE;
  v_order public.orders%ROWTYPE;
  v_prev_status public.payment_status_enum;
  v_amount_match boolean;
  v_currency_match boolean;
  v_source text := CASE
    WHEN p_trigger_source IN ('admin_manual', 'customer_return', 'webhook', 'scheduled')
      THEN p_trigger_source
    ELSE 'webhook'
  END;
  v_cart_id uuid;
  v_gw_status text := COALESCE(
    p_gateway_response->>'status',
    p_gateway_response->>'transactionStatus',
    p_gateway_response->>'pay_status',
    p_target_status::text
  );
BEGIN
  SELECT * INTO v_payment
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = v_payment.order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  v_prev_status := v_payment.payment_status;

  -- Idempotent replay guard
  IF v_payment.payment_status = 'paid'::public.payment_status_enum
     AND p_target_status = 'paid'::public.payment_status_enum THEN
    RETURN jsonb_build_object(
      'verified', true,
      'deduplicated', true,
      'payment_id', v_payment.id,
      'order_id', v_order.id,
      'order_number', v_order.order_number,
      'payment_status', 'paid'
    );
  END IF;

  v_amount_match := p_verified_amount IS NOT NULL
    AND round(p_verified_amount, 2) = round(v_order.total_amount, 2);
  v_currency_match := upper(btrim(COALESCE(p_verified_currency, ''))) = upper(v_order.currency);

  IF p_target_status = 'paid'::public.payment_status_enum THEN
    IF p_gateway_transaction_id IS NULL OR btrim(p_gateway_transaction_id) = '' THEN
      INSERT INTO public.payment_reconciliations (
        payment_id, order_id, gateway, triggered_by, trigger_source,
        previous_status, resolved_status, gateway_status_raw,
        amount_matched, currency_matched, note
      )
      VALUES (
        v_payment.id, v_order.id, v_payment.gateway, p_actor_id, v_source,
        v_prev_status, 'failed'::public.payment_status_enum, v_gw_status,
        v_amount_match, v_currency_match, 'Rejected: missing gateway transaction reference'
      );

      UPDATE public.payments
      SET payment_status = 'failed'::public.payment_status_enum,
          failure_reason = 'MISSING_GATEWAY_REF',
          gateway_response = p_gateway_response,
          reconciled_at = now(),
          reconciled_by = p_actor_id,
          updated_at = now()
      WHERE id = v_payment.id;

      RETURN jsonb_build_object(
        'verified', false,
        'error_code', 'MISSING_GATEWAY_REF',
        'payment_id', v_payment.id,
        'order_id', v_order.id
      );
    END IF;

    IF NOT v_amount_match OR NOT v_currency_match THEN
      INSERT INTO public.payment_reconciliations (
        payment_id, order_id, gateway, triggered_by, trigger_source,
        previous_status, resolved_status, gateway_status_raw,
        amount_matched, currency_matched, note
      )
      VALUES (
        v_payment.id, v_order.id, v_payment.gateway, p_actor_id, v_source,
        v_prev_status, 'failed'::public.payment_status_enum, v_gw_status,
        v_amount_match, v_currency_match,
        'Amount/currency mismatch (expected ' || v_order.currency || ' ' || v_order.total_amount::text
          || ', got ' || COALESCE(p_verified_currency, 'NULL') || ' ' || COALESCE(p_verified_amount::text, 'NULL') || ')'
      );

      UPDATE public.payments
      SET payment_status = 'failed'::public.payment_status_enum,
          failure_reason = 'AMOUNT_OR_CURRENCY_MISMATCH',
          gateway_response = p_gateway_response,
          reconciled_at = now(),
          reconciled_by = p_actor_id,
          updated_at = now()
      WHERE id = v_payment.id;

      RETURN jsonb_build_object(
        'verified', false,
        'error_code', 'AMOUNT_OR_CURRENCY_MISMATCH',
        'payment_id', v_payment.id,
        'order_id', v_order.id
      );
    END IF;

    -- Mark payment verified & paid
    UPDATE public.payments
    SET payment_status = 'paid'::public.payment_status_enum,
        gateway_transaction_id = btrim(p_gateway_transaction_id),
        gateway_response = p_gateway_response,
        failure_reason = NULL,
        verified_by = p_actor_id,
        verified_at = now(),
        paid_at = now(),
        reconciled_at = now(),
        reconciled_by = p_actor_id,
        updated_at = now()
    WHERE id = v_payment.id;

    -- Confirm order without double-committing inventory (already reserved by place_order)
    PERFORM set_config(
      'app.order_status_note',
      'Payment verified via ' || v_payment.gateway::text || ' (' || btrim(p_gateway_transaction_id) || ')',
      true
    );

    UPDATE public.orders
    SET payment_status = 'paid'::public.payment_status_enum,
        order_status = CASE
          WHEN order_status = 'pending'::public.order_status_enum
            THEN 'confirmed'::public.order_status_enum
          ELSE order_status
        END,
        updated_at = now()
    WHERE id = v_order.id;

    -- Clear customer cart strictly AFTER verified payment
    IF v_order.user_id IS NOT NULL THEN
      SELECT id INTO v_cart_id FROM public.carts WHERE user_id = v_order.user_id;
      IF v_cart_id IS NOT NULL THEN
        DELETE FROM public.cart_items WHERE cart_id = v_cart_id;
      END IF;

      INSERT INTO public.notifications (user_id, type, title, message, action_url)
      VALUES (
        v_order.user_id,
        'payment'::public.notification_type_enum,
        'Payment Confirmed: #' || v_order.order_number,
        'We received your payment of ৳' || round(v_order.total_amount, 2)::text || ' via ' || upper(v_payment.gateway::text) || '.',
        '/account/orders/' || v_order.id::text
      );
    END IF;

    INSERT INTO public.payment_reconciliations (
      payment_id, order_id, gateway, triggered_by, trigger_source,
      previous_status, resolved_status, gateway_status_raw,
      amount_matched, currency_matched, note
    )
    VALUES (
      v_payment.id, v_order.id, v_payment.gateway, p_actor_id, v_source,
      v_prev_status, 'paid'::public.payment_status_enum, v_gw_status,
      true, true, 'Payment verified and order confirmed'
    );

    RETURN jsonb_build_object(
      'verified', true,
      'deduplicated', false,
      'payment_id', v_payment.id,
      'order_id', v_order.id,
      'order_number', v_order.order_number,
      'payment_status', 'paid'
    );
  END IF;

  -- Non-paid resolution (failed / cancelled / awaiting_verification)
  IF v_payment.payment_status NOT IN (
    'failed'::public.payment_status_enum,
    'cancelled'::public.payment_status_enum,
    'refunded'::public.payment_status_enum,
    'paid'::public.payment_status_enum
  ) THEN
    UPDATE public.payments
    SET payment_status = p_target_status,
        gateway_transaction_id = COALESCE(NULLIF(btrim(COALESCE(p_gateway_transaction_id, '')), ''), gateway_transaction_id),
        gateway_response = COALESCE(p_gateway_response, gateway_response),
        failure_reason = COALESCE(NULLIF(btrim(COALESCE(p_failure_reason, '')), ''), failure_reason),
        reconciled_at = now(),
        reconciled_by = p_actor_id,
        updated_at = now()
    WHERE id = v_payment.id;

    IF v_order.payment_status <> 'paid'::public.payment_status_enum THEN
      UPDATE public.orders
      SET payment_status = p_target_status,
          updated_at = now()
      WHERE id = v_order.id;
    END IF;
  END IF;

  INSERT INTO public.payment_reconciliations (
    payment_id, order_id, gateway, triggered_by, trigger_source,
    previous_status, resolved_status, gateway_status_raw,
    amount_matched, currency_matched, note
  )
  VALUES (
    v_payment.id, v_order.id, v_payment.gateway, p_actor_id, v_source,
    v_prev_status, p_target_status, v_gw_status,
    v_amount_match, v_currency_match,
    COALESCE(NULLIF(btrim(COALESCE(p_failure_reason, '')), ''), 'Payment status resolved to ' || p_target_status::text)
  );

  RETURN jsonb_build_object(
    'verified', false,
    'deduplicated', false,
    'payment_id', v_payment.id,
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'payment_status', p_target_status
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.finalize_verified_payment(
  uuid, public.payment_status_enum, text, numeric, text, jsonb, text, text, uuid
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_verified_payment(
  uuid, public.payment_status_enum, text, numeric, text, jsonb, text, text, uuid
) TO service_role;

-- 9a. authenticated RPC: get_customer_payment_status() (NEVER returns gateway_response)
CREATE OR REPLACE FUNCTION public.get_customer_payment_status(
  p_transaction_id text DEFAULT NULL,
  p_order_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_is_staff boolean := public.is_admin_or_staff();
  v_tx text := NULLIF(btrim(COALESCE(p_transaction_id, '')), '');
  v_pay public.payments%ROWTYPE;
  v_order public.orders%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  IF v_tx IS NOT NULL THEN
    SELECT p.* INTO v_pay
    FROM public.payments p
    JOIN public.orders o ON o.id = p.order_id
    WHERE (p.transaction_id = v_tx OR p.gateway_session_id = v_tx OR p.gateway_transaction_id = v_tx)
      AND (o.user_id = v_uid OR v_is_staff)
    ORDER BY p.created_at DESC
    LIMIT 1;
  ELSIF p_order_id IS NOT NULL THEN
    SELECT p.* INTO v_pay
    FROM public.payments p
    JOIN public.orders o ON o.id = p.order_id
    WHERE p.order_id = p_order_id
      AND (o.user_id = v_uid OR v_is_staff)
    ORDER BY p.attempt_number DESC, p.created_at DESC
    LIMIT 1;
  END IF;

  IF v_pay.id IS NOT NULL THEN
    SELECT * INTO v_order FROM public.orders WHERE id = v_pay.order_id;
    RETURN jsonb_build_object(
      'found', true,
      'payment_id', v_pay.id,
      'transaction_id', v_pay.transaction_id,
      'gateway', v_pay.gateway,
      'gateway_transaction_id', v_pay.gateway_transaction_id,
      'payment_status', v_pay.payment_status,
      'amount', v_pay.amount,
      'currency', v_pay.currency,
      'attempt_number', v_pay.attempt_number,
      'environment', v_pay.environment,
      'failure_reason', v_pay.failure_reason,
      'paid_at', v_pay.paid_at,
      'created_at', v_pay.created_at,
      'order_id', v_order.id,
      'order_number', v_order.order_number,
      'order_status', v_order.order_status,
      'order_payment_status', v_order.payment_status,
      'order_total_amount', v_order.total_amount
    );
  END IF;

  -- Fallback: order exists without a payment row yet (e.g. COD or gateway init failed)
  IF p_order_id IS NOT NULL THEN
    SELECT * INTO v_order
    FROM public.orders
    WHERE id = p_order_id AND (user_id = v_uid OR v_is_staff);

    IF FOUND THEN
      RETURN jsonb_build_object(
        'found', true,
        'payment_id', NULL,
        'transaction_id', NULL,
        'gateway', v_order.payment_method,
        'gateway_transaction_id', NULL,
        'payment_status', v_order.payment_status,
        'amount', v_order.total_amount,
        'currency', v_order.currency,
        'attempt_number', 0,
        'environment', 'sandbox',
        'failure_reason', NULL,
        'paid_at', NULL,
        'created_at', v_order.created_at,
        'order_id', v_order.id,
        'order_number', v_order.order_number,
        'order_status', v_order.order_status,
        'order_payment_status', v_order.payment_status,
        'order_total_amount', v_order.total_amount
      );
    END IF;
  END IF;

  RETURN jsonb_build_object('found', false);
END;
$function$;

REVOKE ALL ON FUNCTION public.get_customer_payment_status(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_customer_payment_status(text, uuid) TO authenticated;

-- 9b. authenticated RPC (staff-only): admin_record_refund()
CREATE OR REPLACE FUNCTION public.admin_record_refund(
  p_payment_id uuid,
  p_amount numeric,
  p_reason text,
  p_gateway_refund_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_payment public.payments%ROWTYPE;
  v_order public.orders%ROWTYPE;
  v_refunded_so_far numeric := 0;
  v_next_total numeric := 0;
  v_next_status public.payment_status_enum;
  v_refund public.refunds%ROWTYPE;
BEGIN
  IF NOT (SELECT public.is_admin_or_staff()) THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'INVALID_REFUND_AMOUNT' USING ERRCODE = '22023';
  END IF;

  IF p_reason IS NULL OR btrim(p_reason) = '' THEN
    RAISE EXCEPTION 'REFUND_REASON_REQUIRED' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_payment
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_payment.payment_status NOT IN (
    'paid'::public.payment_status_enum,
    'partially_refunded'::public.payment_status_enum
  ) THEN
    RAISE EXCEPTION 'PAYMENT_NOT_REFUNDABLE' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_order
  FROM public.orders
  WHERE id = v_payment.order_id
  FOR UPDATE;

  SELECT COALESCE(sum(amount), 0) INTO v_refunded_so_far
  FROM public.refunds
  WHERE payment_id = v_payment.id
    AND status IN ('pending'::public.refund_status_enum, 'processing'::public.refund_status_enum, 'completed'::public.refund_status_enum);

  v_next_total := round(v_refunded_so_far + p_amount, 2);
  IF v_next_total > round(v_payment.amount, 2) THEN
    RAISE EXCEPTION 'REFUND_EXCEEDS_PAYMENT' USING ERRCODE = '22023';
  END IF;

  INSERT INTO public.refunds (
    payment_id, order_id, amount, currency, reason, status,
    gateway_refund_id, processed_by, processed_at
  )
  VALUES (
    v_payment.id, v_order.id, round(p_amount, 2), v_payment.currency,
    btrim(p_reason), 'completed'::public.refund_status_enum,
    NULLIF(btrim(COALESCE(p_gateway_refund_id, '')), ''),
    v_uid, now()
  )
  RETURNING * INTO v_refund;

  v_next_status := CASE
    WHEN v_next_total = round(v_payment.amount, 2) THEN 'refunded'::public.payment_status_enum
    ELSE 'partially_refunded'::public.payment_status_enum
  END;

  UPDATE public.payments
  SET payment_status = v_next_status,
      updated_at = now()
  WHERE id = v_payment.id;

  UPDATE public.orders
  SET payment_status = v_next_status,
      updated_at = now()
  WHERE id = v_order.id;

  RETURN jsonb_build_object(
    'refund_id', v_refund.id,
    'payment_id', v_payment.id,
    'order_id', v_order.id,
    'amount', v_refund.amount,
    'total_refunded', v_next_total,
    'payment_status', v_next_status
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_record_refund(uuid, numeric, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_record_refund(uuid, numeric, text, text) TO authenticated;
