-- Phase 07: Server-side cart stock validation & owner-only cart/wishlist read privacy.
-- Forward-only migration; does not modify any previously applied migration.

-- 1. Validate product existence, active status, variant ownership, and available stock
--    whenever a cart item is inserted or updated.
CREATE OR REPLACE FUNCTION public.validate_cart_item_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_product_active boolean;
  v_variant_valid boolean;
  v_variant_active boolean;
  v_available integer;
BEGIN
  IF NEW.quantity IS NULL OR NEW.quantity <= 0 THEN
    RAISE EXCEPTION 'INVALID_QUANTITY' USING ERRCODE = '23514';
  END IF;

  SELECT p.is_active
    INTO v_product_active
  FROM public.products p
  WHERE p.id = NEW.product_id;

  IF v_product_active IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'PRODUCT_UNAVAILABLE' USING ERRCODE = '23514';
  END IF;

  IF NEW.variant_id IS NOT NULL THEN
    SELECT (pv.product_id = NEW.product_id), pv.is_active
      INTO v_variant_valid, v_variant_active
    FROM public.product_variants pv
    WHERE pv.id = NEW.variant_id;

    IF v_variant_valid IS DISTINCT FROM true OR v_variant_active IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'VARIANT_UNAVAILABLE' USING ERRCODE = '23514';
    END IF;

    SELECT COALESCE(i.available_quantity, 0)
      INTO v_available
    FROM public.inventory i
    WHERE i.product_id = NEW.product_id
      AND i.variant_id = NEW.variant_id
    LIMIT 1;
  ELSE
    SELECT COALESCE(i.available_quantity, 0)
      INTO v_available
    FROM public.inventory i
    WHERE i.product_id = NEW.product_id
      AND i.variant_id IS NULL
    LIMIT 1;
  END IF;

  v_available := COALESCE(v_available, 0);

  IF v_available <= 0 THEN
    RAISE EXCEPTION 'OUT_OF_STOCK' USING ERRCODE = '23514';
  END IF;

  IF NEW.quantity > v_available THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK:%', v_available USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cart_items_validate_stock ON public.cart_items;
CREATE TRIGGER trg_cart_items_validate_stock
  BEFORE INSERT OR UPDATE OF quantity, product_id, variant_id
  ON public.cart_items
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_cart_item_stock();

-- 2. Tighten SELECT policies on private shopping tables to owner-only
--    so staff/admins do not receive unnecessary customer-private cart/wishlist data.
DROP POLICY IF EXISTS carts_select_own_or_admin ON public.carts;
CREATE POLICY carts_select_own
  ON public.carts
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS cart_items_select_own_or_admin ON public.cart_items;
CREATE POLICY cart_items_select_own
  ON public.cart_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.carts c
      WHERE c.id = cart_items.cart_id
        AND c.user_id = (SELECT auth.uid())
    )
  );

DROP POLICY IF EXISTS wishlists_select_own_or_admin ON public.wishlists;
CREATE POLICY wishlists_select_own
  ON public.wishlists
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS wishlist_items_select_own_or_admin ON public.wishlist_items;
CREATE POLICY wishlist_items_select_own
  ON public.wishlist_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.wishlists w
      WHERE w.id = wishlist_items.wishlist_id
        AND w.user_id = (SELECT auth.uid())
    )
  );
