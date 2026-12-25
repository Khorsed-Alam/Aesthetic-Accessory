import type { Category, ProductColorKey } from '@/types';

/**
 * MOCK / SAMPLE CATEGORIES — derived from Stitch reference exports.
 * Replace with Supabase `categories` service query in Phase 06.
 */
export const MOCK_CATEGORIES: Category[] = [
  {
    id: 'cat-necklaces',
    name: 'Necklaces',
    slug: 'necklaces',
    description:
      'Delicate rose-gold pendants, layered pearl chokers, and everyday neckwear designed for subtle radiance.',
    imageUrl: '/images/stitch/stitch-02.png',
    imageAlt: 'Rose-gold layered pendant necklace on blush surface',
    collection: 'women',
    featuredOnHome: true,
    sortOrder: 1,
  },
  {
    id: 'cat-bracelets',
    name: 'Bracelets',
    slug: 'bracelets',
    description:
      'Fine chain bracelets, twisted bangles, and charming pearl wristlets crafted for solo or stacked styling.',
    imageUrl: '/images/stitch/stitch-03.png',
    imageAlt: 'Rose-gold chain bracelets and pearl bangles',
    collection: 'unisex',
    featuredOnHome: true,
    sortOrder: 2,
  },
  {
    id: 'cat-earrings',
    name: 'Earrings',
    slug: 'earrings',
    description:
      'Luminous freshwater pearl drops, classic rose-gold hoops, and lightweight everyday studs.',
    imageUrl: '/images/stitch/stitch-04.png',
    imageAlt: 'Pearl drop earrings and rose-gold huggie hoops',
    collection: 'women',
    featuredOnHome: true,
    sortOrder: 3,
  },
  {
    id: 'cat-rings',
    name: 'Rings',
    slug: 'rings',
    description:
      'Stackable blush crystal bands, solitaire silhouettes, and dainty midi rings for effortless polish.',
    imageUrl: '/images/stitch/stitch-05.png',
    imageAlt: 'Stackable rose-gold and blush crystal rings',
    collection: 'women',
    featuredOnHome: true,
    sortOrder: 4,
  },
  {
    id: 'cat-hair-accessories',
    name: 'Hair Accessories',
    slug: 'hair-accessories',
    description:
      'Soft satin scrunchies, pearl barrettes, and velvet claw clips designed to hold gently without snagging.',
    imageUrl: '/images/stitch/stitch-06.png',
    imageAlt: 'Blush satin scrunchies and pearl hair clips',
    collection: 'unisex',
    featuredOnHome: true,
    sortOrder: 5,
  },
  {
    id: 'cat-kids-accessories',
    name: 'Kids Accessories',
    slug: 'kids-accessories',
    description:
      'Cute pastel clips, soft bow headbands, beaded bracelets, and keepsake sets created for little smiles.',
    imageUrl: '/images/stitch/stitch-07.png',
    imageAlt: 'Pastel floral hair clips and beaded bracelets for kids',
    collection: 'kids',
    featuredOnHome: true,
    sortOrder: 6,
  },
  {
    id: 'cat-chains',
    name: 'Chains',
    slug: 'chains',
    description:
      'Minimalist collar chains, dainty extenders, and shimmering layered links for versatile daily wear.',
    imageUrl: '/images/stitch/stitch-08.png',
    imageAlt: 'Delicate rose-gold beaded chain jewelry',
    collection: 'women',
    featuredOnHome: true,
    sortOrder: 7,
  },
  {
    id: 'cat-gift-items',
    name: 'Gift Items',
    slug: 'gift-items',
    description:
      'Signature blush keepsake boxes, ribbon pouches, and curated sets ready for birthdays and festive gifting.',
    imageUrl: '/images/stitch/stitch-11.png',
    imageAlt: 'Blush keepsake jewelry gift box tied with ribbon',
    collection: 'unisex',
    featuredOnHome: true,
    sortOrder: 8,
  },
  {
    id: 'cat-anklets',
    name: 'Anklets',
    slug: 'anklets',
    description:
      'Dainty pearl chain anklets and playful charm strands finished with comfortable adjustable clasps.',
    imageUrl: '/images/stitch/stitch-08.png',
    imageAlt: 'Dainty rose-gold beaded chain anklet',
    collection: 'unisex',
    featuredOnHome: false,
    sortOrder: 9,
  },
  {
    id: 'cat-kids-hair-clips',
    name: 'Kids Hair Clips',
    slug: 'kids-hair-clips',
    description: 'Gentle-grip resin butterflies, daisy snap clips, and soft felt bow pairs.',
    imageUrl: '/images/stitch/stitch-07.png',
    imageAlt: 'Pastel kids hair clips assortment',
    collection: 'kids',
    parentSlug: 'kids-accessories',
    featuredOnHome: false,
    sortOrder: 10,
  },
  {
    id: 'cat-kids-headbands',
    name: 'Cute Headbands',
    slug: 'kids-headbands',
    description: 'Padded satin bow headbands and soft elastic hair bands for comfortable wear.',
    imageUrl: '/images/stitch/stitch-06.png',
    imageAlt: 'Soft blush satin headbands for kids',
    collection: 'kids',
    parentSlug: 'kids-accessories',
    featuredOnHome: false,
    sortOrder: 11,
  },
];

export const HOME_CATEGORIES = MOCK_CATEGORIES.filter((cat) => cat.featuredOnHome).slice(0, 8);

export const PRIMARY_CATEGORY_FILTERS = MOCK_CATEGORIES.filter((cat) => !cat.parentSlug).map(
  (cat) => ({
    value: cat.slug,
    label: cat.name,
  })
);

export const COLOR_FILTERS: {
  value: ProductColorKey;
  label: string;
  swatchColor: string;
}[] = [
  { value: 'rose-gold', label: 'Rose Gold', swatchColor: '#C58B85' },
  { value: 'blush-pink', label: 'Blush Pink', swatchColor: '#F8D7E3' },
  { value: 'pearl-white', label: 'Pearl White', swatchColor: '#F5EFEA' },
  { value: 'sterling-silver', label: 'Sterling Silver', swatchColor: '#C9C6CC' },
  { value: 'pastel-mix', label: 'Pastel Mix', swatchColor: '#E5B8C8' },
];

export function getCategoryBySlug(slug: string): Category | undefined {
  return MOCK_CATEGORIES.find((cat) => cat.slug === slug);
}
