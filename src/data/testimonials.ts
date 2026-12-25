export interface Testimonial {
  id: string;
  name: string;
  city: string;
  quote: string;
  rating: number;
  label: string;
}

/**
 * DESIGN PLACEHOLDER TESTIMONIALS — taken directly from Stitch `homepage/code.html`.
 * Replace with verified approved Supabase `reviews` in Phase 06/10.
 */
export const SAMPLE_TESTIMONIALS: Testimonial[] = [
  {
    id: 'test-1',
    name: 'Nadia Rahman',
    city: 'Dhaka',
    quote:
      'Ordered matching pearl hair clips for my daughter and a rose-gold pendant chain for myself. Both arrived neatly packaged and looked even lovelier in person.',
    rating: 5,
    label: 'Sample Review',
  },
  {
    id: 'test-2',
    name: 'Tasnim Chowdhury',
    city: 'Chattogram',
    quote:
      "The kids' bow headbands are so soft—my little one wears them all day without any discomfort. Truly trustworthy quality.",
    rating: 5,
    label: 'Sample Review',
  },
  {
    id: 'test-3',
    name: 'Farhana Islam',
    city: 'Sylhet',
    quote:
      "Bought a blush keepsake gift box for my sister's birthday. Cash on delivery was smooth and the rose-gold finish feels genuinely premium.",
    rating: 5,
    label: 'Sample Review',
  },
];

export const INSTAGRAM_GALLERY = [
  {
    id: 'ig-1',
    imageUrl: '/images/stitch/stitch-01.png',
    alt: 'Curated rose-gold necklaces, pearl earrings, and blush silk ribbon',
    to: '/products',
  },
  {
    id: 'ig-2',
    imageUrl: '/images/stitch/stitch-02.png',
    alt: 'Layered rose-gold pendant necklace styled delicately',
    to: '/category/necklaces',
  },
  {
    id: 'ig-3',
    imageUrl: '/images/stitch/stitch-06.png',
    alt: 'Blush pink satin scrunchies and pearl barrettes',
    to: '/category/hair-accessories',
  },
  {
    id: 'ig-4',
    imageUrl: '/images/stitch/stitch-07.png',
    alt: 'Pastel floral hair clips and beaded kids bracelets',
    to: '/kids',
  },
  {
    id: 'ig-5',
    imageUrl: '/images/stitch/stitch-04.png',
    alt: 'Freshwater pearl drop earrings and rose-gold hoops',
    to: '/category/earrings',
  },
  {
    id: 'ig-6',
    imageUrl: '/images/stitch/stitch-11.png',
    alt: 'Blush keepsake jewelry gift box tied with ribbon',
    to: '/category/gift-items',
  },
] as const;
