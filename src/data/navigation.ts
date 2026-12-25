import { ROUTES } from '@/lib/constants';

export const POPULAR_SEARCH_TERMS = [
  'Pearl',
  'Bracelet',
  'Necklace',
  'Hair Clips',
  'Kids',
  'Ring',
  'Gift Box',
] as const;

export const STOREFRONT_DESTINATION_LINKS = [
  { label: "Women's Collection", to: ROUTES.women },
  { label: 'Kids Collection', to: ROUTES.kids },
  { label: 'New Arrivals', to: ROUTES.newArrivals },
  { label: 'Best Sellers', to: ROUTES.bestSellers },
  { label: 'Special Offers', to: ROUTES.offers },
  { label: 'All Accessories', to: ROUTES.products },
] as const;
