export interface Collection {
  slug: string;
  title: string;
  eyebrow: string;
  subtitle: string;
  description: string;
  bannerImage: string;
  bannerAlt: string;
  mode: 'women' | 'kids' | 'new-arrivals' | 'best-sellers' | 'offers' | 'category';
  categorySlug?: string;
  highlights?: string[];
  parentTrail?: { label: string; to?: string }[];
}
