-- =============================================================================
-- Seed Data: Aesthetic Accessory (Idempotent Starter Configuration)
-- NOTE: Contact details, bKash/Nagad numbers, and sample products below are
--       PLACEHOLDER values for development/staging. Replace before launch!
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Store Settings
-- -----------------------------------------------------------------------------
INSERT INTO public.store_settings (setting_key, setting_value, description, is_public)
VALUES
  ('store_name',        '"Aesthetic Accessory"'::jsonb,               'Public store brand name', true),
  ('brand_slogan_bn',   '"ছোটদের হাসি, বড়দের আস্থা।"'::jsonb,          'Primary Bangla slogan', true),
  ('brand_tagline_en',  '"Where Beauty Meets Trust."'::jsonb,         'Primary English tagline', true),
  ('currency',          '{"code":"BDT","symbol":"৳"}'::jsonb,         'Default store currency', true),
  ('contact_info',      '{"email":"hello@aestheticaccessory.example","phone":"+8801XXXXXXXXX","whatsapp":"+8801XXXXXXXXX","address":"Dhaka, Bangladesh (placeholder)"}'::jsonb, 'Placeholder store contact details', true),
  ('announcement_bar',  '{"enabled":true,"text":"Free delivery inside Dhaka on orders over ৳1,500!"}'::jsonb, 'Top storefront announcement strip', true),
  ('order_settings',    '{"low_stock_alert_threshold":5,"reservation_expiry_minutes":30,"allow_guest_checkout":true}'::jsonb, 'Internal checkout configuration', false)
ON CONFLICT (setting_key) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 2. Shipping Zones & Methods (Bangladesh)
-- -----------------------------------------------------------------------------
INSERT INTO public.shipping_zones (zone_name, districts, delivery_fee, free_shipping_threshold, estimated_days, is_active)
VALUES
  ('Inside Dhaka',   ARRAY['Dhaka'],                                        60.00, 1500.00, '1-2 business days', true),
  ('Dhaka Suburbs',  ARRAY['Gazipur', 'Narayanganj', 'Savar', 'Keraniganj'], 100.00, 2000.00, '2-3 business days', true),
  ('Outside Dhaka',  ARRAY['Chattogram', 'Sylhet', 'Rajshahi', 'Khulna', 'Barishal', 'Rangpur', 'Mymensingh', 'Cumilla', 'Cox''s Bazar', 'Bogura', 'Other'], 120.00, 2500.00, '3-5 business days', true)
ON CONFLICT (zone_name) DO NOTHING;

INSERT INTO public.shipping_methods (code, name, description, base_fee, estimated_days, is_active, sort_order)
VALUES
  ('standard', 'Standard Delivery', 'Regular doorstep courier delivery across Bangladesh.', 0.00, '2-5 business days', true, 1),
  ('express',  'Express Dhaka Delivery', 'Priority same/next-day delivery inside Dhaka city.', 60.00, 'Within 24 hours', true, 2)
ON CONFLICT (code) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 3. Payment Methods (Launch: COD + SSLCOMMERZ + Manual bKash/Nagad)
--    Direct bKash/Nagad/aamarPay API rows are seeded inactive until approved.
-- -----------------------------------------------------------------------------
INSERT INTO public.payment_methods (code, name, provider, mode, instructions, account_number, is_active, sort_order)
VALUES
  ('cod',          'Cash on Delivery',         'cod',        'offline',             'Pay with cash when your parcel arrives.', NULL, true, 1),
  ('sslcommerz',   'Online Payment (SSLCOMMERZ)', 'sslcommerz', 'gateway',          'Pay securely with bKash, Nagad, Rocket, Visa, Mastercard, or Internet Banking.', NULL, true, 2),
  ('bkash_manual', 'bKash (Manual Verify)',    'bkash',      'manual_verification', 'Send Money to the bKash number below and enter your Sender Number & TrxID. (Replace placeholder number!)', '01XXXXXXXXX (placeholder)', true, 3),
  ('nagad_manual', 'Nagad (Manual Verify)',    'nagad',      'manual_verification', 'Send Money to the Nagad number below and enter your Sender Number & TrxID. (Replace placeholder number!)', '01XXXXXXXXX (placeholder)', true, 4),
  ('bkash',        'bKash (Direct API)',       'bkash',      'gateway',             'Direct tokenized bKash merchant checkout (enable after merchant approval).', NULL, false, 5),
  ('nagad',        'Nagad (Direct API)',       'nagad',      'gateway',             'Direct Nagad merchant checkout (enable after merchant approval).', NULL, false, 6),
  ('aamarpay',     'aamarPay',                 'aamarpay',   'gateway',             'Alternative Bangladesh payment gateway (optional).', NULL, false, 7)
ON CONFLICT (code) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 4. Brand & Categories (Women & Kids Hierarchy)
-- -----------------------------------------------------------------------------
INSERT INTO public.brands (name, slug, description, is_active)
VALUES
  ('Aesthetic Accessory', 'aesthetic-accessory', 'Thoughtfully curated accessories for women and kids.', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.categories (name, slug, description, category_type, is_active, sort_order)
VALUES
  ('Women',           'women',            'Timeless everyday elegance for women.', 'women', true, 1),
  ('Kids',            'kids',             'Safe, gentle, and joyful accessories for kids.', 'kids', true, 2),
  ('Gift Sets',       'gift-sets',        'Curated gift boxes ready for birthdays and celebrations.', 'general', true, 3)
ON CONFLICT (slug) DO NOTHING;

-- Women subcategories
INSERT INTO public.categories (parent_id, name, slug, description, category_type, is_active, sort_order)
SELECT c.id, v.name, v.slug, v.description, 'women'::public.category_type_enum, true, v.sort_order
FROM public.categories c
CROSS JOIN (VALUES
  ('Necklaces',        'women-necklaces',        'Pearl, pendant, and layered necklaces.', 1),
  ('Earrings',         'women-earrings',         'Studs, hoops, and delicate drop earrings.', 2),
  ('Bracelets',        'women-bracelets',        'Charm bracelets and minimalist bangles.', 3),
  ('Hair Accessories', 'women-hair-accessories', 'Claw clips, scrunchies, and satin ribbons.', 4),
  ('Bags & Pouches',   'women-bags-pouches',     'Mini purses, totes, and jewelry pouches.', 5)
) AS v(name, slug, description, sort_order)
WHERE c.slug = 'women'
ON CONFLICT (slug) DO NOTHING;

-- Kids subcategories
INSERT INTO public.categories (parent_id, name, slug, description, category_type, is_active, sort_order)
SELECT c.id, v.name, v.slug, v.description, 'kids'::public.category_type_enum, true, v.sort_order
FROM public.categories c
CROSS JOIN (VALUES
  ('Hair Clips & Bows', 'kids-clips-bows',   'Soft-grip clips and pastel bows.', 1),
  ('Headbands',         'kids-headbands',    'Comfortable padded and floral headbands.', 2),
  ('Kids Jewelry Sets', 'kids-jewelry-sets', 'Lightweight, kid-friendly charm sets.', 3),
  ('Mini Bags',         'kids-mini-bags',    'Cute crossbody and outing bags.', 4)
) AS v(name, slug, description, sort_order)
WHERE c.slug = 'kids'
ON CONFLICT (slug) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 5. Product Tags
-- -----------------------------------------------------------------------------
INSERT INTO public.product_tags (name, slug)
VALUES
  ('New Arrival', 'new-arrival'),
  ('Best Seller', 'best-seller'),
  ('Gift Ready',  'gift-ready'),
  ('Kids Safe',   'kids-safe'),
  ('Pearl',       'pearl'),
  ('Rose Gold',   'rose-gold')
ON CONFLICT (slug) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 6. Sample Placeholder Products (DEV/STAGING ONLY — replace with real catalog)
-- -----------------------------------------------------------------------------
INSERT INTO public.products (
  category_id, brand_id, name, slug, sku,
  short_description, description, price, compare_at_price, cost_price,
  is_featured, is_best_seller, is_new_arrival, is_active
)
SELECT
  c.id,
  b.id,
  v.name,
  v.slug,
  v.sku,
  v.short_description,
  v.description,
  v.price,
  v.compare_at_price,
  v.cost_price,
  v.is_featured,
  v.is_best_seller,
  v.is_new_arrival,
  true
FROM (VALUES
  ('women-necklaces', 'Elegant Pearl Pendant Necklace [SAMPLE]', 'sample-elegant-pearl-necklace', 'AA-WMN-001',
   'Delicate freshwater-style pearl pendant on a rose-gold-tone chain.',
   'Placeholder sample product for staging. Replace with verified product photography and specs.',
   1250.00, 1550.00, 620.00, true, true, true),
  ('women-hair-accessories', 'Pastel Velvet Claw Clip Set [SAMPLE]', 'sample-pastel-claw-clip-set', 'AA-WMN-002',
   'Set of 3 soft-matte blush, ivory, and rose claw clips.',
   'Placeholder sample product for staging. Replace with verified product photography and specs.',
   650.00, 800.00, 280.00, true, true, false),
  ('kids-clips-bows', 'Soft Satin Bow Clip Duo [SAMPLE]', 'sample-kids-satin-bow-duo', 'AA-KID-001',
   'Gentle snag-free clips crafted for delicate hair.',
   'Placeholder sample product for staging. Replace with verified product photography and specs.',
   380.00, 450.00, 150.00, true, false, true),
  ('gift-sets', 'Mother & Daughter Blush Gift Box [SAMPLE]', 'sample-blush-gift-box', 'AA-GFT-001',
   'Coordinated rose-gold necklace and satin bow set in a gift box.',
   'Placeholder sample product for staging. Replace with verified product photography and specs.',
   1890.00, 2200.00, 900.00, true, true, true)
) AS v(category_slug, name, slug, sku, short_description, description, price, compare_at_price, cost_price, is_featured, is_best_seller, is_new_arrival)
JOIN public.categories c ON c.slug = v.category_slug
JOIN public.brands b ON b.slug = 'aesthetic-accessory'
ON CONFLICT (slug) DO NOTHING;

-- Sample inventory rows for placeholder products (no variant)
INSERT INTO public.inventory (product_id, variant_id, stock_quantity, reserved_quantity, low_stock_threshold)
SELECT p.id, NULL, 25, 0, 5
FROM public.products p
WHERE p.sku IN ('AA-WMN-001', 'AA-WMN-002', 'AA-KID-001', 'AA-GFT-001')
  AND NOT EXISTS (
    SELECT 1 FROM public.inventory i
    WHERE i.product_id = p.id AND i.variant_id IS NULL
  );

-- -----------------------------------------------------------------------------
-- 7. Navigation Menus, Social Links, FAQs & Static Page Stubs
-- -----------------------------------------------------------------------------
INSERT INTO public.navigation_menus (menu_location, label, url, sort_order, is_active)
SELECT v.menu_location::public.menu_location_enum, v.label, v.url, v.sort_order, true
FROM (VALUES
  ('header', 'Home',         '/',             1),
  ('header', 'Women',        '/women',        2),
  ('header', 'Kids',         '/kids',         3),
  ('header', 'New Arrivals', '/new-arrivals', 4),
  ('header', 'Best Sellers', '/best-sellers', 5),
  ('header', 'Offers',       '/offers',       6),
  ('footer_shop', 'Women Collection', '/women',        1),
  ('footer_shop', 'Kids Collection',  '/kids',         2),
  ('footer_shop', 'Best Sellers',     '/best-sellers', 3),
  ('footer_shop', 'Special Offers',   '/offers',       4),
  ('footer_help', 'Track Order',      '/track-order',     1),
  ('footer_help', 'FAQ',              '/faq',             2),
  ('footer_help', 'Shipping Policy',  '/shipping-policy', 3),
  ('footer_help', 'Return Policy',    '/return-policy',   4),
  ('footer_company', 'About Us',       '/about',          1),
  ('footer_company', 'Contact Us',     '/contact',        2),
  ('footer_company', 'Privacy Policy', '/privacy-policy', 3),
  ('footer_company', 'Terms',          '/terms',          4)
) AS v(menu_location, label, url, sort_order)
WHERE NOT EXISTS (
  SELECT 1 FROM public.navigation_menus nm
  WHERE nm.menu_location = v.menu_location::public.menu_location_enum
    AND nm.url = v.url
);

INSERT INTO public.social_links (platform, label, url, icon_name, sort_order, is_active)
VALUES
  ('facebook',  'Facebook',  'https://facebook.com/aestheticaccessory.example',  'facebook',       1, true),
  ('instagram', 'Instagram', 'https://instagram.com/aestheticaccessory.example', 'instagram',      2, true),
  ('whatsapp',  'WhatsApp',  'https://wa.me/8801XXXXXXXXX',                      'message-circle', 3, true)
ON CONFLICT (platform) DO NOTHING;

INSERT INTO public.faqs (category, question, answer, sort_order, is_active)
SELECT v.category, v.question, v.answer, v.sort_order, true
FROM (VALUES
  ('Delivery', 'How long does delivery take inside Dhaka?', 'Inside Dhaka orders typically arrive within 1–2 business days.', 1),
  ('Delivery', 'Do you deliver outside Dhaka?', 'Yes, we deliver across Bangladesh within 3–5 business days via courier.', 2),
  ('Payments', 'Which payment methods do you accept?', 'We support Cash on Delivery, SSLCOMMERZ online payments, and manual bKash/Nagad verification.', 3),
  ('Returns',  'Can I return or exchange an item?', 'Eligible unused items can be requested for return or exchange within 7 days of delivery. See our Return Policy for details.', 4)
) AS v(category, question, answer, sort_order)
WHERE NOT EXISTS (
  SELECT 1 FROM public.faqs f WHERE f.question = v.question
);

INSERT INTO public.pages (title, slug, content, meta_title, is_published, published_at)
VALUES
  ('About Us',                 'about',           'Placeholder content — update from Admin Dashboard.', 'About Us | Aesthetic Accessory', true, now()),
  ('Privacy Policy',           'privacy-policy',  'Placeholder content — update before launch.',        'Privacy Policy | Aesthetic Accessory', true, now()),
  ('Shipping & Delivery',      'shipping-policy', 'Placeholder content — update before launch.',        'Shipping Policy | Aesthetic Accessory', true, now()),
  ('Return & Exchange Policy', 'return-policy',   'Placeholder content — update before launch.',        'Return Policy | Aesthetic Accessory', true, now()),
  ('Terms & Conditions',       'terms',           'Placeholder content — update before launch.',        'Terms & Conditions | Aesthetic Accessory', true, now())
ON CONFLICT (slug) DO NOTHING;
