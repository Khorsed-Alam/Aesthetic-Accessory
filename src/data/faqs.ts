export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

export interface FaqGroup {
  id: string;
  title: string;
  items: FaqEntry[];
}

/**
 * FAQ content extracted directly from Stitch `frequently_asked_questions/code.html`.
 * Delivery fees and timelines remain placeholder values pending final business confirmation.
 */
export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: 'orders',
    title: 'Orders & Purchasing',
    items: [
      {
        id: 'faq-order-1',
        question: 'How can I place an order?',
        answer:
          "Browse our Women's or Kids' collections, select your favorite accessory, and click Add to Cart. Checkout and real order submission will be enabled in a future phase (Phase 08) with Cash on Delivery, bKash, and Nagad options.",
      },
      {
        id: 'faq-order-2',
        question: 'How can I track my order?',
        answer:
          'Once order tracking goes live in future phases, visit the Order Tracking page from the footer or My Account → My Orders and enter your Order ID and phone number to view live milestones.',
      },
      {
        id: 'faq-order-3',
        question: 'Can I modify or cancel my order after placing it?',
        answer:
          'Yes! As long as your order is still in Pending or Processing status before dispatch, you can cancel it directly from Order Details or message our support team with your Order ID for quick changes.',
      },
      {
        id: 'faq-order-4',
        question: 'Do you offer gift wrapping or personalized notes?',
        answer:
          'Yes, blush-pink gift boxes and complimentary handwritten gift notes are planned as part of our signature gift packaging and Gift Sets collection.',
      },
    ],
  },
  {
    id: 'payments',
    title: 'Payments',
    items: [
      {
        id: 'faq-pay-1',
        question: 'Do you offer Cash on Delivery?',
        answer:
          'Yes! Cash on Delivery (COD) nationwide across Bangladesh is planned so you can pay in cash at your doorstep when your parcel arrives.',
      },
      {
        id: 'faq-pay-2',
        question: 'What mobile banking and online payment methods do you accept?',
        answer:
          'Alongside Cash on Delivery, bKash, Nagad, and SSLCOMMERZ gateway integrations are planned for Phase 09.',
      },
      {
        id: 'faq-pay-3',
        question: 'Are there any hidden charges on mobile payments?',
        answer:
          'No hidden fees—customers will pay the exact order total calculated server-side (subtotal minus any eligible coupon discount plus standard delivery fee).',
      },
    ],
  },
  {
    id: 'shipping',
    title: 'Shipping & Delivery',
    items: [
      {
        id: 'faq-ship-1',
        question: 'How long does delivery take?',
        answer:
          'Placeholder estimate: orders inside Dhaka Metro arrive within 1–2 business days, and deliveries outside Dhaka typically arrive within 3–5 business days.',
      },
      {
        id: 'faq-ship-2',
        question: 'What are the delivery charges?',
        answer:
          'Placeholder rates: standard delivery is ৳60 inside Dhaka Metro, ৳80 in Dhaka suburbs, and ৳120 outside Dhaka. Final rates are subject to business confirmation.',
      },
      {
        id: 'faq-ship-3',
        question: 'Do you deliver nationwide across Bangladesh?',
        answer:
          'Yes, nationwide doorstep delivery across all 64 districts of Bangladesh is supported through courier partners.',
      },
    ],
  },
  {
    id: 'returns',
    title: 'Returns & Exchanges',
    items: [
      {
        id: 'faq-ret-1',
        question: 'Can I exchange a product?',
        answer:
          'Placeholder policy: unused items in original packaging may be exchanged within 7 days of delivery. For hygiene reasons, pierced earrings can only be exchanged if unopened or defective upon arrival.',
      },
      {
        id: 'faq-ret-2',
        question: 'What should I do if I receive a damaged or wrong item?',
        answer:
          'Please share a quick photo with our support team via Contact Us within 48 hours of delivery (placeholder window) so we can arrange a replacement.',
      },
      {
        id: 'faq-ret-3',
        question: 'How long does a refund or replacement take?',
        answer:
          'Once a return is received and inspected, replacements ship within 1–2 business days and approved bKash/Nagad refunds process within 3–5 business days (placeholder timelines).',
      },
    ],
  },
  {
    id: 'products',
    title: 'Products & Materials',
    items: [
      {
        id: 'faq-prod-1',
        question: "Are your kids' accessories safe and comfortable for daily wear?",
        answer:
          'Our Kids Collection is designed around lightweight materials, smooth edges, and gentle hair-clip grips. Always review the listed material, dimensions, and age suitability before ordering.',
      },
      {
        id: 'faq-prod-2',
        question: 'How should I care for pearl and gold-plated jewelry?',
        answer:
          'Keep pieces away from perfume, water, and direct moisture. Wipe gently with a soft dry cloth after wear and store inside the provided pouch or box.',
      },
      {
        id: 'faq-prod-3',
        question: 'Do the product photos match the actual items?',
        answer:
          'Images shown in this Phase 03 storefront preview are design-reference assets from our Stitch catalog. Final studio photography will replace sample assets before launch.',
      },
    ],
  },
  {
    id: 'account',
    title: 'Account & Wishlist',
    items: [
      {
        id: 'faq-acc-1',
        question: 'Do I need an account to browse or save favorites?',
        answer:
          'No! In this Phase 03 storefront, your Shopping Bag and Wishlist persist right in your browser (localStorage). Customer sign-in and cloud sync arrive in Phases 05 & 07.',
      },
      {
        id: 'faq-acc-2',
        question: 'How do I save items to my Wishlist?',
        answer:
          'Tap the heart icon on any product card or product details page to save an item to your Wishlist, and move saved favorites to your bag anytime.',
      },
      {
        id: 'faq-acc-3',
        question: 'How do I contact customer support?',
        answer:
          'Reach out via the Contact Us page. Placeholder support hours listed in design references are Saturday through Thursday, 10:00 AM to 8:00 PM.',
      },
    ],
  },
];
