-- =============================================================================
-- Migration 000005: Orders, Shipments, Payments, Refunds, and Coupon Redemptions
-- Tables: orders, order_items, order_addresses, order_status_history, shipments,
--         payment_methods, payments, payment_webhook_events, refunds,
--         coupon_redemptions
-- Plus atomic service_role inventory functions for race-condition safety.
-- =============================================================================

-- 25. orders (created/updated ONLY via server-side Edge Functions / service_role)
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL UNIQUE CHECK (btrim(order_number) <> ''),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  guest_email text,
  guest_phone text,
  shipping_zone_id uuid REFERENCES public.shipping_zones(id) ON DELETE SET NULL,
  shipping_method_id uuid REFERENCES public.shipping_methods(id) ON DELETE SET NULL,
  coupon_id uuid REFERENCES public.coupons(id) ON DELETE SET NULL,
  coupon_code_snapshot text,
  subtotal numeric(12, 2) NOT NULL CHECK (subtotal >= 0),
  discount_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  shipping_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (shipping_amount >= 0),
  tax_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
  total_amount numeric(12, 2) NOT NULL CHECK (total_amount >= 0),
  currency text NOT NULL DEFAULT 'BDT' CHECK (currency = upper(btrim(currency))),
  payment_method public.payment_method_enum NOT NULL,
  payment_status public.payment_status_enum NOT NULL DEFAULT 'pending',
  order_status public.order_status_enum NOT NULL DEFAULT 'pending',
  customer_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_orders_customer_contact CHECK (user_id IS NOT NULL OR btrim(COALESCE(guest_phone, '')) <> ''),
  CONSTRAINT chk_orders_discount_lte_subtotal CHECK (discount_amount <= subtotal),
  CONSTRAINT chk_orders_total_math CHECK (
    total_amount = round(subtotal - discount_amount + shipping_amount + tax_amount, 2)
  )
);

CREATE INDEX idx_orders_user_created ON public.orders (user_id, created_at DESC) WHERE user_id IS NOT NULL;
CREATE INDEX idx_orders_status ON public.orders (order_status, created_at DESC);
CREATE INDEX idx_orders_payment_status ON public.orders (payment_status, created_at DESC);
CREATE INDEX idx_orders_guest_phone ON public.orders (guest_phone) WHERE guest_phone IS NOT NULL;
CREATE INDEX idx_orders_shipping_zone_id ON public.orders (shipping_zone_id) WHERE shipping_zone_id IS NOT NULL;
CREATE INDEX idx_orders_shipping_method_id ON public.orders (shipping_method_id) WHERE shipping_method_id IS NOT NULL;
CREATE INDEX idx_orders_coupon_id ON public.orders (coupon_id) WHERE coupon_id IS NOT NULL;
CREATE INDEX idx_orders_created_at ON public.orders (created_at DESC);

CREATE TRIGGER trg_orders_generate_number
  BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.generate_order_number();

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 26. order_items (immutable price & variant snapshots)
CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name_snapshot text NOT NULL CHECK (btrim(product_name_snapshot) <> ''),
  sku_snapshot text,
  variant_snapshot jsonb,
  image_url_snapshot text,
  unit_price numeric(12, 2) NOT NULL CHECK (unit_price >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  line_total numeric(12, 2) NOT NULL CHECK (line_total >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_order_items_line_total CHECK (line_total = round(unit_price * quantity, 2))
);

CREATE INDEX idx_order_items_order_id ON public.order_items (order_id);
CREATE INDEX idx_order_items_product_id ON public.order_items (product_id) WHERE product_id IS NOT NULL;
CREATE INDEX idx_order_items_variant_id ON public.order_items (variant_id) WHERE variant_id IS NOT NULL;

CREATE TRIGGER trg_order_items_validate_variant
  BEFORE INSERT OR UPDATE OF product_id, variant_id ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.validate_variant_matches_product();

-- 27. order_addresses (order-time delivery/billing snapshot)
CREATE TABLE public.order_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  address_type public.order_address_type_enum NOT NULL DEFAULT 'shipping',
  full_name text NOT NULL CHECK (btrim(full_name) <> ''),
  phone text NOT NULL CHECK (btrim(phone) <> ''),
  address_line text NOT NULL CHECK (btrim(address_line) <> ''),
  area text,
  city text NOT NULL CHECK (btrim(city) <> ''),
  district text NOT NULL CHECK (btrim(district) <> ''),
  postal_code text,
  country text NOT NULL DEFAULT 'Bangladesh',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_order_addresses_order_type UNIQUE (order_id, address_type)
);

CREATE INDEX idx_order_addresses_order_id ON public.order_addresses (order_id);

-- 28. order_status_history
CREATE TABLE public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  old_status public.order_status_enum,
  new_status public.order_status_enum NOT NULL,
  note text,
  changed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_status_history_order ON public.order_status_history (order_id, created_at DESC);
CREATE INDEX idx_order_status_history_changed_by ON public.order_status_history (changed_by)
  WHERE changed_by IS NOT NULL;

CREATE OR REPLACE FUNCTION public.log_order_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.order_status_history (order_id, old_status, new_status, note, changed_by)
    VALUES (NEW.id, NULL, NEW.order_status, 'Order created', auth.uid());
  ELSIF TG_OP = 'UPDATE' AND OLD.order_status IS DISTINCT FROM NEW.order_status THEN
    INSERT INTO public.order_status_history (order_id, old_status, new_status, changed_by)
    VALUES (NEW.id, OLD.order_status, NEW.order_status, auth.uid());
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_orders_log_status
  AFTER INSERT OR UPDATE OF order_status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.log_order_status_change();

REVOKE EXECUTE ON FUNCTION public.log_order_status_change() FROM PUBLIC, anon, authenticated;

-- 29. shipments
CREATE TABLE public.shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  courier_name text,
  tracking_number text,
  tracking_url text,
  shipment_status public.shipment_status_enum NOT NULL DEFAULT 'pending',
  shipped_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_shipments_order_id ON public.shipments (order_id);
CREATE INDEX idx_shipments_tracking_number ON public.shipments (tracking_number)
  WHERE tracking_number IS NOT NULL;

CREATE TRIGGER trg_shipments_updated_at
  BEFORE UPDATE ON public.shipments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 30. payment_methods (display config only — NEVER store API secrets here!)
CREATE TABLE public.payment_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code public.payment_method_enum NOT NULL UNIQUE,
  name text NOT NULL CHECK (btrim(name) <> ''),
  provider text NOT NULL CHECK (btrim(provider) <> ''),
  mode public.payment_mode_enum NOT NULL,
  instructions text,
  account_number text,
  logo_url text,
  is_active boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_payment_methods_active ON public.payment_methods (sort_order) WHERE is_active = true;

CREATE TRIGGER trg_payment_methods_updated_at
  BEFORE UPDATE ON public.payment_methods
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 31. payments
-- SECURITY NOTE: `gateway_response` is revoked from direct SELECT by anon/authenticated
-- in migration 000007. Admins read it via `public.get_admin_payment_gateway_response()`.
CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  gateway public.payment_method_enum NOT NULL,
  transaction_id text NOT NULL UNIQUE CHECK (btrim(transaction_id) <> ''),
  gateway_transaction_id text,
  sender_number text,
  proof_note text,
  amount numeric(12, 2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'BDT' CHECK (currency = upper(btrim(currency))),
  payment_status public.payment_status_enum NOT NULL DEFAULT 'pending',
  gateway_response jsonb,
  verified_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Prevent reusing the same bKash/Nagad TrxID or SSLCOMMERZ val_id across orders
CREATE UNIQUE INDEX uq_payments_gateway_tx_id
  ON public.payments (gateway, gateway_transaction_id)
  WHERE gateway_transaction_id IS NOT NULL;

CREATE INDEX idx_payments_order_id ON public.payments (order_id);
CREATE INDEX idx_payments_user_id ON public.payments (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_payments_verified_by ON public.payments (verified_by) WHERE verified_by IS NOT NULL;
CREATE INDEX idx_payments_status ON public.payments (payment_status, created_at DESC);

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.get_admin_payment_gateway_response(p_payment_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_response jsonb;
BEGIN
  IF NOT public.is_admin_or_staff() THEN
    RAISE EXCEPTION 'Forbidden: admin or staff role required'
      USING ERRCODE = '42501';
  END IF;

  SELECT p.gateway_response INTO v_response
  FROM public.payments p
  WHERE p.id = p_payment_id;

  RETURN v_response;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_admin_payment_gateway_response(uuid) TO authenticated, service_role;

-- 32. payment_webhook_events (idempotent gateway callback log)
CREATE TABLE public.payment_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gateway public.payment_method_enum NOT NULL,
  event_id text NOT NULL CHECK (btrim(event_id) <> ''),
  transaction_id text,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  signature_valid boolean,
  processing_status public.webhook_status_enum NOT NULL DEFAULT 'received',
  error_message text,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_webhook_gateway_event UNIQUE (gateway, event_id)
);

CREATE INDEX idx_webhook_events_tx_id ON public.payment_webhook_events (transaction_id)
  WHERE transaction_id IS NOT NULL;
CREATE INDEX idx_webhook_events_status ON public.payment_webhook_events (processing_status, created_at DESC);

-- 33. refunds
CREATE TABLE public.refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  amount numeric(12, 2) NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'BDT' CHECK (currency = upper(btrim(currency))),
  reason text NOT NULL CHECK (btrim(reason) <> ''),
  status public.refund_status_enum NOT NULL DEFAULT 'pending',
  gateway_refund_id text,
  processed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_refunds_payment_id ON public.refunds (payment_id);
CREATE INDEX idx_refunds_order_id ON public.refunds (order_id);
CREATE INDEX idx_refunds_processed_by ON public.refunds (processed_by) WHERE processed_by IS NOT NULL;
CREATE INDEX idx_refunds_status ON public.refunds (status);

CREATE TRIGGER trg_refunds_updated_at
  BEFORE UPDATE ON public.refunds
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 34. coupon_redemptions
CREATE TABLE public.coupon_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id) ON DELETE RESTRICT,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  discount_amount numeric(12, 2) NOT NULL CHECK (discount_amount >= 0),
  redeemed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_coupon_redemptions_coupon_order UNIQUE (coupon_id, order_id)
);

CREATE INDEX idx_coupon_redemptions_coupon_user ON public.coupon_redemptions (coupon_id, user_id);
CREATE INDEX idx_coupon_redemptions_user_id ON public.coupon_redemptions (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_coupon_redemptions_order_id ON public.coupon_redemptions (order_id);

-- -----------------------------------------------------------------------------
-- Atomic Inventory Functions (service_role ONLY — prevents overselling races)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reserve_inventory_item(
  p_product_id uuid,
  p_variant_id uuid,
  p_quantity integer,
  p_order_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inv public.inventory%ROWTYPE;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Quantity must be greater than zero' USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO v_inv
  FROM public.inventory
  WHERE product_id = p_product_id
    AND variant_id IS NOT DISTINCT FROM p_variant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory record not found for product % variant %', p_product_id, p_variant_id
      USING ERRCODE = 'P0002';
  END IF;

  IF (v_inv.stock_quantity - v_inv.reserved_quantity) < p_quantity THEN
    RAISE EXCEPTION 'Insufficient stock for product % (available: %, requested: %)',
      p_product_id, (v_inv.stock_quantity - v_inv.reserved_quantity), p_quantity
      USING ERRCODE = '23514';
  END IF;

  UPDATE public.inventory
  SET reserved_quantity = reserved_quantity + p_quantity,
      updated_at = now()
  WHERE id = v_inv.id;

  INSERT INTO public.inventory_transactions (
    inventory_id, transaction_type, quantity, reference_type, reference_id, note
  )
  VALUES (
    v_inv.id, 'reservation'::public.inventory_tx_type_enum, p_quantity, 'order', p_order_id,
    'Stock reserved at checkout'
  );

  RETURN v_inv.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.release_inventory_item(
  p_product_id uuid,
  p_variant_id uuid,
  p_quantity integer,
  p_order_id uuid,
  p_reason text DEFAULT 'Reservation released'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inv public.inventory%ROWTYPE;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Quantity must be greater than zero' USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO v_inv
  FROM public.inventory
  WHERE product_id = p_product_id
    AND variant_id IS NOT DISTINCT FROM p_variant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory record not found for product % variant %', p_product_id, p_variant_id
      USING ERRCODE = 'P0002';
  END IF;

  IF v_inv.reserved_quantity < p_quantity THEN
    RAISE EXCEPTION 'Cannot release more stock than reserved (reserved: %, requested: %)',
      v_inv.reserved_quantity, p_quantity
      USING ERRCODE = '23514';
  END IF;

  UPDATE public.inventory
  SET reserved_quantity = reserved_quantity - p_quantity,
      updated_at = now()
  WHERE id = v_inv.id;

  INSERT INTO public.inventory_transactions (
    inventory_id, transaction_type, quantity, reference_type, reference_id, note
  )
  VALUES (
    v_inv.id, 'release'::public.inventory_tx_type_enum, -p_quantity, 'order', p_order_id,
    p_reason
  );

  RETURN v_inv.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.commit_inventory_sale(
  p_product_id uuid,
  p_variant_id uuid,
  p_quantity integer,
  p_order_id uuid,
  p_from_reserved boolean DEFAULT true
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inv public.inventory%ROWTYPE;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Quantity must be greater than zero' USING ERRCODE = '22023';
  END IF;

  SELECT *
  INTO v_inv
  FROM public.inventory
  WHERE product_id = p_product_id
    AND variant_id IS NOT DISTINCT FROM p_variant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory record not found for product % variant %', p_product_id, p_variant_id
      USING ERRCODE = 'P0002';
  END IF;

  IF p_from_reserved THEN
    IF v_inv.reserved_quantity < p_quantity OR v_inv.stock_quantity < p_quantity THEN
      RAISE EXCEPTION 'Insufficient reserved/total stock to commit sale (stock: %, reserved: %, requested: %)',
        v_inv.stock_quantity, v_inv.reserved_quantity, p_quantity
        USING ERRCODE = '23514';
    END IF;

    UPDATE public.inventory
    SET stock_quantity = stock_quantity - p_quantity,
        reserved_quantity = reserved_quantity - p_quantity,
        updated_at = now()
    WHERE id = v_inv.id;
  ELSE
    IF (v_inv.stock_quantity - v_inv.reserved_quantity) < p_quantity THEN
      RAISE EXCEPTION 'Insufficient available stock to commit sale (available: %, requested: %)',
        (v_inv.stock_quantity - v_inv.reserved_quantity), p_quantity
        USING ERRCODE = '23514';
    END IF;

    UPDATE public.inventory
    SET stock_quantity = stock_quantity - p_quantity,
        updated_at = now()
    WHERE id = v_inv.id;
  END IF;

  INSERT INTO public.inventory_transactions (
    inventory_id, transaction_type, quantity, reference_type, reference_id, note
  )
  VALUES (
    v_inv.id, 'sale'::public.inventory_tx_type_enum, -p_quantity, 'order', p_order_id,
    'Stock deducted for confirmed/paid order'
  );

  RETURN v_inv.id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.reserve_inventory_item(uuid, uuid, integer, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.release_inventory_item(uuid, uuid, integer, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.commit_inventory_sale(uuid, uuid, integer, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_inventory_item(uuid, uuid, integer, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_inventory_item(uuid, uuid, integer, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.commit_inventory_sale(uuid, uuid, integer, uuid, boolean) TO service_role;
