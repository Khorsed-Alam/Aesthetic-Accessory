import { ROUTES } from '@/lib/constants';

export interface PolicySection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface PolicyDocument {
  slug: string;
  title: string;
  eyebrow: string;
  subtitle: string;
  notice: string;
  relatedLink: { label: string; to: string };
  highlights?: { title: string; value: string; note: string }[];
  table?: {
    headers: string[];
    rows: string[][];
  };
  sections: PolicySection[];
}

/**
 * Policy content adapted faithfully from Stitch policy screen exports.
 * All rates, timelines, and legal clauses are placeholder text pending final approval.
 */
export const POLICY_DOCUMENTS: Record<string, PolicyDocument> = {
  'shipping-policy': {
    slug: 'shipping-policy',
    title: 'Shipping & Delivery Policy',
    eyebrow: 'Store Policy · Aesthetic Accessory',
    subtitle:
      'Every Aesthetic Accessory parcel is carefully packed in protective blush-pink wrapping and delivered across Bangladesh.',
    notice: 'Editable placeholder rates & delivery timelines shown below.',
    relatedLink: { label: 'Read Return & Exchange Policy', to: ROUTES.returnPolicy },
    highlights: [
      { title: 'Inside Dhaka', value: '1–2 Business Days', note: '৳60 (Placeholder)' },
      { title: 'Outside Dhaka', value: '3–5 Business Days', note: '৳120 (Placeholder)' },
      { title: 'Order Processing', value: 'Within 24 Hours', note: 'Sat – Thu Working Days' },
    ],
    table: {
      headers: ['Delivery Zone', 'Estimated Time (Placeholder)', 'Delivery Charge (Placeholder)'],
      rows: [
        ['Inside Dhaka Metro', '1 – 2 business days', '৳60'],
        ['Dhaka Suburbs (Savar, Gazipur, Narayanganj)', '2 – 3 business days', '৳80'],
        ['Outside Dhaka (All Districts)', '3 – 5 business days', '৳120'],
      ],
    },
    sections: [
      {
        id: 'delivery-coverage',
        heading: '1. Delivery Coverage',
        paragraphs: [
          'We deliver across all 64 districts of Bangladesh through trusted local and nationwide courier partners, bringing women’s and kids’ accessories straight to your home or office.',
        ],
        bullets: [
          'Dhaka Metro & Suburbs: Dhaka North, Dhaka South, Savar, Gazipur, Narayanganj, and Keraniganj.',
          'Nationwide Districts: Chattogram, Sylhet, Rajshahi, Khulna, Barishal, Rangpur, Mymensingh, and upazila hubs.',
        ],
      },
      {
        id: 'processing-time',
        heading: '2. Order Processing Time',
        paragraphs: [
          'Orders placed before 3:00 PM (Sat – Thu) are inspected, wrapped, and handed over to our courier within 24 hours (placeholder schedule).',
        ],
        bullets: [
          'Orders placed on Fridays or public holidays begin processing the next working day.',
          'Every accessory goes through a quality check before dispatch to protect clasps, stones, and hair clips.',
        ],
      },
      {
        id: 'confirmation',
        heading: '3. Delivery Confirmation & Tracking',
        paragraphs: [
          'After checkout (coming in Phase 08), you receive a unique Order ID along with dispatch updates and courier tracking details.',
          'For Cash on Delivery orders, the courier rider calls or messages your registered phone number before arrival.',
        ],
      },
      {
        id: 'delays',
        heading: '4. Delayed Delivery Information',
        paragraphs: [
          'Occasional delays may happen during peak festive seasons (such as Eid or Pohela Boishakh), heavy weather, or courier disruptions. Contact support with your Order ID and our team will coordinate directly with the courier.',
        ],
      },
    ],
  },
  'return-policy': {
    slug: 'return-policy',
    title: 'Return & Exchange Policy',
    eyebrow: 'Store Policy · Aesthetic Accessory',
    subtitle:
      "If an item arrives damaged, incorrect, or doesn't suit as expected, review our straightforward placeholder return and exchange guide.",
    notice: 'Editable placeholder policy windows & terms shown below.',
    relatedLink: { label: 'Read Shipping & Delivery Policy', to: ROUTES.shippingPolicy },
    highlights: [
      { title: 'Return Window', value: 'Within 7 Days', note: 'Placeholder rule' },
      { title: 'Inspection', value: '1–2 Business Days', note: 'After parcel arrives' },
      { title: 'Refund Timeline', value: '3–5 Business Days', note: 'bKash / Nagad / Credit' },
    ],
    sections: [
      {
        id: 'eligibility',
        heading: '1. Return Eligibility',
        paragraphs: [
          'Requests may be submitted within 7 days of receiving your parcel (placeholder window). A valid Order ID or invoice is required for all return requests.',
        ],
        bullets: [
          'For hygiene safety, pierced earrings and clearance items are final sale unless damaged on arrival.',
          'Unworn items must retain original Aesthetic Accessory packaging, tags, and matching set pieces.',
        ],
      },
      {
        id: 'exchange-conditions',
        heading: '2. Exchange Conditions',
        paragraphs: [
          'Eligible items can be exchanged for a different size, color, or piece of equal or higher value depending on stock availability.',
          'Preference-based exchanges may incur standard courier charges, while defective or incorrect-item replacements are covered at no extra charge (placeholder policy).',
        ],
      },
      {
        id: 'damaged-items',
        heading: '3. Damaged or Incorrect Products',
        paragraphs: [
          'Please report any broken clasp, missing stone, transit damage, or wrong item within 48 hours of delivery (placeholder window) along with your Order ID and a clear photo or short unboxing clip.',
        ],
      },
      {
        id: 'refund-process',
        heading: '4. Refund Process',
        paragraphs: [
          'Once inspected and approved (1–2 business days), refunds are transferred via bKash, Nagad, bank transfer, or store credit within 3–5 business days (placeholder timelines).',
        ],
      },
    ],
  },
  'privacy-policy': {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    eyebrow: 'Legal & Trust · Aesthetic Accessory',
    subtitle:
      'Your privacy and trust are important to Aesthetic Accessory. This outline explains how customer details are collected, used, and protected.',
    notice: 'Placeholder legal text · Subject to final business review and approval.',
    relatedLink: { label: 'Read Terms & Conditions', to: ROUTES.terms },
    sections: [
      {
        id: 'information-collected',
        heading: '1. Information Collected',
        paragraphs: [
          '[Placeholder] When you browse Aesthetic Accessory, create an account, or place an order, we may collect personal details you voluntarily provide—including your full name, email address, phone number, delivery address, and saved wishlist items.',
        ],
      },
      {
        id: 'usage',
        heading: '2. Customer Information Usage',
        paragraphs: [
          '[Placeholder] Information is used solely to process and deliver orders, send order status updates, answer customer support inquiries, manage account preferences, and improve the storefront experience.',
        ],
      },
      {
        id: 'order-payment',
        heading: '3. Order & Payment Information',
        paragraphs: [
          '[Placeholder] Order records—including purchased items, delivery fees, and selected payment method—are stored securely to fulfill orders and handle returns. Sensitive payment credentials are never stored directly on our servers.',
        ],
      },
      {
        id: 'protection',
        heading: '4. Data Protection',
        paragraphs: [
          '[Placeholder] Reasonable administrative, technical, and access-control safeguards protect personal data against unauthorized access, alteration, or disclosure.',
        ],
      },
      {
        id: 'cookies',
        heading: '5. Cookies & Local Storage',
        paragraphs: [
          '[Placeholder] Essential browser storage keeps your Shopping Bag, Wishlist, and future sign-in session active while browsing. You may clear or disable storage in browser settings anytime.',
        ],
      },
      {
        id: 'third-party',
        heading: '6. Third-Party Services',
        paragraphs: [
          '[Placeholder] Only necessary delivery details (name, phone number, shipping address) are shared with trusted courier partners and payment providers to complete orders. Personal data is never sold or rented.',
        ],
      },
      {
        id: 'rights',
        heading: '7. Customer Rights',
        paragraphs: [
          '[Placeholder] You may review, update, or request deletion of your personal account information via your account dashboard or by contacting support.',
        ],
      },
      {
        id: 'contact',
        heading: '8. Contact Information',
        paragraphs: [
          '[Placeholder] For privacy questions, please reach out through our Contact Us page or placeholder email hello@aestheticaccessory.example.',
        ],
      },
    ],
  },
  terms: {
    slug: 'terms',
    title: 'Terms & Conditions',
    eyebrow: 'Legal & Trust · Aesthetic Accessory',
    subtitle:
      'By browsing or placing an order on Aesthetic Accessory, you agree to the general terms and shopping guidelines below.',
    notice: 'Placeholder legal text · Subject to final business review and approval.',
    relatedLink: { label: 'Read Privacy Policy', to: ROUTES.privacyPolicy },
    sections: [
      {
        id: 'usage',
        heading: '1. Website Usage',
        paragraphs: [
          '[Placeholder] This website is operated by Aesthetic Accessory for personal, non-commercial shopping. You agree to provide accurate contact and delivery details when placing orders.',
        ],
      },
      {
        id: 'product-info',
        heading: '2. Product Information',
        paragraphs: [
          '[Placeholder] We strive to present product colors, dimensions, and materials accurately. Minor variations in tone or finish may occur due to lighting and screen displays. All items are subject to availability.',
        ],
      },
      {
        id: 'pricing',
        heading: '3. Pricing',
        paragraphs: [
          '[Placeholder] Prices are displayed in Bangladeshi Taka (৳) and may be updated without prior notice. Promotional coupons apply only during stated validity windows.',
        ],
      },
      {
        id: 'orders',
        heading: '4. Orders',
        paragraphs: [
          '[Placeholder] Placing an order constitutes an offer to purchase selected accessories. Aesthetic Accessory reserves the right to verify order details, limit quantities, or cancel orders due to stock or pricing errors.',
        ],
      },
      {
        id: 'payment',
        heading: '5. Payment',
        paragraphs: [
          '[Placeholder] Cash on Delivery (COD), bKash, Nagad, and gateway methods are planned for launch. Digital payment orders process after verified confirmation.',
        ],
      },
      {
        id: 'delivery',
        heading: '6. Delivery',
        paragraphs: [
          '[Placeholder] Estimated delivery timelines and fees vary by delivery zone as outlined in the Shipping & Delivery Policy and may shift during holidays or courier disruptions.',
        ],
      },
      {
        id: 'returns',
        heading: '7. Returns',
        paragraphs: [
          '[Placeholder] Return and exchange requests are governed by the Return & Exchange Policy, including eligibility windows and hygiene exceptions.',
        ],
      },
      {
        id: 'ip',
        heading: '8. Intellectual Property',
        paragraphs: [
          '[Placeholder] Brand names, slogans ("Where Beauty Meets Trust." / "ছোটদের হাসি, বড়দের আস্থা।"), photography, and design assets belong to Aesthetic Accessory and may not be reproduced without permission.',
        ],
      },
      {
        id: 'updates',
        heading: '9. Terms Updates',
        paragraphs: [
          '[Placeholder] Aesthetic Accessory may update these Terms & Conditions periodically. Continued use of the website indicates acceptance of revised terms.',
        ],
      },
    ],
  },
};
