import type { Collection } from '@/types';
import { getCategoryBySlug } from '@/data/categories';
import { ROUTES } from '@/lib/constants';

/**
 * MOCK / SAMPLE COLLECTIONS — aligned with Stitch collection & category exports.
 */
export const MOCK_COLLECTIONS: Record<string, Collection> = {
  women: {
    slug: 'women',
    title: "Women's Collection",
    eyebrow: "Women's Collection",
    subtitle: 'Elegance in Every Detail.',
    description:
      'Delicate rose-gold chains, luminous pearl drops, and sculptural rings designed for effortless everyday grace and celebratory evenings.',
    bannerImage: '/images/stitch/stitch-09.png',
    bannerAlt:
      "Woman wearing dainty rose-gold necklace and minimalist rings from Women's Collection",
    mode: 'women',
    highlights: [
      'Skin-friendly & nickel-free finishes',
      'Gift-ready blush pouch packaging',
      'Everyday & festive silhouettes',
    ],
    parentTrail: [{ label: 'Home', to: ROUTES.home }, { label: "Women's Collection" }],
  },
  kids: {
    slug: 'kids',
    title: 'Little Accessories, Big Smiles!',
    eyebrow: 'Kids Collection',
    subtitle: 'Cute, colorful and beautiful accessories for your little ones.',
    description:
      'Gentle pastel clips, soft satin headbands, and playful charm bracelets crafted for comfort, durability, and everyday joy.',
    bannerImage: '/images/stitch/stitch-10.png',
    bannerAlt: 'Young girl smiling while wearing pastel floral hair clips and beaded bracelet',
    mode: 'kids',
    highlights: [
      'Gentle-grip clasps & soft edges',
      'Lightweight fabrics & smooth beads',
      'Material, size & age notes on listings',
    ],
    parentTrail: [{ label: 'Home', to: ROUTES.home }, { label: 'Kids Collection' }],
  },
  'new-arrivals': {
    slug: 'new-arrivals',
    title: 'Fresh Finds, Just for You!',
    eyebrow: 'New Collection Drop · 2026',
    subtitle: 'New Arrivals',
    description:
      'Discover the latest additions to our curated collections—from delicate pearl accents for women to playful hair clips and gift sets for kids.',
    bannerImage: '/images/stitch/stitch-01.png',
    bannerAlt: 'Curated rose-gold necklaces, pearl earrings, and blush silk ribbon',
    mode: 'new-arrivals',
    parentTrail: [{ label: 'Home', to: ROUTES.home }, { label: 'New Arrivals' }],
  },
  'best-sellers': {
    slug: 'best-sellers',
    title: 'Loved by Everyone',
    eyebrow: 'Most Popular · Aesthetic Accessory',
    subtitle: 'Best Sellers',
    description:
      "Signature favorites from our mock catalog—timeless pearl necklaces, everyday hoops, and playful kids' hair clips featured across our Stitch design references.",
    bannerImage: '/images/stitch/stitch-12.png',
    bannerAlt: 'Curated rose-gold jewelry, pearl hairpins, and blush gift pouches',
    mode: 'best-sellers',
    parentTrail: [{ label: 'Home', to: ROUTES.home }, { label: 'Best Sellers' }],
  },
  offers: {
    slug: 'offers',
    title: 'Beautiful Deals, Just for You!',
    eyebrow: 'Special Offers · Sample Promotional Preview',
    subtitle: 'Seasonal Markdowns & Sample Coupons',
    description:
      "Explore sample markdowns and placeholder bundle previews across Women's and Kids' collections. Prices and coupon codes shown below are demo placeholders only.",
    bannerImage: '/images/stitch/stitch-11.png',
    bannerAlt: 'Blush keepsake jewelry gift box tied with pink ribbon',
    mode: 'offers',
    parentTrail: [{ label: 'Home', to: ROUTES.home }, { label: 'Offers' }],
  },
};

export interface SampleCoupon {
  code: string;
  title: string;
  description: string;
  note: string;
}

/**
 * Sample placeholder coupon codes from Stitch `special_offers_discounts/code.html`.
 * Real server-side coupon validation runs in Supabase Edge Functions (Phase 08/09).
 */
export const SAMPLE_COUPONS: SampleCoupon[] = [
  {
    code: 'PINKJOY10',
    title: 'PINKJOY10',
    description: "Sample promo preview for Women's & Kids' accessory orders.",
    note: 'Sample Placeholder Code',
  },
  {
    code: 'FREESHIP',
    title: 'FREESHIP',
    description: 'Sample free standard delivery preview on qualifying orders.',
    note: 'Sample Placeholder Code',
  },
];

export function resolveCollection(slug: string): Collection | undefined {
  if (MOCK_COLLECTIONS[slug]) {
    return MOCK_COLLECTIONS[slug];
  }
  const cat = getCategoryBySlug(slug);
  if (!cat) return undefined;

  const trail =
    cat.collection === 'kids'
      ? [
          { label: 'Home', to: ROUTES.home },
          { label: 'Kids Collection', to: ROUTES.kids },
          { label: cat.name },
        ]
      : [
          { label: 'Home', to: ROUTES.home },
          { label: 'Collections', to: ROUTES.products },
          { label: cat.name },
        ];

  return {
    slug: cat.slug,
    title: cat.name,
    eyebrow: cat.collection === 'kids' ? 'Kids Category' : 'Curated Category',
    subtitle: cat.collection === 'kids' ? 'Gentle & Playful' : 'Everyday & Occasion',
    description: cat.description,
    bannerImage: cat.imageUrl,
    bannerAlt: cat.imageAlt,
    mode: 'category',
    categorySlug: cat.slug,
    parentTrail: trail,
  };
}
