-- =============================================================================
-- Migration 000007: Row Level Security (All 46 Tables), Column Grants & Storage
-- Default-deny posture: RLS enabled on every public table.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Column-Level Privilege Hardening (sensitive columns hidden from client JWT)
--    NOTE: PostgreSQL RLS is row-level, not column-level. To prevent leaking
--    `products.cost_price` or `payments.gateway_response`, revoke table-level
--    SELECT first and re-grant only non-sensitive columns.
-- -----------------------------------------------------------------------------
REVOKE SELECT ON public.products FROM anon, authenticated;
GRANT SELECT (
  id,
  category_id,
  brand_id,
  name,
  slug,
  sku,
  short_description,
  description,
  price,
  compare_at_price,
  thumbnail_url,
  is_featured,
  is_best_seller,
  is_new_arrival,
  is_active,
  meta_title,
  meta_description,
  created_at,
  updated_at
) ON public.products TO anon, authenticated;

GRANT SELECT ON public.storefront_products TO anon, authenticated, service_role;

REVOKE SELECT ON public.payments FROM anon, authenticated;
GRANT SELECT (
  id,
  order_id,
  user_id,
  gateway,
  transaction_id,
  gateway_transaction_id,
  sender_number,
  proof_note,
  amount,
  currency,
  payment_status,
  verified_by,
  verified_at,
  paid_at,
  created_at,
  updated_at
) ON public.payments TO authenticated;

-- -----------------------------------------------------------------------------
-- 2. Enable RLS on ALL 46 Public Tables
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_tag_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recently_viewed_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.navigation_menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.return_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.return_request_items ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 3. A. Users, Roles, Addresses, Admin Activity Logs
-- -----------------------------------------------------------------------------

-- profiles
CREATE POLICY profiles_select_own_or_admin ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (select auth.uid()) OR (select public.is_admin_or_staff()));

CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (id = (select auth.uid()));

CREATE POLICY profiles_update_own_or_admin ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (select auth.uid()) OR (select public.is_admin()))
  WITH CHECK (id = (select auth.uid()) OR (select public.is_admin()));

-- user_roles (admin-only writes; staff cannot escalate themselves to admin)
CREATE POLICY user_roles_select_own_or_admin ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin()));

CREATE POLICY user_roles_insert_admin ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin()));

CREATE POLICY user_roles_update_admin ON public.user_roles
  FOR UPDATE TO authenticated
  USING ((select public.is_admin()))
  WITH CHECK ((select public.is_admin()));

CREATE POLICY user_roles_delete_admin ON public.user_roles
  FOR DELETE TO authenticated
  USING ((select public.is_admin()));

-- addresses
CREATE POLICY addresses_select_own_or_admin ON public.addresses
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin_or_staff()));

CREATE POLICY addresses_insert_own ON public.addresses
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY addresses_update_own ON public.addresses
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY addresses_delete_own ON public.addresses
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- admin_activity_logs (append-only for admin/staff; read admin-only)
CREATE POLICY admin_logs_select_admin ON public.admin_activity_logs
  FOR SELECT TO authenticated
  USING ((select public.is_admin()));

CREATE POLICY admin_logs_insert_staff ON public.admin_activity_logs
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()) AND admin_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- 4. B. Catalog, Variants, Inventory & Tags
-- -----------------------------------------------------------------------------

-- brands
CREATE POLICY brands_select_public_or_staff ON public.brands
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR (select public.is_admin_or_staff()));

CREATE POLICY brands_write_staff_insert ON public.brands
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY brands_write_staff_update ON public.brands
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY brands_write_staff_delete ON public.brands
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- categories
CREATE POLICY categories_select_public_or_staff ON public.categories
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR (select public.is_admin_or_staff()));

CREATE POLICY categories_write_staff_insert ON public.categories
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY categories_write_staff_update ON public.categories
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY categories_write_staff_delete ON public.categories
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- products
CREATE POLICY products_select_public_or_staff ON public.products
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR (select public.is_admin_or_staff()));

CREATE POLICY products_write_staff_insert ON public.products
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY products_write_staff_update ON public.products
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY products_write_staff_delete ON public.products
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- product_images
CREATE POLICY product_images_select_public_or_staff ON public.product_images
  FOR SELECT TO anon, authenticated
  USING (
    (select public.is_admin_or_staff())
    OR EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_images.product_id AND p.is_active = true
    )
  );

CREATE POLICY product_images_write_staff_insert ON public.product_images
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY product_images_write_staff_update ON public.product_images
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY product_images_write_staff_delete ON public.product_images
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- product_variants
CREATE POLICY product_variants_select_public_or_staff ON public.product_variants
  FOR SELECT TO anon, authenticated
  USING (
    (select public.is_admin_or_staff())
    OR (
      product_variants.is_active = true
      AND EXISTS (
        SELECT 1 FROM public.products p
        WHERE p.id = product_variants.product_id AND p.is_active = true
      )
    )
  );

CREATE POLICY product_variants_write_staff_insert ON public.product_variants
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY product_variants_write_staff_update ON public.product_variants
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY product_variants_write_staff_delete ON public.product_variants
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- inventory (read active stock for storefront availability; write admin/staff or service_role)
CREATE POLICY inventory_select_public_or_staff ON public.inventory
  FOR SELECT TO anon, authenticated
  USING (
    (select public.is_admin_or_staff())
    OR EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = inventory.product_id AND p.is_active = true
    )
  );

CREATE POLICY inventory_write_staff_insert ON public.inventory
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY inventory_write_staff_update ON public.inventory
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY inventory_write_staff_delete ON public.inventory
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- inventory_transactions (admin/staff only)
CREATE POLICY inventory_tx_select_staff ON public.inventory_transactions
  FOR SELECT TO authenticated
  USING ((select public.is_admin_or_staff()));

CREATE POLICY inventory_tx_insert_staff ON public.inventory_transactions
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

-- product_tags
CREATE POLICY product_tags_select_public ON public.product_tags
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY product_tags_write_staff_insert ON public.product_tags
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY product_tags_write_staff_update ON public.product_tags
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY product_tags_write_staff_delete ON public.product_tags
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- product_tag_assignments
CREATE POLICY product_tag_assignments_select_public_or_staff ON public.product_tag_assignments
  FOR SELECT TO anon, authenticated
  USING (
    (select public.is_admin_or_staff())
    OR EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_tag_assignments.product_id AND p.is_active = true
    )
  );

CREATE POLICY product_tag_assignments_write_staff_insert ON public.product_tag_assignments
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY product_tag_assignments_write_staff_update ON public.product_tag_assignments
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY product_tag_assignments_write_staff_delete ON public.product_tag_assignments
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- -----------------------------------------------------------------------------
-- 5. C. Shopping Features (Carts, Wishlists, Recently Viewed)
-- -----------------------------------------------------------------------------

-- carts (strictly authenticated owner; anonymous guest carts stay client-side)
CREATE POLICY carts_select_own_or_admin ON public.carts
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin_or_staff()));

CREATE POLICY carts_insert_own ON public.carts
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY carts_update_own ON public.carts
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY carts_delete_own ON public.carts
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- cart_items
CREATE POLICY cart_items_select_own_or_admin ON public.cart_items
  FOR SELECT TO authenticated
  USING (
    (select public.is_admin_or_staff())
    OR EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = (select auth.uid())
    )
  );

CREATE POLICY cart_items_insert_own ON public.cart_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = (select auth.uid())
    )
  );

CREATE POLICY cart_items_update_own ON public.cart_items
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = (select auth.uid())
    )
  );

CREATE POLICY cart_items_delete_own ON public.cart_items
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.carts c
      WHERE c.id = cart_items.cart_id AND c.user_id = (select auth.uid())
    )
  );

-- wishlists
CREATE POLICY wishlists_select_own_or_admin ON public.wishlists
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin_or_staff()));

CREATE POLICY wishlists_insert_own ON public.wishlists
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY wishlists_update_own ON public.wishlists
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY wishlists_delete_own ON public.wishlists
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()));

-- wishlist_items
CREATE POLICY wishlist_items_select_own_or_admin ON public.wishlist_items
  FOR SELECT TO authenticated
  USING (
    (select public.is_admin_or_staff())
    OR EXISTS (
      SELECT 1 FROM public.wishlists w
      WHERE w.id = wishlist_items.wishlist_id AND w.user_id = (select auth.uid())
    )
  );

CREATE POLICY wishlist_items_insert_own ON public.wishlist_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.wishlists w
      WHERE w.id = wishlist_items.wishlist_id AND w.user_id = (select auth.uid())
    )
  );

CREATE POLICY wishlist_items_delete_own ON public.wishlist_items
  FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.wishlists w
      WHERE w.id = wishlist_items.wishlist_id AND w.user_id = (select auth.uid())
    )
  );

-- recently_viewed_products
CREATE POLICY recently_viewed_own ON public.recently_viewed_products
  FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- 6. D. Delivery, Marketing & Promotions
-- -----------------------------------------------------------------------------

-- shipping_zones
CREATE POLICY shipping_zones_select_public_or_staff ON public.shipping_zones
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR (select public.is_admin_or_staff()));

CREATE POLICY shipping_zones_write_staff_insert ON public.shipping_zones
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY shipping_zones_write_staff_update ON public.shipping_zones
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY shipping_zones_write_staff_delete ON public.shipping_zones
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- shipping_methods
CREATE POLICY shipping_methods_select_public_or_staff ON public.shipping_methods
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR (select public.is_admin_or_staff()));

CREATE POLICY shipping_methods_write_staff_insert ON public.shipping_methods
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY shipping_methods_write_staff_update ON public.shipping_methods
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY shipping_methods_write_staff_delete ON public.shipping_methods
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- coupons (only public active in-window coupons visible to customers)
CREATE POLICY coupons_select_public_or_staff ON public.coupons
  FOR SELECT TO anon, authenticated
  USING (
    (select public.is_admin_or_staff())
    OR (
      is_active = true
      AND is_public = true
      AND (start_at IS NULL OR start_at <= now())
      AND (expires_at IS NULL OR expires_at > now())
    )
  );

CREATE POLICY coupons_write_staff_insert ON public.coupons
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY coupons_write_staff_update ON public.coupons
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY coupons_write_staff_delete ON public.coupons
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- promotions
CREATE POLICY promotions_select_public_or_staff ON public.promotions
  FOR SELECT TO anon, authenticated
  USING (
    (select public.is_admin_or_staff())
    OR (
      is_active = true
      AND (start_at IS NULL OR start_at <= now())
      AND (end_at IS NULL OR end_at > now())
    )
  );

CREATE POLICY promotions_write_staff_insert ON public.promotions
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY promotions_write_staff_update ON public.promotions
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY promotions_write_staff_delete ON public.promotions
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- banners
CREATE POLICY banners_select_public_or_staff ON public.banners
  FOR SELECT TO anon, authenticated
  USING (
    (select public.is_admin_or_staff())
    OR (
      is_active = true
      AND (start_at IS NULL OR start_at <= now())
      AND (end_at IS NULL OR end_at > now())
    )
  );

CREATE POLICY banners_write_staff_insert ON public.banners
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY banners_write_staff_update ON public.banners
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY banners_write_staff_delete ON public.banners
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- newsletter_subscribers (public insert only; prevents email harvesting)
CREATE POLICY newsletter_insert_public ON public.newsletter_subscribers
  FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'subscribed' AND unsubscribed_at IS NULL);

CREATE POLICY newsletter_select_staff ON public.newsletter_subscribers
  FOR SELECT TO authenticated
  USING ((select public.is_admin_or_staff()));

CREATE POLICY newsletter_modify_staff ON public.newsletter_subscribers
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY newsletter_delete_admin ON public.newsletter_subscribers
  FOR DELETE TO authenticated
  USING ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- 7. E. Orders, Shipments, Payments, Refunds & Coupon Redemptions
--    NO direct customer writes — mutations happen via Edge Functions / service_role.
-- -----------------------------------------------------------------------------

-- orders
CREATE POLICY orders_select_own_or_staff ON public.orders
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin_or_staff()));

CREATE POLICY orders_update_staff ON public.orders
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

-- order_items
CREATE POLICY order_items_select_own_or_staff ON public.order_items
  FOR SELECT TO authenticated
  USING (
    (select public.is_admin_or_staff())
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id AND o.user_id = (select auth.uid())
    )
  );

-- order_addresses
CREATE POLICY order_addresses_select_own_or_staff ON public.order_addresses
  FOR SELECT TO authenticated
  USING (
    (select public.is_admin_or_staff())
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_addresses.order_id AND o.user_id = (select auth.uid())
    )
  );

-- order_status_history
CREATE POLICY order_status_history_select_own_or_staff ON public.order_status_history
  FOR SELECT TO authenticated
  USING (
    (select public.is_admin_or_staff())
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_status_history.order_id AND o.user_id = (select auth.uid())
    )
  );

CREATE POLICY order_status_history_insert_staff ON public.order_status_history
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

-- shipments
CREATE POLICY shipments_select_own_or_staff ON public.shipments
  FOR SELECT TO authenticated
  USING (
    (select public.is_admin_or_staff())
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = shipments.order_id AND o.user_id = (select auth.uid())
    )
  );

CREATE POLICY shipments_write_staff_insert ON public.shipments
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY shipments_write_staff_update ON public.shipments
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY shipments_write_staff_delete ON public.shipments
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- payment_methods (public read of active methods; admin writes)
CREATE POLICY payment_methods_select_public_or_staff ON public.payment_methods
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR (select public.is_admin_or_staff()));

CREATE POLICY payment_methods_write_admin_insert ON public.payment_methods
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin()));

CREATE POLICY payment_methods_write_admin_update ON public.payment_methods
  FOR UPDATE TO authenticated
  USING ((select public.is_admin()))
  WITH CHECK ((select public.is_admin()));

CREATE POLICY payment_methods_write_admin_delete ON public.payment_methods
  FOR DELETE TO authenticated
  USING ((select public.is_admin()));

-- payments (customers read own; admin/staff read all; writes server-side or staff verification)
CREATE POLICY payments_select_own_or_staff ON public.payments
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin_or_staff()));

CREATE POLICY payments_update_staff ON public.payments
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

-- payment_webhook_events (admin/staff read only; writes strictly via service_role)
CREATE POLICY webhook_events_select_admin ON public.payment_webhook_events
  FOR SELECT TO authenticated
  USING ((select public.is_admin()));

-- refunds
CREATE POLICY refunds_select_own_or_staff ON public.refunds
  FOR SELECT TO authenticated
  USING (
    (select public.is_admin_or_staff())
    OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = refunds.order_id AND o.user_id = (select auth.uid())
    )
  );

CREATE POLICY refunds_write_admin_insert ON public.refunds
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin()));

CREATE POLICY refunds_write_admin_update ON public.refunds
  FOR UPDATE TO authenticated
  USING ((select public.is_admin()))
  WITH CHECK ((select public.is_admin()));

CREATE POLICY refunds_write_admin_delete ON public.refunds
  FOR DELETE TO authenticated
  USING ((select public.is_admin()));

-- coupon_redemptions
CREATE POLICY coupon_redemptions_select_own_or_staff ON public.coupon_redemptions
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin_or_staff()));

-- -----------------------------------------------------------------------------
-- 8. F. Engagement, Content & Returns
-- -----------------------------------------------------------------------------

-- reviews
CREATE POLICY reviews_select_approved_own_or_staff ON public.reviews
  FOR SELECT TO anon, authenticated
  USING (
    status = 'approved'
    OR ((select auth.uid()) IS NOT NULL AND user_id = (select auth.uid()))
    OR (select public.is_admin_or_staff())
  );

CREATE POLICY reviews_insert_own ON public.reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND status = 'pending'
    AND is_verified_purchase = false
    AND (
      order_item_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.order_items oi
        JOIN public.orders o ON o.id = oi.order_id
        WHERE oi.id = reviews.order_item_id
          AND o.user_id = (select auth.uid())
          AND oi.product_id = reviews.product_id
      )
    )
  );

CREATE POLICY reviews_update_own_pending_or_staff ON public.reviews
  FOR UPDATE TO authenticated
  USING (
    (user_id = (select auth.uid()) AND status = 'pending')
    OR (select public.is_admin_or_staff())
  )
  WITH CHECK (
    (user_id = (select auth.uid()) AND status = 'pending')
    OR (select public.is_admin_or_staff())
  );

CREATE POLICY reviews_delete_own_or_staff ON public.reviews
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin_or_staff()));

-- review_images
CREATE POLICY review_images_select_visible ON public.review_images
  FOR SELECT TO anon, authenticated
  USING (
    (select public.is_admin_or_staff())
    OR EXISTS (
      SELECT 1 FROM public.reviews r
      WHERE r.id = review_images.review_id
        AND (r.status = 'approved' OR ((select auth.uid()) IS NOT NULL AND r.user_id = (select auth.uid())))
    )
  );

CREATE POLICY review_images_insert_own ON public.review_images
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.reviews r
      WHERE r.id = review_images.review_id
        AND r.user_id = (select auth.uid())
        AND r.status = 'pending'
    )
  );

CREATE POLICY review_images_delete_own_or_staff ON public.review_images
  FOR DELETE TO authenticated
  USING (
    (select public.is_admin_or_staff())
    OR EXISTS (
      SELECT 1 FROM public.reviews r
      WHERE r.id = review_images.review_id AND r.user_id = (select auth.uid())
    )
  );

-- contact_messages (public submit only; staff/admin triage)
CREATE POLICY contact_messages_insert_public ON public.contact_messages
  FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'new' AND admin_note IS NULL);

CREATE POLICY contact_messages_select_staff ON public.contact_messages
  FOR SELECT TO authenticated
  USING ((select public.is_admin_or_staff()));

CREATE POLICY contact_messages_update_staff ON public.contact_messages
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY contact_messages_delete_admin ON public.contact_messages
  FOR DELETE TO authenticated
  USING ((select public.is_admin()));

-- faqs
CREATE POLICY faqs_select_public_or_staff ON public.faqs
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR (select public.is_admin_or_staff()));

CREATE POLICY faqs_write_staff_insert ON public.faqs
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY faqs_write_staff_update ON public.faqs
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY faqs_write_staff_delete ON public.faqs
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- notifications
CREATE POLICY notifications_select_own_or_admin ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin()));

CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

CREATE POLICY notifications_write_staff ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY notifications_delete_own_or_admin ON public.notifications
  FOR DELETE TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin()));

-- notification_preferences
CREATE POLICY notification_prefs_own ON public.notification_preferences
  FOR ALL TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

-- store_settings (public keys readable by storefront; private keys admin-only)
CREATE POLICY store_settings_select_public_or_staff ON public.store_settings
  FOR SELECT TO anon, authenticated
  USING (is_public = true OR (select public.is_admin_or_staff()));

CREATE POLICY store_settings_write_admin_insert ON public.store_settings
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin()));

CREATE POLICY store_settings_write_admin_update ON public.store_settings
  FOR UPDATE TO authenticated
  USING ((select public.is_admin()))
  WITH CHECK ((select public.is_admin()));

CREATE POLICY store_settings_write_admin_delete ON public.store_settings
  FOR DELETE TO authenticated
  USING ((select public.is_admin()));

-- pages
CREATE POLICY pages_select_published_or_staff ON public.pages
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR (select public.is_admin_or_staff()));

CREATE POLICY pages_write_staff_insert ON public.pages
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY pages_write_staff_update ON public.pages
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY pages_write_staff_delete ON public.pages
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- navigation_menus
CREATE POLICY nav_menus_select_active_or_staff ON public.navigation_menus
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR (select public.is_admin_or_staff()));

CREATE POLICY nav_menus_write_staff_insert ON public.navigation_menus
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY nav_menus_write_staff_update ON public.navigation_menus
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY nav_menus_write_staff_delete ON public.navigation_menus
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- social_links
CREATE POLICY social_links_select_active_or_staff ON public.social_links
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR (select public.is_admin_or_staff()));

CREATE POLICY social_links_write_staff_insert ON public.social_links
  FOR INSERT TO authenticated
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY social_links_write_staff_update ON public.social_links
  FOR UPDATE TO authenticated
  USING ((select public.is_admin_or_staff()))
  WITH CHECK ((select public.is_admin_or_staff()));

CREATE POLICY social_links_write_staff_delete ON public.social_links
  FOR DELETE TO authenticated
  USING ((select public.is_admin_or_staff()));

-- return_requests
CREATE POLICY return_requests_select_own_or_staff ON public.return_requests
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()) OR (select public.is_admin_or_staff()));

CREATE POLICY return_requests_insert_own_delivered ON public.return_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND status = 'requested'
    AND admin_note IS NULL
    AND EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = return_requests.order_id
        AND o.user_id = (select auth.uid())
        AND o.order_status = 'delivered'
    )
  );

CREATE POLICY return_requests_update_own_or_staff ON public.return_requests
  FOR UPDATE TO authenticated
  USING (
    (user_id = (select auth.uid()) AND status = 'requested')
    OR (select public.is_admin_or_staff())
  )
  WITH CHECK (
    (user_id = (select auth.uid()) AND status = 'requested')
    OR (select public.is_admin_or_staff())
  );

-- return_request_items (enforces order_item belongs to the same order)
CREATE POLICY return_request_items_select_own_or_staff ON public.return_request_items
  FOR SELECT TO authenticated
  USING (
    (select public.is_admin_or_staff())
    OR EXISTS (
      SELECT 1 FROM public.return_requests rr
      WHERE rr.id = return_request_items.return_request_id
        AND rr.user_id = (select auth.uid())
    )
  );

CREATE POLICY return_request_items_insert_own ON public.return_request_items
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.return_requests rr
      JOIN public.order_items oi ON oi.id = return_request_items.order_item_id
      WHERE rr.id = return_request_items.return_request_id
        AND rr.user_id = (select auth.uid())
        AND rr.status = 'requested'
        AND oi.order_id = rr.order_id
        AND return_request_items.quantity <= oi.quantity
    )
  );

-- -----------------------------------------------------------------------------
-- 9. Supabase Storage Buckets & Policies (6 buckets)
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images',  'product-images',  true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('category-images', 'category-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('banners',         'banners',         true, 8388608, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('site-assets',     'site-assets',     true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'image/x-icon']),
  ('avatars',         'avatars',         true, 2097152, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('review-images',   'review-images',   true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- Admin-managed public storefront buckets
CREATE POLICY storage_public_catalog_read ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id IN ('product-images', 'category-images', 'banners', 'site-assets'));

CREATE POLICY storage_public_catalog_insert_staff ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('product-images', 'category-images', 'banners', 'site-assets')
    AND (select public.is_admin_or_staff())
  );

CREATE POLICY storage_public_catalog_update_staff ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('product-images', 'category-images', 'banners', 'site-assets')
    AND (select public.is_admin_or_staff())
  )
  WITH CHECK (
    bucket_id IN ('product-images', 'category-images', 'banners', 'site-assets')
    AND (select public.is_admin_or_staff())
  );

CREATE POLICY storage_public_catalog_delete_staff ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('product-images', 'category-images', 'banners', 'site-assets')
    AND (select public.is_admin_or_staff())
  );

-- Customer avatars (folder-scoped: `{auth.uid()}/filename`)
CREATE POLICY storage_avatars_read ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'avatars');

CREATE POLICY storage_avatars_insert_own ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

CREATE POLICY storage_avatars_update_own ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

CREATE POLICY storage_avatars_delete_own ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars'
    AND ((storage.foldername(name))[1] = (select auth.uid())::text OR (select public.is_admin()))
  );

-- Customer review images (folder-scoped upload; metadata SELECT limited to approved reviews, owner, or staff)
-- NOTE: Because `public = true`, direct `/object/public/` URLs bypass Storage SELECT RLS in Supabase.
-- If unapproved review photos must remain completely private until moderation, flip `public` to `false`
-- and serve approved images via signed URLs or copy approved objects into a public bucket.
CREATE POLICY storage_review_images_read ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (
    bucket_id = 'review-images'
    AND (
      (select public.is_admin_or_staff())
      OR ((select auth.uid()) IS NOT NULL AND (storage.foldername(name))[1] = (select auth.uid())::text)
      OR EXISTS (
        SELECT 1
        FROM public.review_images ri
        JOIN public.reviews r ON r.id = ri.review_id
        WHERE ri.storage_path = storage.objects.name
          AND r.status = 'approved'
      )
    )
  );

CREATE POLICY storage_review_images_insert_own ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'review-images'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
  );

CREATE POLICY storage_review_images_delete_own_or_staff ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'review-images'
    AND ((storage.foldername(name))[1] = (select auth.uid())::text OR (select public.is_admin_or_staff()))
  );
