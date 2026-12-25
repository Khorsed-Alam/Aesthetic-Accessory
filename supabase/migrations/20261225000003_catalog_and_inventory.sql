-- =============================================================================
-- Migration 000003: Catalog, Variants, Inventory, and Tags
-- Tables: brands, categories, products, product_images, product_variants,
--         inventory, inventory_transactions, product_tags, product_tag_assignments
-- =============================================================================

-- 5. brands
CREATE TABLE public.brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (btrim(name) <> ''),
  slug text NOT NULL UNIQUE CHECK (slug = lower(btrim(slug))),
  description text,
  logo_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_brands_active ON public.brands (is_active) WHERE is_active = true;

CREATE TRIGGER trg_brands_updated_at
  BEFORE UPDATE ON public.brands
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. categories (self-referencing hierarchy for Women, Kids & subcategories)
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (btrim(name) <> ''),
  slug text NOT NULL UNIQUE CHECK (slug = lower(btrim(slug))),
  description text,
  image_url text,
  category_type public.category_type_enum NOT NULL DEFAULT 'general',
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_categories_no_self_parent CHECK (parent_id IS NULL OR parent_id <> id)
);

CREATE INDEX idx_categories_parent_id ON public.categories (parent_id);
CREATE INDEX idx_categories_type_active ON public.categories (category_type, sort_order) WHERE is_active = true;

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. products
-- SECURITY NOTE: `cost_price` is admin-only. In migration 000007 we revoke table-level
-- SELECT from anon/authenticated and grant explicit columns excluding `cost_price`.
-- Use `public.storefront_products` or explicit column lists on the frontend.
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  brand_id uuid REFERENCES public.brands(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (btrim(name) <> ''),
  slug text NOT NULL UNIQUE CHECK (slug = lower(btrim(slug))),
  sku text NOT NULL UNIQUE CHECK (btrim(sku) <> ''),
  short_description text,
  description text,
  price numeric(12, 2) NOT NULL CHECK (price >= 0),
  compare_at_price numeric(12, 2) CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
  cost_price numeric(12, 2) CHECK (cost_price IS NULL OR cost_price >= 0),
  thumbnail_url text,
  is_featured boolean NOT NULL DEFAULT false,
  is_best_seller boolean NOT NULL DEFAULT false,
  is_new_arrival boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  meta_title text,
  meta_description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_category_id ON public.products (category_id);
CREATE INDEX idx_products_brand_id ON public.products (brand_id);
CREATE INDEX idx_products_active_created ON public.products (created_at DESC) WHERE is_active = true;
CREATE INDEX idx_products_active_price ON public.products (price) WHERE is_active = true;
CREATE INDEX idx_products_featured ON public.products (created_at DESC) WHERE is_active = true AND is_featured = true;
CREATE INDEX idx_products_best_seller ON public.products (created_at DESC) WHERE is_active = true AND is_best_seller = true;
CREATE INDEX idx_products_new_arrival ON public.products (created_at DESC) WHERE is_active = true AND is_new_arrival = true;
CREATE INDEX idx_products_name_trgm ON public.products USING gin (name extensions.gin_trgm_ops);

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Public storefront view (never exposes cost_price)
CREATE OR REPLACE VIEW public.storefront_products
WITH (security_invoker = true) AS
SELECT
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
FROM public.products
WHERE is_active = true;

-- Admin-only RPC to read product cost_price safely
CREATE OR REPLACE FUNCTION public.get_admin_product_costs(p_product_ids uuid[] DEFAULT NULL)
RETURNS TABLE (
  product_id uuid,
  cost_price numeric(12, 2)
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_admin_or_staff() THEN
    RAISE EXCEPTION 'Forbidden: admin or staff role required'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT p.id, p.cost_price
  FROM public.products p
  WHERE p_product_ids IS NULL OR p.id = ANY(p_product_ids);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_admin_product_costs(uuid[]) TO authenticated, service_role;

-- 8. product_images
CREATE TABLE public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url text NOT NULL CHECK (btrim(image_url) <> ''),
  storage_path text,
  alt_text text,
  sort_order integer NOT NULL DEFAULT 0,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_images_product_sort ON public.product_images (product_id, sort_order);
CREATE INDEX idx_product_images_primary ON public.product_images (product_id) WHERE is_primary = true;

CREATE OR REPLACE FUNCTION public.ensure_single_primary_product_image()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  UPDATE public.product_images
  SET is_primary = false
  WHERE product_id = NEW.product_id
    AND is_primary = true
    AND id IS DISTINCT FROM NEW.id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_product_images_single_primary
  BEFORE INSERT OR UPDATE OF is_primary ON public.product_images
  FOR EACH ROW
  WHEN (NEW.is_primary = true)
  EXECUTE FUNCTION public.ensure_single_primary_product_image();

-- 9. product_variants
CREATE TABLE public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_name text NOT NULL CHECK (btrim(variant_name) <> ''),
  color text,
  size text,
  sku text NOT NULL UNIQUE CHECK (btrim(sku) <> ''),
  price_adjustment numeric(12, 2) NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_variants_product_id ON public.product_variants (product_id);
CREATE INDEX idx_product_variants_active ON public.product_variants (product_id) WHERE is_active = true;

CREATE TRIGGER trg_product_variants_updated_at
  BEFORE UPDATE ON public.product_variants
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Reusable integrity check ensuring variant_id belongs to product_id
CREATE OR REPLACE FUNCTION public.validate_variant_matches_product()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.variant_id IS NOT NULL AND NEW.product_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.product_variants pv
      WHERE pv.id = NEW.variant_id
        AND pv.product_id = NEW.product_id
    ) THEN
      RAISE EXCEPTION 'Variant % does not belong to product %', NEW.variant_id, NEW.product_id
        USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- 10. inventory
CREATE TABLE public.inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE CASCADE,
  stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  reserved_quantity integer NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
  available_quantity integer GENERATED ALWAYS AS (stock_quantity - reserved_quantity) STORED,
  low_stock_threshold integer NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_inventory_reserved_lte_stock CHECK (reserved_quantity <= stock_quantity)
);

-- Compatibility across PostgreSQL 14–17 (NULL-safe uniqueness via partial indexes)
CREATE UNIQUE INDEX uq_inventory_product_no_variant
  ON public.inventory (product_id)
  WHERE variant_id IS NULL;

CREATE UNIQUE INDEX uq_inventory_product_variant
  ON public.inventory (product_id, variant_id)
  WHERE variant_id IS NOT NULL;

CREATE INDEX idx_inventory_variant_id
  ON public.inventory (variant_id)
  WHERE variant_id IS NOT NULL;

CREATE INDEX idx_inventory_low_stock
  ON public.inventory (product_id)
  WHERE (stock_quantity - reserved_quantity) <= low_stock_threshold;

CREATE TRIGGER trg_inventory_updated_at
  BEFORE UPDATE ON public.inventory
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_inventory_validate_variant
  BEFORE INSERT OR UPDATE OF product_id, variant_id ON public.inventory
  FOR EACH ROW EXECUTE FUNCTION public.validate_variant_matches_product();

-- 11. inventory_transactions (immutable stock movement ledger)
CREATE TABLE public.inventory_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_id uuid NOT NULL REFERENCES public.inventory(id) ON DELETE CASCADE,
  transaction_type public.inventory_tx_type_enum NOT NULL,
  quantity integer NOT NULL CHECK (quantity <> 0),
  reference_type text,
  reference_id uuid,
  note text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_inventory_tx_inventory_id ON public.inventory_transactions (inventory_id, created_at DESC);
CREATE INDEX idx_inventory_tx_reference ON public.inventory_transactions (reference_type, reference_id)
  WHERE reference_id IS NOT NULL;
CREATE INDEX idx_inventory_tx_created_by ON public.inventory_transactions (created_by)
  WHERE created_by IS NOT NULL;

-- 12. product_tags
CREATE TABLE public.product_tags (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (btrim(name) <> ''),
  slug text NOT NULL UNIQUE CHECK (slug = lower(btrim(slug))),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 13. product_tag_assignments
CREATE TABLE public.product_tag_assignments (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  tag_id uuid NOT NULL REFERENCES public.product_tags(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (product_id, tag_id)
);

CREATE INDEX idx_product_tag_assignments_tag_id ON public.product_tag_assignments (tag_id);
