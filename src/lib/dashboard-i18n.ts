import type { DashboardLocale } from '@/stores/dashboard-prefs.store';

export type AnalyticsRange = 'daily' | 'weekly' | 'monthly' | 'yearly';

export const DASHBOARD_TIME_ZONE = 'Asia/Dhaka';

const EN_COPY = {
  // Common / Nav
  dashboard: 'Dashboard',
  dashboardOverview: 'Dashboard Overview',
  products: 'Products',
  addProduct: 'Add Product',
  orders: 'Orders',
  payments: 'Payments',
  viewStorefront: 'View Storefront',
  logout: 'Logout',
  adminPortal: 'Admin Portal',
  collapseSidebar: 'Collapse sidebar',
  expandSidebar: 'Expand sidebar',
  lightMode: 'Light mode',
  darkMode: 'Dark mode',
  switchLanguage: 'Switch to Bangla',
  openMenu: 'Open navigation menu',

  // Admin Overview
  welcomeAdmin: 'Store Performance Overview',
  adminSubtitle:
    'Live sales, order pipeline, inventory alerts, and customer activity from Supabase.',
  rangeDaily: 'Daily',
  rangeWeekly: 'Weekly',
  rangeMonthly: 'Monthly',
  rangeYearly: 'Yearly',
  totalRevenue: 'Total Revenue',
  totalOrders: 'Total Orders',
  totalProducts: 'Total Products',
  totalCustomers: 'Total Customers',
  pendingOrders: 'Pending Orders',
  lowStockProducts: 'Low Stock Alerts',
  vsPrevPeriod: 'vs previous period',
  noPriorData: 'No prior period data',
  activeDraftHint: (active: number, draft: number) => `${active} active · ${draft} draft`,
  newCustomersHint: (n: number) => `${n} new in period`,
  awaitingFulfillment: 'Awaiting fulfillment',
  outOfStockHint: (n: number) => `${n} out of stock`,

  // Analytics
  revenueAnalytics: 'Revenue Analytics',
  revenueTrendSubtitle: 'Non-cancelled orders grouped in Asia/Dhaka time.',
  periodRevenue: 'Period Revenue',
  periodOrders: 'Period Orders',
  avgOrderValue: 'Avg Order Value',
  noChartData: 'No orders recorded in this period yet.',
  orderBreakdown: 'Order Status Breakdown',
  paymentBreakdown: 'Payment Methods',

  // Recent Orders
  recentOrders: 'Recent Orders',
  viewAllOrders: 'View All Orders',
  colOrder: 'Order ID',
  colCustomer: 'Customer',
  colDate: 'Date',
  colTotal: 'Total',
  colPayment: 'Payment',
  colStatus: 'Status',
  colAction: 'Action',
  viewDetails: 'View',
  guestOrCustomer: 'Customer',
  noOrdersYet: 'No orders placed yet',
  noOrdersHint: 'New customer orders will appear here automatically once placed.',

  // Product Performance
  productPerformance: 'Product Performance',
  bestSellers: 'Best-Selling Products',
  inventoryAlerts: 'Inventory Alerts',
  noSalesData: 'No product sales recorded yet.',
  unitsSold: (n: number) => `${n} sold`,
  healthyStock: 'All products are comfortably stocked.',
  outOfStock: 'Out of Stock',
  lowStock: 'Low Stock',
  leftInStock: (n: number) => `${n} left`,
  restock: 'Edit',

  // Customer Insights
  customerInsights: 'Customer Insights',
  registeredCustomers: 'Registered Customers',
  newInPeriod: 'New in Period',
  returningCustomers: 'Returning Customers',
  returningNote: '2+ non-cancelled orders',
  recentCustomers: 'Recent Signups',
  noCustomersYet: 'No registered customers yet.',
  ordersCountLabel: (n: number) => `${n} ${n === 1 ? 'order' : 'orders'}`,

  // Quick Actions
  quickActions: 'Quick Actions',
  manageOrders: 'Manage Orders',
  viewProducts: 'View Products',
  paymentManagement: 'Payment Management',
  quickAddDesc: 'Publish a new accessory',
  quickOrdersDesc: 'Review & update statuses',
  quickProductsDesc: 'Edit catalog & stock',
  quickPaymentsDesc: 'Inspect logs & refunds',

  // Errors / Loading
  refresh: 'Refresh',
  loadError: 'Could not load dashboard metrics right now. Please try again.',
  retry: 'Retry',

  // Customer Account Nav & Dashboard
  myAccount: 'My Account',
  myProfile: 'My Profile',
  myOrders: 'My Orders',
  savedAddresses: 'Saved Addresses',
  myWishlist: 'My Wishlist',
  accountSettings: 'Account Settings',
  goodMorning: 'Good morning',
  goodAfternoon: 'Good afternoon',
  goodEvening: 'Good evening',
  customerSubtitle: 'Track orders, manage saved addresses, and revisit your favorite accessories.',
  continueShopping: 'Continue Shopping',
  activeOrders: 'Active Orders',
  wishlistItems: 'Wishlist Items',
  totalSpent: 'Total Spent',
  noCustomerOrdersTitle: "You haven't placed any orders yet",
  noCustomerOrdersHint:
    'Explore our latest women’s and kids’ accessories to place your first order.',
  exploreAccessories: 'Explore Accessories',
  profileSummary: 'Profile Summary',
  editProfile: 'Edit Profile',
  fullName: 'Full Name',
  emailAddress: 'Email Address',
  phoneNumber: 'Phone Number',
  verified: 'Verified',
  notSet: 'Not set',
  notAdded: 'Not added',
  defaultAddress: 'Default Address',
  manageAddresses: 'Manage Addresses',
  noAddressYet: 'No delivery address saved yet. Add one now to save time during checkout.',
  addAddress: 'Add Address',
  itemsLabel: (n: number) => `${n} ${n === 1 ? 'item' : 'items'}`,
  trackOrder: 'Track Order',
} as const;

const BN_COPY: {
  [K in keyof typeof EN_COPY]: (typeof EN_COPY)[K] extends (...args: infer A) => string
    ? (...args: A) => string
    : string;
} = {
  dashboard: 'ড্যাশবোর্ড',
  dashboardOverview: 'ড্যাশবোর্ড ওভারভিউ',
  products: 'পণ্যসমূহ',
  addProduct: 'পণ্য যোগ করুন',
  orders: 'অর্ডারসমূহ',
  payments: 'পেমেন্টসমূহ',
  viewStorefront: 'স্টোর দেখুন',
  logout: 'লগআউট',
  adminPortal: 'অ্যাডমিন পোর্টাল',
  collapseSidebar: 'সাইডবার ছোট করুন',
  expandSidebar: 'সাইডবার বড় করুন',
  lightMode: 'লাইট মোড',
  darkMode: 'ডার্ক মোড',
  switchLanguage: 'Switch to English',
  openMenu: 'মেনু খুলুন',

  welcomeAdmin: 'স্টোর পারফরম্যান্স ওভারভিউ',
  adminSubtitle: 'Supabase থেকে লাইভ বিক্রয়, অর্ডার, স্টক অ্যালার্ট ও কাস্টমার তথ্য।',
  rangeDaily: 'দৈনিক',
  rangeWeekly: 'সাপ্তাহিক',
  rangeMonthly: 'মাসিক',
  rangeYearly: 'বার্ষিক',
  totalRevenue: 'মোট আয়',
  totalOrders: 'মোট অর্ডার',
  totalProducts: 'মোট পণ্য',
  totalCustomers: 'মোট কাস্টমার',
  pendingOrders: 'অপেক্ষমাণ অর্ডার',
  lowStockProducts: 'লো-স্টক অ্যালার্ট',
  vsPrevPeriod: 'আগের সময়ের তুলনায়',
  noPriorData: 'আগের সময়ের তথ্য নেই',
  activeDraftHint: (active: number, draft: number) =>
    `${formatNum(active, 'bn')}টি সক্রিয় · ${formatNum(draft, 'bn')}টি খসড়া`,
  newCustomersHint: (n: number) => `এই সময়ে ${formatNum(n, 'bn')} জন নতুন`,
  awaitingFulfillment: 'প্রসেসিংয়ের অপেক্ষায়',
  outOfStockHint: (n: number) => `${formatNum(n, 'bn')}টি স্টক শেষ`,

  revenueAnalytics: 'আয়ের বিশ্লেষণ',
  revenueTrendSubtitle: 'বাতিল না হওয়া অর্ডারসমূহ (Asia/Dhaka সময়)।',
  periodRevenue: 'এই সময়ের আয়',
  periodOrders: 'এই সময়ের অর্ডার',
  avgOrderValue: 'গড় অর্ডার মূল্য',
  noChartData: 'এই সময়ের মধ্যে কোনো অর্ডার পাওয়া যায়নি।',
  orderBreakdown: 'অর্ডার স্ট্যাটাস বিভাজন',
  paymentBreakdown: 'পেমেন্ট মাধ্যম',

  recentOrders: 'সাম্প্রতিক অর্ডারসমূহ',
  viewAllOrders: 'সব অর্ডার দেখুন',
  colOrder: 'অর্ডার আইডি',
  colCustomer: 'কাস্টমার',
  colDate: 'তারিখ',
  colTotal: 'মোট',
  colPayment: 'পেমেন্ট',
  colStatus: 'স্ট্যাটাস',
  colAction: 'অ্যাকশন',
  viewDetails: 'দেখুন',
  guestOrCustomer: 'কাস্টমার',
  noOrdersYet: 'এখনও কোনো অর্ডার নেই',
  noOrdersHint: 'কাস্টমার অর্ডার করলে তা স্বয়ংক্রিয়ভাবে এখানে দেখা যাবে।',

  productPerformance: 'পণ্যের পারফরম্যান্স',
  bestSellers: 'সেরা বিক্রীত পণ্য',
  inventoryAlerts: 'স্টক অ্যালার্ট',
  noSalesData: 'এখনও কোনো পণ্য বিক্রয়ের তথ্য নেই।',
  unitsSold: (n: number) => `${formatNum(n, 'bn')}টি বিক্রি`,
  healthyStock: 'সব পণ্যে পর্যাপ্ত স্টক রয়েছে।',
  outOfStock: 'স্টক শেষ',
  lowStock: 'কম স্টক',
  leftInStock: (n: number) => `${formatNum(n, 'bn')}টি বাকি`,
  restock: 'সম্পাদনা',

  customerInsights: 'কাস্টমার বিশ্লেষণ',
  registeredCustomers: 'নিবন্ধিত কাস্টমার',
  newInPeriod: 'নতুন কাস্টমার',
  returningCustomers: 'পুনরায় অর্ডারকারী',
  returningNote: '২+ বাতিল না হওয়া অর্ডার',
  recentCustomers: 'সাম্প্রতিক নিবন্ধন',
  noCustomersYet: 'এখনও কোনো নিবন্ধিত কাস্টমার নেই।',
  ordersCountLabel: (n: number) => `${formatNum(n, 'bn')}টি অর্ডার`,

  quickActions: 'দ্রুত অ্যাকশন',
  manageOrders: 'অর্ডার পরিচালনা',
  viewProducts: 'পণ্য তালিকা',
  paymentManagement: 'পেমেন্ট পরিচালনা',
  quickAddDesc: 'নতুন অ্যাক্সেসরি যোগ করুন',
  quickOrdersDesc: 'অর্ডার স্ট্যাটাস আপডেট করুন',
  quickProductsDesc: 'পণ্য ও স্টক সম্পাদনা করুন',
  quickPaymentsDesc: 'লগ ও রিফান্ড দেখুন',

  refresh: 'রিফ্রেশ',
  loadError: 'ড্যাশবোর্ডের তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।',
  retry: 'আবার চেষ্টা করুন',

  myAccount: 'আমার অ্যাকাউন্ট',
  myProfile: 'আমার প্রোফাইল',
  myOrders: 'আমার অর্ডার',
  savedAddresses: 'সংরক্ষিত ঠিকানা',
  myWishlist: 'পছন্দের তালিকা',
  accountSettings: 'অ্যাকাউন্ট সেটিংস',
  goodMorning: 'সুপ্রভাত',
  goodAfternoon: 'শুভ অপরাহ্ণ',
  goodEvening: 'শুভ সন্ধ্যা',
  customerSubtitle: 'অর্ডার ট্র্যাক করুন, ঠিকানা পরিচালনা করুন এবং পছন্দের পণ্য দেখুন।',
  continueShopping: 'শপিং চালিয়ে যান',
  activeOrders: 'চলমান অর্ডার',
  wishlistItems: 'উইশলিস্ট পণ্য',
  totalSpent: 'মোট খরচ',
  noCustomerOrdersTitle: 'আপনি এখনও কোনো অর্ডার করেননি',
  noCustomerOrdersHint: 'আমাদের নতুন নারী ও শিশুদের কালেকশন ঘুরে প্রথম অর্ডার করুন।',
  exploreAccessories: 'পণ্য দেখুন',
  profileSummary: 'প্রোফাইল সারাংশ',
  editProfile: 'প্রোফাইল সম্পাদনা',
  fullName: 'পূর্ণ নাম',
  emailAddress: 'ইমেইল ঠিকানা',
  phoneNumber: 'ফোন নম্বর',
  verified: 'যাচাইকৃত',
  notSet: 'দেওয়া হয়নি',
  notAdded: 'যোগ করা হয়নি',
  defaultAddress: 'ডিফল্ট ঠিকানা',
  manageAddresses: 'ঠিকানা পরিচালনা',
  noAddressYet: 'এখনও কোনো ডেলিভারি ঠিকানা সংরক্ষণ করা হয়নি।',
  addAddress: 'ঠিকানা যোগ করুন',
  itemsLabel: (n: number) => `${formatNum(n, 'bn')}টি পণ্য`,
  trackOrder: 'ট্র্যাক করুন',
};

export type DashboardCopy = typeof BN_COPY;

export function getDashboardCopy(locale: DashboardLocale): DashboardCopy {
  return locale === 'bn' ? BN_COPY : EN_COPY;
}

export function formatNum(value: number, locale: DashboardLocale): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat(locale === 'bn' ? 'bn-BD' : 'en-BD').format(safe);
}

export function formatDashboardCurrency(
  amount: number,
  locale: DashboardLocale,
  compact = false
): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (compact && Math.abs(safe) >= 1000) {
    const formatted = new Intl.NumberFormat(locale === 'bn' ? 'bn-BD' : 'en-BD', {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(safe);
    return `৳${formatted}`;
  }
  const formatted = new Intl.NumberFormat(locale === 'bn' ? 'bn-BD' : 'en-BD', {
    maximumFractionDigits: 0,
  }).format(Math.round(safe));
  return `৳${formatted}`;
}

export function formatDashboardDate(
  iso: string,
  locale: DashboardLocale,
  includeTime = false
): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-BD', {
    timeZone: DASHBOARD_TIME_ZONE,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(d);
}

export function getDhakaGreetingKey(): 'goodMorning' | 'goodAfternoon' | 'goodEvening' {
  const hourStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: DASHBOARD_TIME_ZONE,
    hour: '2-digit',
    hour12: false,
  }).format(new Date());
  const hour = Number.parseInt(hourStr, 10);
  if (hour < 12) return 'goodMorning';
  if (hour < 17) return 'goodAfternoon';
  return 'goodEvening';
}
