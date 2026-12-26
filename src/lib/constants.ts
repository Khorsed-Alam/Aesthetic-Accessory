export const BRAND = {
  name: 'Aesthetic Accessory',
  logo: '/images/brand/logo.png',
  logoTransparent: '/images/brand/logo-transparent.png',
  logoEmblem: '/images/brand/logo-emblem.png',
  taglineEn: 'Where Beauty Meets Trust.',
  splashTagline: 'Elegance in Every Detail',
  splashLoading: 'Preparing something beautiful...',
  announcement: 'Welcome to Aesthetic Accessory – Discover Your Beauty!',
  currency: import.meta.env.VITE_CURRENCY || 'BDT',
  currencySymbol: import.meta.env.VITE_CURRENCY_SYMBOL || '৳',
  // Placeholders — replace with real verified business contact info before launch
  contactPlaceholder: {
    email: 'hello@aestheticaccessory.example',
    phone: '+880 1XXX-XXXXXX (placeholder)',
    location: 'Dhaka, Bangladesh (placeholder)',
  },
} as const;

export const ROUTES = {
  home: '/',
  women: '/women',
  kids: '/kids',
  products: '/products',
  newArrivals: '/new-arrivals',
  bestSellers: '/best-sellers',
  offers: '/offers',
  search: '/search',
  product: '/products/:slug',
  legacyProduct: '/product/:slug',
  collection: '/collections/:slug',
  category: '/category/:slug',
  wishlist: '/wishlist',
  cart: '/cart',
  checkout: '/checkout',
  orderConfirmation: '/order-confirmation/:id',
  paymentSuccess: '/payment/success',
  paymentFailed: '/payment/failed',
  paymentCancelled: '/payment/cancelled',
  paymentPending: '/payment/pending',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  verifyEmail: '/verify-email',
  verifyOtp: '/verify-otp',
  authCallback: '/auth/callback',
  account: '/account',
  accountProfile: '/account/profile',
  accountAddresses: '/account/addresses',
  orders: '/account/orders',
  orderDetail: '/account/orders/:id',
  accountSettings: '/account/settings',
  accountSecurity: '/account/security',
  accountChangePassword: '/account/change-password',
  accountSessions: '/account/sessions',
  accountNotifications: '/account/notifications',
  accountDelete: '/account/delete',
  trackOrder: '/track-order',
  about: '/about',
  contact: '/contact',
  faq: '/faq',
  shippingPolicy: '/shipping-policy',
  returnPolicy: '/return-policy',
  privacyPolicy: '/privacy-policy',
  terms: '/terms',
  admin: '/admin',
  adminProducts: '/admin/products',
  adminProductNew: '/admin/products/new',
  adminProductEdit: '/admin/products/:id/edit',
  adminOrders: '/admin/orders',
  adminOrderDetail: '/admin/orders/:id',
  adminPayments: '/admin/payments',
  adminPaymentDetail: '/admin/payments/:id',
  designSystem: '/design-system',
} as const;

export function adminProductEditPath(productId: string): string {
  return `/admin/products/${productId}/edit`;
}

export function adminOrderDetailPath(orderId: string): string {
  return `/admin/orders/${orderId}`;
}

export function adminPaymentDetailPath(paymentId: string): string {
  return `/admin/payments/${paymentId}`;
}

export function orderDetailPath(orderId: string): string {
  return `/account/orders/${orderId}`;
}

export function orderConfirmationPath(orderId: string): string {
  return `/order-confirmation/${orderId}`;
}

export const PRIMARY_NAV_ITEMS = [
  { label: 'Home', to: ROUTES.home },
  { label: 'Women', to: ROUTES.women },
  { label: 'Kids', to: ROUTES.kids },
  { label: 'New Arrivals', to: ROUTES.newArrivals },
  { label: 'Best Sellers', to: ROUTES.bestSellers },
  { label: 'Offers', to: ROUTES.offers },
  { label: 'About Us', to: ROUTES.about },
  { label: 'Contact', to: ROUTES.contact },
] as const;

export function productPath(slug: string): string {
  return `/products/${slug}`;
}

export function categoryPath(slug: string): string {
  return `/category/${slug}`;
}

export function collectionPath(slug: string): string {
  return `/collections/${slug}`;
}
