import { requireSupabase, supabase } from '@/lib/supabase';
import type { Database, Enums, Json } from '@/types/database.types';

export type OrderStatus = Enums<'order_status_enum'>;
export type PaymentStatus = Enums<'payment_status_enum'>;
export type PaymentMethodCode = Enums<'payment_method_enum'>;
export type PaymentMode = Enums<'payment_mode_enum'>;

export interface ShippingZoneOption {
  id: string;
  zoneName: string;
  districts: string[];
  deliveryFee: number;
  freeShippingThreshold: number | null;
  estimatedDays: string | null;
}

export interface ShippingMethodOption {
  id: string;
  code: string;
  name: string;
  description: string | null;
  baseFee: number;
  estimatedDays: string | null;
}

export interface PaymentMethodOption {
  id: string;
  code: PaymentMethodCode;
  name: string;
  provider: string;
  mode: PaymentMode;
  instructions: string | null;
  accountNumber: string | null;
  isActive: boolean;
}

export interface CouponValidationResult {
  valid: boolean;
  code?: string;
  description?: string | null;
  discountType?: Enums<'discount_type_enum'>;
  discountValue?: number;
  maxDiscount?: number | null;
  minOrderAmount?: number;
  subtotal?: number;
  discountAmount?: number;
  errorCode?: string;
  errorMessage?: string;
}

export interface PlaceOrderInput {
  idempotencyKey: string;
  addressId?: string | null;
  shippingFullName?: string;
  shippingPhone?: string;
  shippingEmail?: string;
  shippingDivision?: string;
  shippingDistrict?: string;
  shippingCity?: string;
  shippingArea?: string;
  shippingAddressLine?: string;
  shippingPostalCode?: string;
  deliveryInstructions?: string;
  shippingMethodCode: string;
  paymentMethod: PaymentMethodCode;
  couponCode?: string | null;
  customerNote?: string | null;
}

export interface PlaceOrderResult {
  orderId: string;
  orderNumber: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethodCode;
  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  totalAmount: number;
  currency: string;
  deduplicated: boolean;
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  orderStatus: OrderStatus;
  paymentMethod: PaymentMethodCode;
  paymentStatus: PaymentStatus;
  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  totalAmount: number;
  currency: string;
  createdAt: string;
  itemCount: number;
  customerName?: string | null;
  customerPhone?: string | null;
  customerEmail?: string | null;
  district?: string | null;
}

export interface OrderItemSnapshot {
  id: string;
  productId: string | null;
  variantId: string | null;
  productName: string;
  sku: string | null;
  variantSnapshot: {
    variant_name?: string | null;
    color?: string | null;
    size?: string | null;
  } | null;
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface OrderAddressSnapshot {
  id: string;
  addressType: Enums<'order_address_type_enum'>;
  fullName: string;
  phone: string;
  email: string | null;
  division: string | null;
  district: string;
  city: string;
  area: string | null;
  addressLine: string;
  postalCode: string | null;
  country: string;
  deliveryInstructions: string | null;
}

export interface OrderHistoryEntry {
  id: string;
  oldStatus: OrderStatus | null;
  newStatus: OrderStatus;
  note: string | null;
  changedBy: string | null;
  createdAt: string;
}

export interface OrderInternalNote {
  id: string;
  orderId: string;
  note: string;
  createdBy: string | null;
  authorName: string | null;
  createdAt: string;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  userId: string | null;
  orderStatus: OrderStatus;
  paymentMethod: PaymentMethodCode;
  paymentStatus: PaymentStatus;
  couponCodeSnapshot: string | null;
  subtotal: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  totalAmount: number;
  currency: string;
  customerNote: string | null;
  inventoryCommitted: boolean;
  inventoryReleased: boolean;
  createdAt: string;
  updatedAt: string;
  shippingZoneName: string | null;
  shippingMethodName: string | null;
  shippingEstimatedDays: string | null;
  items: OrderItemSnapshot[];
  shippingAddress: OrderAddressSnapshot | null;
  history: OrderHistoryEntry[];
  internalNotes: OrderInternalNote[];
  customerProfile: {
    fullName: string | null;
    email: string | null;
    phone: string | null;
  } | null;
}

export interface AdminOrderQueryParams {
  search?: string;
  orderStatus?: OrderStatus | 'all';
  paymentStatus?: PaymentStatus | 'all';
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'newest' | 'oldest' | 'highest';
  page?: number;
  pageSize?: number;
}

export interface AdminOrderListResult {
  items: OrderSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AdminOrderKpis {
  totalOrders: number;
  pending: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  revenue: number;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  packed: 'Packed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  returned: 'Returned',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Pending',
  awaiting_verification: 'Awaiting Verification',
  paid: 'Paid',
  failed: 'Failed',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
  partially_refunded: 'Partially Refunded',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodCode, string> = {
  cod: 'Cash on Delivery',
  sslcommerz: 'SSLCOMMERZ (Online)',
  bkash_manual: 'bKash (Manual Verify)',
  nagad_manual: 'Nagad (Manual Verify)',
  bkash: 'bKash (Direct API)',
  nagad: 'Nagad (Direct API)',
  aamarpay: 'aamarPay',
};

export const ORDER_TRACKING_STEPS: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'out_for_delivery',
  'delivered',
];

/** Mirrors `public.admin_update_order_status` state machine exactly. */
export const ORDER_ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'processing', 'cancelled'],
  confirmed: ['processing', 'packed', 'cancelled'],
  processing: ['packed', 'shipped', 'cancelled'],
  packed: ['shipped', 'out_for_delivery', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered', 'returned'],
  out_for_delivery: ['delivered', 'returned'],
  delivered: ['returned'],
  cancelled: [],
  returned: [],
};

export function orderStatusBadgeVariant(
  status: OrderStatus
): 'primary' | 'default' | 'success' | 'warning' | 'error' | 'outline' {
  switch (status) {
    case 'delivered':
      return 'success';
    case 'cancelled':
    case 'returned':
      return 'error';
    case 'shipped':
    case 'out_for_delivery':
      return 'primary';
    case 'confirmed':
    case 'processing':
    case 'packed':
      return 'warning';
    default:
      return 'default';
  }
}

export function paymentStatusBadgeVariant(
  status: PaymentStatus
): 'success' | 'warning' | 'error' | 'outline' {
  switch (status) {
    case 'paid':
      return 'success';
    case 'failed':
    case 'cancelled':
      return 'error';
    case 'awaiting_verification':
    case 'refunded':
    case 'partially_refunded':
      return 'warning';
    default:
      return 'outline';
  }
}

export function matchShippingZoneByDistrict(
  zones: ShippingZoneOption[],
  district: string | undefined | null
): ShippingZoneOption | null {
  const clean = (district ?? '').trim().toLowerCase();
  if (!clean) return null;
  const exact = zones.find((z) => z.districts.some((d) => d.trim().toLowerCase() === clean));
  if (exact) return exact;
  return zones.find((z) => z.districts.some((d) => d.trim().toLowerCase() === 'other')) ?? null;
}

export function isExpressEligible(zone: ShippingZoneOption | null): boolean {
  return Boolean(zone && zone.zoneName.trim().toLowerCase() === 'inside dhaka');
}

export function previewShippingFee(
  zone: ShippingZoneOption | null,
  method: ShippingMethodOption | null,
  subtotal: number
): number {
  if (!zone || !method || subtotal <= 0) return 0;
  const zoneFee =
    zone.freeShippingThreshold !== null && subtotal >= zone.freeShippingThreshold
      ? 0
      : zone.deliveryFee;
  return Math.round((zoneFee + method.baseFee) * 100) / 100;
}

export function mapCheckoutError(error: unknown): string {
  const raw =
    error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message
      : '';

  const stockMatch = raw.match(/INSUFFICIENT_STOCK:([^:]+):(\d+)/);
  if (stockMatch) {
    const qty = Number(stockMatch[2]);
    return qty <= 0
      ? `“${stockMatch[1]}” is currently out of stock. Please update your bag.`
      : `Only ${qty} left in stock for “${stockMatch[1]}”. Please adjust your bag quantity.`;
  }
  const prodUnavail = raw.match(/PRODUCT_UNAVAILABLE:(.+)/);
  if (prodUnavail) {
    return `“${prodUnavail[1]}” is no longer available. Please remove it from your bag.`;
  }
  const varUnavail = raw.match(/VARIANT_UNAVAILABLE:(.+)/);
  if (varUnavail) {
    return `The selected option for “${varUnavail[1]}” is no longer available.`;
  }
  const minMatch = raw.match(/COUPON_MIN_ORDER:([\d.]+)/);
  if (minMatch) {
    return `Minimum order of ৳${Number(minMatch[1]).toLocaleString('en-BD')} is required for this coupon.`;
  }

  if (raw.includes('CART_EMPTY')) return 'Your shopping bag is empty.';
  if (raw.includes('INVALID_BD_PHONE')) {
    return 'Please enter a valid Bangladeshi mobile number (e.g. 01712-345678).';
  }
  if (raw.includes('INVALID_RECIPIENT_NAME')) return 'Please enter the recipient’s full name.';
  if (raw.includes('INVALID_ADDRESS')) return 'Please enter your complete delivery address.';
  if (raw.includes('INVALID_POSTAL_CODE')) return 'Postal code must be exactly 4 digits.';
  if (raw.includes('ADDRESS_NOT_FOUND')) {
    return 'Selected address could not be verified on your account.';
  }
  if (raw.includes('SHIPPING_ZONE_UNAVAILABLE')) {
    return 'Delivery is currently unavailable for the selected district.';
  }
  if (raw.includes('SHIPPING_METHOD_UNAVAILABLE')) {
    return 'The selected shipping method is no longer available.';
  }
  if (raw.includes('EXPRESS_DHAKA_ONLY')) {
    return 'Express delivery is currently available inside Dhaka city only.';
  }
  if (raw.includes('PAYMENT_METHOD_PHASE09_PENDING')) {
    return 'Online and manual mobile payment verification activates in Phase 09. Please choose Cash on Delivery for now.';
  }
  if (raw.includes('PAYMENT_METHOD_UNAVAILABLE')) {
    return 'The selected payment method is not currently available.';
  }
  if (raw.includes('COUPON_NOT_FOUND')) return 'That coupon code was not found.';
  if (raw.includes('COUPON_INACTIVE')) return 'This coupon is no longer active.';
  if (raw.includes('COUPON_NOT_STARTED')) return 'This coupon is not active yet.';
  if (raw.includes('COUPON_EXPIRED')) return 'This coupon has expired.';
  if (raw.includes('COUPON_USAGE_LIMIT')) return 'This coupon has reached its usage limit.';
  if (raw.includes('COUPON_USER_LIMIT')) {
    return 'You have already used this coupon the maximum number of times.';
  }
  if (raw.includes('ORDER_NOT_CANCELLABLE')) {
    return 'Orders can only be cancelled while Pending or Confirmed.';
  }
  if (raw.includes('INVALID_STATUS_TRANSITION')) {
    return 'That order status transition is not allowed from the current status.';
  }
  if (raw.includes('FORBIDDEN') || raw.includes('AUTHENTICATION_REQUIRED')) {
    return 'You do not have permission for this action. Please sign in again.';
  }
  if (raw.toLowerCase().includes('network') || raw.toLowerCase().includes('failed to fetch')) {
    return 'Network connection error. Please check your internet and try again.';
  }
  return 'Could not complete this request right now. Please try again.';
}

export async function fetchCheckoutShippingZones(): Promise<ShippingZoneOption[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('shipping_zones')
    .select('id, zone_name, districts, delivery_fee, free_shipping_threshold, estimated_days')
    .eq('is_active', true)
    .order('delivery_fee', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((z) => ({
    id: z.id,
    zoneName: z.zone_name,
    districts: z.districts ?? [],
    deliveryFee: Number(z.delivery_fee),
    freeShippingThreshold:
      z.free_shipping_threshold !== null ? Number(z.free_shipping_threshold) : null,
    estimatedDays: z.estimated_days,
  }));
}

export async function fetchShippingMethods(): Promise<ShippingMethodOption[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('shipping_methods')
    .select('id, code, name, description, base_fee, estimated_days')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((m) => ({
    id: m.id,
    code: m.code,
    name: m.name,
    description: m.description,
    baseFee: Number(m.base_fee),
    estimatedDays: m.estimated_days,
  }));
}

export async function fetchActivePaymentMethods(): Promise<PaymentMethodOption[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('payment_methods')
    .select('id, code, name, provider, mode, instructions, account_number, is_active')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((pm) => ({
    id: pm.id,
    code: pm.code,
    name: pm.name,
    provider: pm.provider,
    mode: pm.mode,
    instructions: pm.instructions,
    accountNumber: pm.account_number,
    isActive: pm.is_active,
  }));
}

function asRecord(value: Json): Record<string, Json | undefined> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

export async function validateCouponCode(code: string): Promise<CouponValidationResult> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('validate_checkout_coupon', {
    p_code: code.trim(),
  });
  if (error) throw error;
  const rec = asRecord(data);
  return {
    valid: Boolean(rec.valid),
    code: typeof rec.code === 'string' ? rec.code : undefined,
    description: typeof rec.description === 'string' ? rec.description : null,
    discountType:
      rec.discount_type === 'percentage' || rec.discount_type === 'fixed'
        ? rec.discount_type
        : undefined,
    discountValue: typeof rec.discount_value === 'number' ? rec.discount_value : undefined,
    maxDiscount: typeof rec.max_discount === 'number' ? rec.max_discount : null,
    minOrderAmount: typeof rec.min_order_amount === 'number' ? rec.min_order_amount : undefined,
    subtotal: typeof rec.subtotal === 'number' ? rec.subtotal : undefined,
    discountAmount: typeof rec.discount_amount === 'number' ? rec.discount_amount : undefined,
    errorCode: typeof rec.error_code === 'string' ? rec.error_code : undefined,
    errorMessage: typeof rec.error_message === 'string' ? rec.error_message : undefined,
  };
}

export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('place_order', {
    p_idempotency_key: input.idempotencyKey,
    p_address_id: input.addressId ?? undefined,
    p_shipping_full_name: input.shippingFullName,
    p_shipping_phone: input.shippingPhone,
    p_shipping_email: input.shippingEmail,
    p_shipping_division: input.shippingDivision,
    p_shipping_district: input.shippingDistrict,
    p_shipping_city: input.shippingCity,
    p_shipping_area: input.shippingArea,
    p_shipping_address_line: input.shippingAddressLine,
    p_shipping_postal_code: input.shippingPostalCode,
    p_delivery_instructions: input.deliveryInstructions,
    p_shipping_method_code: input.shippingMethodCode,
    p_payment_method: input.paymentMethod,
    p_coupon_code: input.couponCode ?? undefined,
    p_customer_note: input.customerNote ?? undefined,
  });
  if (error) throw error;
  const rec = asRecord(data);
  return {
    orderId: String(rec.order_id ?? ''),
    orderNumber: String(rec.order_number ?? ''),
    orderStatus: String(rec.order_status ?? 'pending') as OrderStatus,
    paymentStatus: String(rec.payment_status ?? 'pending') as PaymentStatus,
    paymentMethod: String(rec.payment_method ?? 'cod') as PaymentMethodCode,
    subtotal: Number(rec.subtotal ?? 0),
    discountAmount: Number(rec.discount_amount ?? 0),
    shippingAmount: Number(rec.shipping_amount ?? 0),
    totalAmount: Number(rec.total_amount ?? 0),
    currency: String(rec.currency ?? 'BDT'),
    deduplicated: Boolean(rec.deduplicated),
  };
}

export async function fetchMyOrders(userId: string): Promise<OrderSummary[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('orders')
    .select(
      'id, order_number, order_status, payment_method, payment_status, subtotal, discount_amount, shipping_amount, total_amount, currency, created_at, order_items(quantity), order_addresses(full_name, phone, district, address_type)'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => {
    const shipping = Array.isArray(row.order_addresses)
      ? (row.order_addresses.find((a) => a.address_type === 'shipping') ?? row.order_addresses[0])
      : null;
    return {
      id: row.id,
      orderNumber: row.order_number,
      orderStatus: row.order_status,
      paymentMethod: row.payment_method,
      paymentStatus: row.payment_status,
      subtotal: Number(row.subtotal),
      discountAmount: Number(row.discount_amount),
      shippingAmount: Number(row.shipping_amount),
      totalAmount: Number(row.total_amount),
      currency: row.currency,
      createdAt: row.created_at,
      itemCount: Array.isArray(row.order_items)
        ? row.order_items.reduce((sum, it) => sum + (it?.quantity ?? 0), 0)
        : 0,
      customerName: shipping?.full_name ?? null,
      customerPhone: shipping?.phone ?? null,
      district: shipping?.district ?? null,
    };
  });
}

function mapOrderAddress(
  row: Database['public']['Tables']['order_addresses']['Row']
): OrderAddressSnapshot {
  return {
    id: row.id,
    addressType: row.address_type,
    fullName: row.full_name,
    phone: row.phone,
    email: row.email,
    division: row.division,
    district: row.district,
    city: row.city,
    area: row.area,
    addressLine: row.address_line,
    postalCode: row.postal_code,
    country: row.country,
    deliveryInstructions: row.delivery_instructions,
  };
}

function parseVariantSnapshot(raw: Json | null): OrderItemSnapshot['variantSnapshot'] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  return {
    variant_name: typeof raw.variant_name === 'string' ? raw.variant_name : null,
    color: typeof raw.color === 'string' ? raw.color : null,
    size: typeof raw.size === 'string' ? raw.size : null,
  };
}

export async function fetchOrderDetail(
  orderId: string,
  options: { includeInternalNotes?: boolean } = {}
): Promise<OrderDetail | null> {
  const client = requireSupabase();
  const { data: order, error } = await client
    .from('orders')
    .select(
      'id, order_number, user_id, order_status, payment_method, payment_status, coupon_code_snapshot, subtotal, discount_amount, shipping_amount, tax_amount, total_amount, currency, customer_note, inventory_committed, inventory_released, shipping_zone_id, shipping_method_id, created_at, updated_at'
    )
    .eq('id', orderId)
    .maybeSingle();
  if (error) throw error;
  if (!order) return null;

  const [itemsRes, addrRes, histRes, zoneRes, methodRes, notesRes, profileRes] = await Promise.all([
    client.from('order_items').select('*').eq('order_id', orderId).order('created_at'),
    client.from('order_addresses').select('*').eq('order_id', orderId),
    client
      .from('order_status_history')
      .select('id, old_status, new_status, note, changed_by, created_at')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false }),
    order.shipping_zone_id
      ? client
          .from('shipping_zones')
          .select('zone_name, estimated_days')
          .eq('id', order.shipping_zone_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    order.shipping_method_id
      ? client
          .from('shipping_methods')
          .select('name, estimated_days')
          .eq('id', order.shipping_method_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    options.includeInternalNotes
      ? client
          .from('order_internal_notes')
          .select('id, order_id, note, created_by, created_at')
          .eq('order_id', orderId)
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    options.includeInternalNotes && order.user_id
      ? client
          .from('profiles')
          .select('full_name, email, phone')
          .eq('id', order.user_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (itemsRes.error) throw itemsRes.error;
  if (addrRes.error) throw addrRes.error;
  if (histRes.error) throw histRes.error;

  const shippingRow =
    (addrRes.data ?? []).find((a) => a.address_type === 'shipping') ?? addrRes.data?.[0] ?? null;

  const authorIds = options.includeInternalNotes
    ? Array.from(
        new Set(
          (notesRes.data ?? []).map((n) => n.created_by).filter((v): v is string => Boolean(v))
        )
      )
    : [];

  let authorNameMap = new Map<string, string>();
  if (authorIds.length > 0) {
    const { data: authors } = await client
      .from('profiles')
      .select('id, full_name, email')
      .in('id', authorIds);
    authorNameMap = new Map((authors ?? []).map((a) => [a.id, a.full_name || a.email || 'Staff']));
  }

  return {
    id: order.id,
    orderNumber: order.order_number,
    userId: order.user_id,
    orderStatus: order.order_status,
    paymentMethod: order.payment_method,
    paymentStatus: order.payment_status,
    couponCodeSnapshot: order.coupon_code_snapshot,
    subtotal: Number(order.subtotal),
    discountAmount: Number(order.discount_amount),
    shippingAmount: Number(order.shipping_amount),
    taxAmount: Number(order.tax_amount),
    totalAmount: Number(order.total_amount),
    currency: order.currency,
    customerNote: order.customer_note,
    inventoryCommitted: order.inventory_committed,
    inventoryReleased: order.inventory_released,
    createdAt: order.created_at,
    updatedAt: order.updated_at,
    shippingZoneName: zoneRes.data?.zone_name ?? null,
    shippingMethodName: methodRes.data?.name ?? null,
    shippingEstimatedDays: methodRes.data?.estimated_days ?? zoneRes.data?.estimated_days ?? null,
    items: (itemsRes.data ?? []).map((it) => ({
      id: it.id,
      productId: it.product_id,
      variantId: it.variant_id,
      productName: it.product_name_snapshot,
      sku: it.sku_snapshot,
      variantSnapshot: parseVariantSnapshot(it.variant_snapshot),
      imageUrl: it.image_url_snapshot,
      unitPrice: Number(it.unit_price),
      quantity: it.quantity,
      lineTotal: Number(it.line_total),
    })),
    shippingAddress: shippingRow ? mapOrderAddress(shippingRow) : null,
    history: (histRes.data ?? []).map((h) => ({
      id: h.id,
      oldStatus: h.old_status,
      newStatus: h.new_status,
      note: h.note,
      changedBy: h.changed_by,
      createdAt: h.created_at,
    })),
    internalNotes: (notesRes.data ?? []).map((n) => ({
      id: n.id,
      orderId: n.order_id,
      note: n.note,
      createdBy: n.created_by,
      authorName: n.created_by ? (authorNameMap.get(n.created_by) ?? 'Staff') : 'Staff',
      createdAt: n.created_at,
    })),
    customerProfile: profileRes.data
      ? {
          fullName: profileRes.data.full_name,
          email: profileRes.data.email,
          phone: profileRes.data.phone,
        }
      : null,
  };
}

export async function cancelOwnOrder(orderId: string, reason?: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('cancel_own_order', {
    p_order_id: orderId,
    p_reason: reason?.trim() || undefined,
  });
  if (error) throw error;
}

export async function fetchAdminOrderKpis(): Promise<AdminOrderKpis> {
  const client = requireSupabase();
  const { data, error } = await client.from('orders').select('order_status, total_amount');
  if (error) throw error;

  const kpis: AdminOrderKpis = {
    totalOrders: 0,
    pending: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    revenue: 0,
  };

  for (const row of data ?? []) {
    kpis.totalOrders += 1;
    if (row.order_status === 'pending' || row.order_status === 'confirmed') {
      kpis.pending += 1;
    } else if (row.order_status === 'processing' || row.order_status === 'packed') {
      kpis.processing += 1;
    } else if (row.order_status === 'shipped' || row.order_status === 'out_for_delivery') {
      kpis.shipped += 1;
    } else if (row.order_status === 'delivered') {
      kpis.delivered += 1;
    } else if (row.order_status === 'cancelled' || row.order_status === 'returned') {
      kpis.cancelled += 1;
    }
    if (row.order_status !== 'cancelled' && row.order_status !== 'returned') {
      kpis.revenue += Number(row.total_amount ?? 0);
    }
  }
  return kpis;
}

export async function fetchAdminOrders(
  params: AdminOrderQueryParams
): Promise<AdminOrderListResult> {
  const client = requireSupabase();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, Math.min(50, params.pageSize ?? 12));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = client
    .from('orders')
    .select(
      'id, order_number, order_status, payment_method, payment_status, subtotal, discount_amount, shipping_amount, total_amount, currency, created_at, order_items(quantity), order_addresses(full_name, phone, email, district, address_type)',
      { count: 'exact' }
    );

  if (params.orderStatus && params.orderStatus !== 'all') {
    query = query.eq('order_status', params.orderStatus);
  }
  if (params.paymentStatus && params.paymentStatus !== 'all') {
    query = query.eq('payment_status', params.paymentStatus);
  }
  if (params.dateFrom) {
    query = query.gte('created_at', `${params.dateFrom}T00:00:00+06:00`);
  }
  if (params.dateTo) {
    query = query.lte('created_at', `${params.dateTo}T23:59:59.999+06:00`);
  }
  if (params.search && params.search.trim()) {
    const clean = params.search.trim().replace(/[,%()]/g, '');
    query = query.ilike('order_number', `%${clean}%`);
  }

  if (params.sortBy === 'oldest') {
    query = query.order('created_at', { ascending: true });
  } else if (params.sortBy === 'highest') {
    query = query.order('total_amount', { ascending: false });
  } else {
    query = query.order('created_at', { ascending: false });
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw error;

  const total = count ?? 0;
  return {
    items: (data ?? []).map((row) => {
      const shipping = Array.isArray(row.order_addresses)
        ? (row.order_addresses.find((a) => a.address_type === 'shipping') ?? row.order_addresses[0])
        : null;
      return {
        id: row.id,
        orderNumber: row.order_number,
        orderStatus: row.order_status,
        paymentMethod: row.payment_method,
        paymentStatus: row.payment_status,
        subtotal: Number(row.subtotal),
        discountAmount: Number(row.discount_amount),
        shippingAmount: Number(row.shipping_amount),
        totalAmount: Number(row.total_amount),
        currency: row.currency,
        createdAt: row.created_at,
        itemCount: Array.isArray(row.order_items)
          ? row.order_items.reduce((sum, it) => sum + (it?.quantity ?? 0), 0)
          : 0,
        customerName: shipping?.full_name ?? null,
        customerPhone: shipping?.phone ?? null,
        customerEmail: shipping?.email ?? null,
        district: shipping?.district ?? null,
      };
    }),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function adminUpdateOrderStatus(input: {
  orderId: string;
  newStatus: OrderStatus;
  note?: string;
  paymentStatus?: PaymentStatus;
}): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('admin_update_order_status', {
    p_order_id: input.orderId,
    p_new_status: input.newStatus,
    p_note: input.note?.trim() || undefined,
    p_payment_status: input.paymentStatus,
  });
  if (error) throw error;
}

export async function addOrderInternalNote(
  orderId: string,
  userId: string,
  note: string
): Promise<OrderInternalNote> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('order_internal_notes')
    .insert({
      order_id: orderId,
      created_by: userId,
      note: note.trim(),
    })
    .select('id, order_id, note, created_by, created_at')
    .single();
  if (error) throw error;
  return {
    id: data.id,
    orderId: data.order_id,
    note: data.note,
    createdBy: data.created_by,
    authorName: 'You',
    createdAt: data.created_at,
  };
}

export async function deleteOrderInternalNote(noteId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('order_internal_notes').delete().eq('id', noteId);
  if (error) throw error;
}
