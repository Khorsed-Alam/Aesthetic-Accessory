-- =============================================================================
-- Migration 000004: Shopping, Delivery Configuration, and Marketing
-- Tables: carts, cart_items, wishlists, wishlist_items, recently_viewed_products,
--         shipping_zones, shipping_methods, coupons, promotions, banners,
--         newsletter_subscribers
-- =============================================================================

-- 14. carts (guest carts stay local in Zustand until login; DB session carts are server-only)
CREATE TABLE public.carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_carts_owner CHECK (user_id IS NOT NULL OR session_id IS NOT NULL)
);

CREATE UNIQUE INDEX uq_carts_user_id ON public.carts (user_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX uq_carts_session_id ON public.carts (session_id)
  WHERE session_id IS NOT NULL AND user_id IS NULL;

CREATE TRIGGER trg_carts_updated_at
  BEFORE UPDATE ON public.carts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 15. cart_items
CREATE TABLE public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_cart_items_no_variant
  ON public.cart_items (cart_id, product_id)
  WHERE variant_id IS NULL;

CREATE UNIQUE INDEX uq_cart_items_with_variant
  ON public.cart_items (cart_id, product_id, variant_id)
  WHERE variant_id IS NOT NULL;

CREATE INDEX idx_cart_items_cart_id ON public.cart_items (cart_id);
CREATE INDEX idx_cart_items_product_id ON public.cart_items (product_id);
CREATE INDEX idx_cart_items_variant_id ON public.cart_items (variant_id)
  WHERE variant_id IS NOT NULL;

CREATE TRIGGER trg_cart_items_updated_at
  BEFORE UPDATE ON public.cart_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_cart_items_validate_variant
  BEFORE INSERT OR UPDATE OF product_id, variant_id ON public.cart_items
  FOR EACH ROW EXECUTE FUNCTION public.validate_variant_matches_product();

-- 16. wishlists
CREATE TABLE public.wishlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'My Wishlist' CHECK (btrim(name) <> ''),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_wishlists_user_name UNIQUE (user_id, name)
);

CREATE INDEX idx_wishlists_user_id ON public.wishlists (user_id);

CREATE TRIGGER trg_wishlists_updated_at
  BEFORE UPDATE ON public.wishlists
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 17. wishlist_items
CREATE TABLE public.wishlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wishlist_id uuid NOT NULL REFERENCES public.wishlists(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_wishlist_items_pair UNIQUE (wishlist_id, product_id)
);

CREATE INDEX idx_wishlist_items_wishlist_id ON public.wishlist_items (wishlist_id);
CREATE INDEX idx_wishlist_items_product_id ON public.wishlist_items (product_id);

-- 18. recently_viewed_products
CREATE TABLE public.recently_viewed_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_recently_viewed_user_product UNIQUE (user_id, product_id)
);

CREATE INDEX idx_recently_viewed_user_time
  ON public.recently_viewed_products (user_id, viewed_at DESC);
CREATE INDEX idx_recently_viewed_product_id
  ON public.recently_viewed_products (product_id);

-- 19. shipping_zones (Bangladesh district-based delivery fees)
CREATE TABLE public.shipping_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_name text NOT NULL UNIQUE CHECK (btrim(zone_name) <> ''),
  districts text[] NOT NULL DEFAULT '{}'::text[],
  delivery_fee numeric(12, 2) NOT NULL CHECK (delivery_fee >= 0),
  free_shipping_threshold numeric(12, 2) CHECK (free_shipping_threshold IS NULL OR free_shipping_threshold >= 0),
  estimated_days text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_shipping_zones_active ON public.shipping_zones (is_active) WHERE is_active = true;
CREATE INDEX idx_shipping_zones_districts ON public.shipping_zones USING gin (districts);

CREATE TRIGGER trg_shipping_zones_updated_at
  BEFORE UPDATE ON public.shipping_zones
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 20. shipping_methods
CREATE TABLE public.shipping_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code = lower(btrim(code))),
  name text NOT NULL CHECK (btrim(name) <> ''),
  description text,
  base_fee numeric(12, 2) NOT NULL DEFAULT 0 CHECK (base_fee >= 0),
  estimated_days text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_shipping_methods_active ON public.shipping_methods (sort_order) WHERE is_active = true;

CREATE TRIGGER trg_shipping_methods_updated_at
  BEFORE UPDATE ON public.shipping_methods
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 21. coupons
CREATE TABLE public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL CHECK (btrim(code) <> ''),
  description text,
  discount_type public.discount_type_enum NOT NULL,
  discount_value numeric(12, 2) NOT NULL CHECK (discount_value > 0),
  min_order_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  max_discount numeric(12, 2) CHECK (max_discount IS NULL OR max_discount >= 0),
  usage_limit integer CHECK (usage_limit IS NULL OR usage_limit > 0),
  per_user_limit integer CHECK (per_user_limit IS NULL OR per_user_limit > 0),
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  start_at timestamptz,
  expires_at timestamptz,
  is_public boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_coupons_percentage_range CHECK (
    discount_type <> 'percentage' OR discount_value <= 100
  ),
  CONSTRAINT chk_coupons_date_window CHECK (
    expires_at IS NULL OR start_at IS NULL OR expires_at > start_at
  )
);

CREATE UNIQUE INDEX uq_coupons_code_upper ON public.coupons (upper(code));
CREATE INDEX idx_coupons_active_window ON public.coupons (is_active, start_at, expires_at)
  WHERE is_active = true;

CREATE OR REPLACE FUNCTION public.normalize_coupon_code()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.code := upper(btrim(NEW.code));
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_coupons_normalize_code
  BEFORE INSERT OR UPDATE OF code ON public.coupons
  FOR EACH ROW EXECUTE FUNCTION public.normalize_coupon_code();

CREATE TRIGGER trg_coupons_updated_at
  BEFORE UPDATE ON public.coupons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 22. promotions
CREATE TABLE public.promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (btrim(title) <> ''),
  slug text NOT NULL UNIQUE CHECK (slug = lower(btrim(slug))),
  description text,
  banner_url text,
  discount_label text,
  start_at timestamptz,
  end_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_promotions_date_window CHECK (
    end_at IS NULL OR start_at IS NULL OR end_at > start_at
  )
);

CREATE INDEX idx_promotions_active_window ON public.promotions (is_active, start_at, end_at)
  WHERE is_active = true;

CREATE TRIGGER trg_promotions_updated_at
  BEFORE UPDATE ON public.promotions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 23. banners
CREATE TABLE public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (btrim(title) <> ''),
  subtitle text,
  image_url text NOT NULL CHECK (btrim(image_url) <> ''),
  mobile_image_url text,
  cta_label text,
  link_url text,
  placement public.banner_placement_enum NOT NULL DEFAULT 'hero',
  sort_order integer NOT NULL DEFAULT 0,
  start_at timestamptz,
  end_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_banners_date_window CHECK (
    end_at IS NULL OR start_at IS NULL OR end_at > start_at
  )
);

CREATE INDEX idx_banners_placement_active ON public.banners (placement, sort_order)
  WHERE is_active = true;

CREATE TRIGGER trg_banners_updated_at
  BEFORE UPDATE ON public.banners
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 24. newsletter_subscribers
CREATE TABLE public.newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL CHECK (btrim(email) <> ''),
  status public.subscriber_status_enum NOT NULL DEFAULT 'subscribed',
  subscribed_at timestamptz NOT NULL DEFAULT now(),
  unsubscribed_at timestamptz
);

CREATE UNIQUE INDEX uq_newsletter_email_lower ON public.newsletter_subscribers (lower(email));
