import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ToolLoopAgent, createAgentUIStreamResponse, isStepCount, tool, type UIMessage } from 'ai';
import { z } from 'zod';

const DEFAULT_MODEL = 'google/gemini-2.5-flash';
const MAX_MESSAGES = 30;
const MAX_PRODUCT_RESULTS = 6;

interface StoreFaqItem {
  topic: string;
  question: string;
  answer: string;
  keywords: string[];
}

const STORE_FAQS: StoreFaqItem[] = [
  {
    topic: 'orders',
    question: 'How do I place an order?',
    answer:
      'Add your favorite women or kids accessories to the cart, open /cart, click Proceed to Checkout (/checkout), enter your Bangladesh delivery address, pick a payment method (COD, SSLCOMMERZ, bKash, Nagad, or aamarPay), and place your order.',
    keywords: ['order', 'buy', 'purchase', 'checkout', 'cart', 'place'],
  },
  {
    topic: 'tracking',
    question: 'How can I track my order?',
    answer:
      'Sign in and visit My Account -> My Orders (/account/orders) to view live order statuses (Pending, Confirmed, Processing, Packed, Shipped, Delivered) and payment details.',
    keywords: ['track', 'status', 'where', 'parcel', 'order'],
  },
  {
    topic: 'cancel',
    question: 'Can I modify or cancel my order?',
    answer:
      'Orders that are still Pending or Processing before dispatch can be cancelled from Order Details or by reaching out via the Contact page (/contact) with your Order ID.',
    keywords: ['cancel', 'change', 'modify', 'edit'],
  },
  {
    topic: 'returns',
    question: 'What is the return and exchange policy?',
    answer:
      'Please review the Return & Exchange Policy (/return-policy) for eligibility windows and hygiene exceptions (for example, pierced earrings and hair accessories must remain sealed/unused for hygiene reasons).',
    keywords: ['return', 'exchange', 'refund', 'damaged', 'wrong', 'policy', 'earring'],
  },
  {
    topic: 'gifts',
    question: 'Do you offer gift boxes or gift sets?',
    answer:
      'Yes, we carry curated gift sets suitable for women and kids. Check product listings or ask me to search for gift sets.',
    keywords: ['gift', 'box', 'present', 'wrap', 'daughter', 'mother', 'birthday'],
  },
  {
    topic: 'delivery',
    question: 'Where do you deliver in Bangladesh?',
    answer:
      'We deliver nationwide across all 64 districts of Bangladesh. Ask for shipping rates to get the live delivery fees from our store database.',
    keywords: ['deliver', 'shipping', 'dhaka', 'district', 'courier', 'outside', 'bangladesh'],
  },
  {
    topic: 'payments',
    question: 'Which payment methods are supported?',
    answer:
      'We support Cash on Delivery (COD) nationwide plus online gateway options configured in our store (SSLCOMMERZ, bKash, Nagad, aamarPay). Never share your password, OTP, or card PIN in chat.',
    keywords: ['payment', 'pay', 'cod', 'cash', 'bkash', 'nagad', 'sslcommerz', 'aamarpay', 'card'],
  },
  {
    topic: 'contact',
    question: 'How can I contact support?',
    answer:
      'Visit our Contact page (/contact) or FAQ page (/faq) for support information and store policies.',
    keywords: ['contact', 'support', 'help', 'phone', 'email', 'whatsapp'],
  },
];

function getPublicSupabaseClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const anonKey =
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY;

  if (!url || !anonKey) return null;

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function sanitizePostgrestFilter(input: string): string {
  return input
    .trim()
    .replace(/[%_(),."']/g, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 60);
}

function createShoppingAgent() {
  const model = process.env.AI_GATEWAY_MODEL?.trim() || DEFAULT_MODEL;

  return new ToolLoopAgent({
    model,
    stopWhen: isStepCount(5),
    instructions: [
      'You are the friendly Shopping Assistant for Aesthetic Accessory, an online accessories boutique in Bangladesh for women and kids.',
      'Respond naturally in the same language the customer uses (English or Bangla).',
      'Always format prices in Bangladeshi Taka using the ৳ symbol (BDT).',
      'Always call your tools before stating product names, prices, stock levels, shipping fees, or payment methods.',
      'Never invent products, discounts, coupons, delivery times, or order statuses that were not returned by a tool.',
      'When you recommend products returned by searchProducts, keep the text concise and mention why they fit — the UI automatically displays clickable product cards with links.',
      'Never ask for passwords, OTPs, bKash/Nagad PINs, or full card numbers.',
      'If a customer asks about their private order details, direct them to sign in and visit /account/orders because you only have access to public catalog and store information.',
    ].join(' '),
    tools: {
      searchProducts: tool({
        description:
          'Search live public Aesthetic Accessory products by keyword, price cap, best sellers, or new arrivals.',
        inputSchema: z.object({
          query: z
            .string()
            .optional()
            .describe('Keyword such as pearl, necklace, bow, clip, gift, kids, or SKU.'),
          maxPrice: z.number().positive().optional().describe('Optional maximum price in BDT (৳).'),
          onlyBestSellers: z.boolean().optional(),
          onlyNewArrivals: z.boolean().optional(),
        }),
        execute: async ({ query, maxPrice, onlyBestSellers, onlyNewArrivals }) => {
          const supabase = getPublicSupabaseClient();
          if (!supabase) {
            return {
              ok: false,
              error: 'Store catalog connection is not configured on the server.',
              products: [],
            };
          }

          let req = supabase
            .from('storefront_products')
            .select(
              'id, name, slug, sku, price, compare_at_price, short_description, thumbnail_url, is_best_seller, is_new_arrival'
            )
            .eq('is_active', true);

          const cleanQuery = query ? sanitizePostgrestFilter(query) : '';
          if (cleanQuery) {
            req = req.or(
              `name.ilike.%${cleanQuery}%,short_description.ilike.%${cleanQuery}%,sku.ilike.%${cleanQuery}%`
            );
          }
          if (typeof maxPrice === 'number') {
            req = req.lte('price', maxPrice);
          }
          if (onlyBestSellers) {
            req = req.eq('is_best_seller', true);
          }
          if (onlyNewArrivals) {
            req = req.eq('is_new_arrival', true);
          }

          const { data, error } = await req
            .order('is_best_seller', { ascending: false })
            .order('created_at', { ascending: false })
            .limit(MAX_PRODUCT_RESULTS);

          if (error) {
            return {
              ok: false,
              error: 'Unable to query the product catalog right now.',
              products: [],
            };
          }

          const products = (data ?? []).map((p) => ({
            id: p.id as string,
            name: p.name as string,
            slug: p.slug as string,
            sku: p.sku as string,
            price: Number(p.price ?? 0),
            compareAtPrice: p.compare_at_price !== null ? Number(p.compare_at_price) : null,
            shortDescription: (p.short_description as string | null) ?? '',
            thumbnailUrl: (p.thumbnail_url as string | null) ?? null,
            isBestSeller: Boolean(p.is_best_seller),
            isNewArrival: Boolean(p.is_new_arrival),
            url: `/products/${p.slug as string}`,
          }));

          return {
            ok: true,
            count: products.length,
            products,
          };
        },
      }),

      checkProductStock: tool({
        description: 'Check live stock availability for a specific product by slug or SKU.',
        inputSchema: z.object({
          identifier: z.string().min(1).describe('Product slug or SKU (e.g. AA-WMN-001).'),
        }),
        execute: async ({ identifier }) => {
          const supabase = getPublicSupabaseClient();
          if (!supabase) {
            return { ok: false, error: 'Store catalog connection is not configured.' };
          }

          const clean = sanitizePostgrestFilter(identifier);
          if (!clean) {
            return { ok: false, error: 'Please provide a valid product slug or SKU.' };
          }

          const { data: product, error: prodError } = await supabase
            .from('storefront_products')
            .select('id, name, slug, sku, price')
            .eq('is_active', true)
            .or(`slug.eq.${clean},sku.ilike.${clean}`)
            .limit(1)
            .maybeSingle();

          if (prodError || !product) {
            return { ok: false, error: `No active product found matching "${clean}".` };
          }

          const { data: invRows, error: invError } = await supabase
            .from('inventory')
            .select('stock_quantity, reserved_quantity, available_quantity, low_stock_threshold')
            .eq('product_id', product.id);

          if (invError) {
            return { ok: false, error: 'Unable to check stock right now.' };
          }

          const rows = invRows ?? [];
          const totalAvailable = rows.reduce((sum, row) => {
            const avail =
              typeof row.available_quantity === 'number'
                ? row.available_quantity
                : Number(row.stock_quantity ?? 0) - Number(row.reserved_quantity ?? 0);
            return sum + Math.max(0, avail);
          }, 0);
          const threshold = rows.reduce(
            (max, row) => Math.max(max, Number(row.low_stock_threshold ?? 5)),
            5
          );

          return {
            ok: true,
            name: product.name as string,
            slug: product.slug as string,
            sku: product.sku as string,
            price: Number(product.price ?? 0),
            availableQuantity: totalAvailable,
            inStock: totalAvailable > 0,
            lowStock: totalAvailable > 0 && totalAvailable <= threshold,
            url: `/products/${product.slug as string}`,
          };
        },
      }),

      getShippingAndPayments: tool({
        description:
          'Fetch live Bangladesh shipping zones, delivery fees, shipping methods, and active payment methods from the database.',
        inputSchema: z.object({}),
        execute: async () => {
          const supabase = getPublicSupabaseClient();
          if (!supabase) {
            return { ok: false, error: 'Store configuration connection is not available.' };
          }

          const [zonesRes, methodsRes, paymentsRes] = await Promise.all([
            supabase
              .from('shipping_zones')
              .select('zone_name, delivery_fee, free_shipping_threshold, estimated_days, districts')
              .eq('is_active', true)
              .order('delivery_fee', { ascending: true }),
            supabase
              .from('shipping_methods')
              .select('code, name, description, base_fee, estimated_days')
              .eq('is_active', true)
              .order('sort_order', { ascending: true }),
            supabase
              .from('payment_methods')
              .select('code, name, instructions')
              .eq('is_active', true)
              .order('sort_order', { ascending: true }),
          ]);

          return {
            ok: true,
            currency: 'BDT',
            shippingZones: (zonesRes.data ?? []).map((z) => ({
              zoneName: z.zone_name,
              deliveryFee: Number(z.delivery_fee),
              freeShippingThreshold:
                z.free_shipping_threshold !== null ? Number(z.free_shipping_threshold) : null,
              estimatedDays: z.estimated_days,
              districts: z.districts,
            })),
            shippingMethods: (methodsRes.data ?? []).map((m) => ({
              code: m.code,
              name: m.name,
              description: m.description,
              baseFee: Number(m.base_fee),
              estimatedDays: m.estimated_days,
            })),
            paymentMethods: (paymentsRes.data ?? []).map((p) => ({
              code: p.code,
              name: p.name,
              instructions: p.instructions,
            })),
          };
        },
      }),

      getStoreFaqs: tool({
        description:
          'Look up Aesthetic Accessory FAQs about ordering, order tracking, cancellation, returns, gift packaging, and support.',
        inputSchema: z.object({
          topic: z
            .string()
            .optional()
            .describe('Search term like returns, gift, tracking, cancel.'),
        }),
        execute: async ({ topic }) => {
          const term = (topic ?? '').trim().toLowerCase();
          if (!term) {
            return {
              faqs: STORE_FAQS.map(({ topic: t, question, answer }) => ({
                topic: t,
                question,
                answer,
              })),
            };
          }
          const matched = STORE_FAQS.filter(
            (faq) =>
              faq.topic.includes(term) ||
              faq.question.toLowerCase().includes(term) ||
              faq.answer.toLowerCase().includes(term) ||
              faq.keywords.some((kw) => term.includes(kw) || kw.includes(term))
          );
          const list = matched.length > 0 ? matched : STORE_FAQS;
          return {
            faqs: list.map(({ topic: t, question, answer }) => ({
              topic: t,
              question,
              answer,
            })),
          };
        },
      }),
    },
  });
}

function jsonResponse(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export async function POST(request: Request): Promise<Response> {
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) {
    return jsonResponse(
      {
        error:
          'Shopping Assistant is not configured yet. Add AI_GATEWAY_API_KEY or enable Vercel OIDC in your deployment settings.',
      },
      503
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
  }

  const rawMessages =
    payload && typeof payload === 'object' && 'messages' in payload
      ? (payload as { messages: unknown }).messages
      : null;

  if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
    return jsonResponse({ error: 'Messages array is required.' }, 400);
  }

  if (rawMessages.length > MAX_MESSAGES) {
    return jsonResponse(
      {
        error: `Conversation is too long (maximum ${MAX_MESSAGES} messages). Please clear the chat.`,
      },
      400
    );
  }

  try {
    const agent = createShoppingAgent();
    return await createAgentUIStreamResponse({
      agent,
      uiMessages: rawMessages as UIMessage[],
    });
  } catch (err) {
    console.error('[api/chat] Agent error:', err instanceof Error ? err.message : 'unknown');
    return jsonResponse(
      { error: 'Unable to respond right now. Please try again in a moment.' },
      500
    );
  }
}
