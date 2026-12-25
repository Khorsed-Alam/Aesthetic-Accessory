-- =============================================================================
-- Migration 000006: Customer Engagement, Store Content, Returns & Auth Signup Hook
-- Tables: reviews, review_images, contact_messages, faqs, notifications,
--         notification_preferences, store_settings, pages, navigation_menus,
--         social_links, return_requests, return_request_items
-- =============================================================================

-- 35. reviews
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  order_item_id uuid REFERENCES public.order_items(id) ON DELETE SET NULL,
  title text,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  is_verified_purchase boolean NOT NULL DEFAULT false,
  status public.review_status_enum NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_reviews_user_product_order_item
  ON public.reviews (product_id, user_id, order_item_id)
  WHERE user_id IS NOT NULL AND order_item_id IS NOT NULL;

CREATE UNIQUE INDEX uq_reviews_user_product_no_order
  ON public.reviews (product_id, user_id)
  WHERE user_id IS NOT NULL AND order_item_id IS NULL;

CREATE INDEX idx_reviews_product_approved
  ON public.reviews (product_id, created_at DESC)
  WHERE status = 'approved';

CREATE INDEX idx_reviews_user_id ON public.reviews (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_reviews_order_item_id ON public.reviews (order_item_id) WHERE order_item_id IS NOT NULL;
CREATE INDEX idx_reviews_status ON public.reviews (status, created_at DESC);

CREATE TRIGGER trg_reviews_updated_at
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.protect_review_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_staff() THEN
    NEW.id := OLD.id;
    NEW.user_id := OLD.user_id;
    NEW.product_id := OLD.product_id;
    NEW.order_item_id := OLD.order_item_id;
    NEW.is_verified_purchase := OLD.is_verified_purchase;
    NEW.status := OLD.status;
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_reviews_protect_columns
  BEFORE UPDATE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.protect_review_columns();

REVOKE EXECUTE ON FUNCTION public.protect_review_columns() FROM PUBLIC, anon, authenticated;

-- 36. review_images
CREATE TABLE public.review_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id uuid NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  image_url text NOT NULL CHECK (btrim(image_url) <> ''),
  storage_path text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_review_images_review_id ON public.review_images (review_id, sort_order);
CREATE INDEX idx_review_images_storage_path ON public.review_images (storage_path)
  WHERE storage_path IS NOT NULL;

-- 37. contact_messages
CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (btrim(name) <> ''),
  email text NOT NULL CHECK (btrim(email) <> ''),
  phone text,
  subject text,
  message text NOT NULL CHECK (btrim(message) <> ''),
  status public.contact_status_enum NOT NULL DEFAULT 'new',
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_contact_messages_status ON public.contact_messages (status, created_at DESC);

CREATE TRIGGER trg_contact_messages_updated_at
  BEFORE UPDATE ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 38. faqs
CREATE TABLE public.faqs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL DEFAULT 'General' CHECK (btrim(category) <> ''),
  question text NOT NULL CHECK (btrim(question) <> ''),
  answer text NOT NULL CHECK (btrim(answer) <> ''),
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_faqs_active ON public.faqs (category, sort_order) WHERE is_active = true;

CREATE TRIGGER trg_faqs_updated_at
  BEFORE UPDATE ON public.faqs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 39. notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (btrim(title) <> ''),
  message text NOT NULL CHECK (btrim(message) <> ''),
  type public.notification_type_enum NOT NULL DEFAULT 'system',
  action_url text,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_unread
  ON public.notifications (user_id, created_at DESC)
  WHERE is_read = false;

CREATE INDEX idx_notifications_user_created
  ON public.notifications (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.protect_notification_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_staff() THEN
    NEW.id := OLD.id;
    NEW.user_id := OLD.user_id;
    NEW.title := OLD.title;
    NEW.message := OLD.message;
    NEW.type := OLD.type;
    NEW.action_url := OLD.action_url;
    NEW.created_at := OLD.created_at;
    IF NEW.is_read = true AND OLD.read_at IS NULL AND NEW.read_at IS NULL THEN
      NEW.read_at := now();
    ELSIF NEW.is_read = false THEN
      NEW.read_at := NULL;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notifications_protect_columns
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.protect_notification_columns();

REVOKE EXECUTE ON FUNCTION public.protect_notification_columns() FROM PUBLIC, anon, authenticated;

-- 40. notification_preferences
CREATE TABLE public.notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  email_enabled boolean NOT NULL DEFAULT true,
  sms_enabled boolean NOT NULL DEFAULT true,
  order_updates boolean NOT NULL DEFAULT true,
  promo_updates boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_notification_preferences_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 41. store_settings
CREATE TABLE public.store_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key text NOT NULL UNIQUE CHECK (setting_key = lower(btrim(setting_key))),
  setting_value jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  is_public boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_store_settings_public ON public.store_settings (setting_key) WHERE is_public = true;
CREATE INDEX idx_store_settings_updated_by ON public.store_settings (updated_by) WHERE updated_by IS NOT NULL;

CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 42. pages (About, Privacy, Shipping, Returns, Terms, etc.)
CREATE TABLE public.pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (btrim(title) <> ''),
  slug text NOT NULL UNIQUE CHECK (slug = lower(btrim(slug))),
  content text NOT NULL DEFAULT '',
  meta_title text,
  meta_description text,
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_pages_published ON public.pages (slug) WHERE is_published = true;

CREATE TRIGGER trg_pages_updated_at
  BEFORE UPDATE ON public.pages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 43. navigation_menus
CREATE TABLE public.navigation_menus (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_location public.menu_location_enum NOT NULL DEFAULT 'header',
  label text NOT NULL CHECK (btrim(label) <> ''),
  url text NOT NULL CHECK (btrim(url) <> ''),
  parent_id uuid REFERENCES public.navigation_menus(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_nav_no_self_parent CHECK (parent_id IS NULL OR parent_id <> id)
);

CREATE INDEX idx_nav_menus_location_active ON public.navigation_menus (menu_location, sort_order)
  WHERE is_active = true;
CREATE INDEX idx_nav_menus_parent_id ON public.navigation_menus (parent_id)
  WHERE parent_id IS NOT NULL;

CREATE TRIGGER trg_navigation_menus_updated_at
  BEFORE UPDATE ON public.navigation_menus
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 44. social_links
CREATE TABLE public.social_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform text NOT NULL UNIQUE CHECK (platform = lower(btrim(platform))),
  label text NOT NULL CHECK (btrim(label) <> ''),
  url text NOT NULL CHECK (btrim(url) <> ''),
  icon_name text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_social_links_active ON public.social_links (sort_order) WHERE is_active = true;

CREATE TRIGGER trg_social_links_updated_at
  BEFORE UPDATE ON public.social_links
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 45. return_requests
CREATE TABLE public.return_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason text NOT NULL CHECK (btrim(reason) <> ''),
  description text,
  status public.return_status_enum NOT NULL DEFAULT 'requested',
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_return_requests_order_id ON public.return_requests (order_id);
CREATE INDEX idx_return_requests_user_id ON public.return_requests (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_return_requests_status ON public.return_requests (status, created_at DESC);

CREATE TRIGGER trg_return_requests_updated_at
  BEFORE UPDATE ON public.return_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.protect_return_request_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin_or_staff() THEN
    NEW.id := OLD.id;
    NEW.order_id := OLD.order_id;
    NEW.user_id := OLD.user_id;
    NEW.status := OLD.status;
    NEW.admin_note := OLD.admin_note;
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_return_requests_protect_columns
  BEFORE UPDATE ON public.return_requests
  FOR EACH ROW EXECUTE FUNCTION public.protect_return_request_columns();

REVOKE EXECUTE ON FUNCTION public.protect_return_request_columns() FROM PUBLIC, anon, authenticated;

-- 46. return_request_items
CREATE TABLE public.return_request_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  return_request_id uuid NOT NULL REFERENCES public.return_requests(id) ON DELETE CASCADE,
  order_item_id uuid NOT NULL REFERENCES public.order_items(id) ON DELETE RESTRICT,
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_return_items_pair UNIQUE (return_request_id, order_item_id)
);

CREATE INDEX idx_return_request_items_request ON public.return_request_items (return_request_id);
CREATE INDEX idx_return_request_items_order_item ON public.return_request_items (order_item_id);

-- -----------------------------------------------------------------------------
-- Auth Signup Provisioning Trigger (runs after all dependent tables exist)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, email, avatar_url)
  VALUES (
    NEW.id,
    NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), ''),
    NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'phone', NEW.phone, '')), ''),
    NEW.email,
    NULLIF(btrim(COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', '')), '')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  INSERT INTO public.wishlists (user_id, name)
  VALUES (NEW.id, 'My Wishlist')
  ON CONFLICT (user_id, name) DO NOTHING;

  INSERT INTO public.notification_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
