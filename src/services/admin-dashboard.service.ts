import type { RevenuePoint } from '@/components/dashboard/RevenueAreaChart';
import { DASHBOARD_TIME_ZONE, type AnalyticsRange } from '@/lib/dashboard-i18n';
import { requireSupabase } from '@/lib/supabase';
import type { OrderStatus, PaymentMethodCode, PaymentStatus } from '@/services/checkout.service';
import type { DashboardLocale } from '@/stores/dashboard-prefs.store';

export interface DashboardOrderRow {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  totalAmount: number;
  paymentMethod: PaymentMethodCode;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  createdAt: string;
}

export interface DashboardOrderItemRow {
  orderId: string;
  productId: string | null;
  productName: string;
  quantity: number;
  lineTotal: number;
}

export interface DashboardInventoryAlert {
  productId: string;
  name: string;
  sku: string | null;
  available: number;
  threshold: number;
  isOutOfStock: boolean;
}

export interface DashboardBestSeller {
  key: string;
  productId: string | null;
  name: string;
  units: number;
  revenue: number;
}

export interface DashboardCustomerRow {
  id: string;
  fullName: string;
  email: string | null;
  createdAt: string;
  orderCount: number;
}

export interface AdminDashboardSnapshot {
  orders: DashboardOrderRow[];
  orderItems: DashboardOrderItemRow[];
  totalProducts: number;
  activeProducts: number;
  draftProducts: number;
  inventoryAlerts: DashboardInventoryAlert[];
  outOfStockCount: number;
  lowStockCount: number;
  customers: DashboardCustomerRow[];
}

const EXCLUDED_REVENUE_STATUSES = new Set<OrderStatus>(['cancelled', 'returned']);
const PENDING_STATUSES = new Set<OrderStatus>(['pending', 'confirmed', 'processing']);

function formatBucketKey(date: Date, range: AnalyticsRange): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DASHBOARD_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '01';
  const y = get('year');
  const m = get('month');
  const d = get('day');
  if (range === 'yearly') return y;
  if (range === 'monthly') return `${y}-${m}`;
  if (range === 'weekly') {
    // Normalize to week-start (Monday) in UTC representation of Dhaka date
    const dhakaDay = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    const dow = dhakaDay.getUTCDay();
    const diff = (dow + 6) % 7;
    dhakaDay.setUTCDate(dhakaDay.getUTCDate() - diff);
    return dhakaDay.toISOString().slice(0, 10);
  }
  return `${y}-${m}-${d}`;
}

function formatBucketLabel(date: Date, range: AnalyticsRange, locale: DashboardLocale): string {
  const intlLocale = locale === 'bn' ? 'bn-BD' : 'en-BD';
  if (range === 'yearly') {
    return new Intl.DateTimeFormat(intlLocale, {
      timeZone: DASHBOARD_TIME_ZONE,
      year: 'numeric',
    }).format(date);
  }
  if (range === 'monthly') {
    return new Intl.DateTimeFormat(intlLocale, {
      timeZone: DASHBOARD_TIME_ZONE,
      month: 'short',
    }).format(date);
  }
  return new Intl.DateTimeFormat(intlLocale, {
    timeZone: DASHBOARD_TIME_ZONE,
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function getWindowBounds(range: AnalyticsRange): {
  currentStartMs: number;
  prevStartMs: number;
  nowMs: number;
  buckets: Array<{ key: string; labelDate: Date }>;
} {
  const now = new Date();
  const nowMs = now.getTime();
  const dayMs = 86_400_000;
  let spanMs: number;
  const buckets: Array<{ key: string; labelDate: Date }> = [];

  if (range === 'daily') {
    spanMs = 14 * dayMs;
    for (let i = 13; i >= 0; i--) {
      const d = new Date(nowMs - i * dayMs);
      buckets.push({ key: formatBucketKey(d, range), labelDate: d });
    }
  } else if (range === 'weekly') {
    spanMs = 8 * 7 * dayMs;
    const seen = new Set<string>();
    for (let i = 7; i >= 0; i--) {
      const d = new Date(nowMs - i * 7 * dayMs);
      const key = formatBucketKey(d, range);
      if (!seen.has(key)) {
        seen.add(key);
        buckets.push({ key, labelDate: d });
      }
    }
  } else if (range === 'monthly') {
    spanMs = 365 * dayMs;
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 15);
      buckets.push({ key: formatBucketKey(d, range), labelDate: d });
    }
  } else {
    spanMs = 3 * 365 * dayMs;
    for (let i = 2; i >= 0; i--) {
      const d = new Date(now.getFullYear() - i, 6, 1);
      buckets.push({ key: formatBucketKey(d, range), labelDate: d });
    }
  }

  return {
    currentStartMs: nowMs - spanMs,
    prevStartMs: nowMs - spanMs * 2,
    nowMs,
    buckets,
  };
}

export function computePercentDelta(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

/**
 * Fetches live Admin Dashboard snapshot strictly through existing Supabase RLS policies.
 * Never selects `gateway_response` or `cost_price`.
 */
export async function fetchAdminDashboardSnapshot(): Promise<AdminDashboardSnapshot> {
  const client = requireSupabase();

  const [ordersRes, orderItemsRes, productsRes, inventoryRes, profilesRes] = await Promise.all([
    client
      .from('orders')
      .select(
        'id, order_number, user_id, guest_email, total_amount, payment_method, payment_status, order_status, created_at, order_addresses(full_name, address_type)'
      )
      .order('created_at', { ascending: false })
      .limit(500),
    client
      .from('order_items')
      .select('order_id, product_id, product_name_snapshot, quantity, line_total')
      .limit(1000),
    client.from('products').select('id, name, sku, is_active').order('name', { ascending: true }),
    client
      .from('inventory')
      .select(
        'product_id, stock_quantity, reserved_quantity, available_quantity, low_stock_threshold'
      ),
    client
      .from('profiles')
      .select('id, full_name, email, created_at')
      .order('created_at', { ascending: false })
      .limit(500),
  ]);

  if (ordersRes.error) throw ordersRes.error;
  if (orderItemsRes.error) throw orderItemsRes.error;
  if (productsRes.error) throw productsRes.error;
  if (inventoryRes.error) throw inventoryRes.error;
  if (profilesRes.error) throw profilesRes.error;

  const profileMap = new Map(
    (profilesRes.data ?? []).map((p) => [p.id, p.full_name?.trim() || p.email || ''])
  );

  const orders: DashboardOrderRow[] = (ordersRes.data ?? []).map((row) => {
    const addresses = Array.isArray(row.order_addresses) ? row.order_addresses : [];
    const shippingAddr = addresses.find((a) => a.address_type === 'shipping') ?? addresses[0];
    const resolvedName =
      shippingAddr?.full_name?.trim() ||
      (row.user_id ? profileMap.get(row.user_id) : '') ||
      row.guest_email ||
      'Customer';

    return {
      id: row.id,
      orderNumber: row.order_number,
      userId: row.user_id,
      customerName: resolvedName,
      totalAmount: Number(row.total_amount),
      paymentMethod: row.payment_method,
      paymentStatus: row.payment_status,
      orderStatus: row.order_status,
      createdAt: row.created_at,
    };
  });

  const orderItems: DashboardOrderItemRow[] = (orderItemsRes.data ?? []).map((it) => ({
    orderId: it.order_id,
    productId: it.product_id,
    productName: it.product_name_snapshot,
    quantity: it.quantity,
    lineTotal: Number(it.line_total),
  }));

  const products = productsRes.data ?? [];
  const productMap = new Map(products.map((p) => [p.id, p]));
  const activeProducts = products.filter((p) => p.is_active).length;
  const draftProducts = products.length - activeProducts;

  // Aggregate inventory per product across base & variant rows
  const invAgg = new Map<string, { available: number; threshold: number }>();
  for (const inv of inventoryRes.data ?? []) {
    const avail =
      inv.available_quantity !== null
        ? inv.available_quantity
        : Math.max(0, inv.stock_quantity - inv.reserved_quantity);
    const prev = invAgg.get(inv.product_id);
    if (prev) {
      prev.available += avail;
      prev.threshold = Math.max(prev.threshold, inv.low_stock_threshold);
    } else {
      invAgg.set(inv.product_id, {
        available: avail,
        threshold: inv.low_stock_threshold,
      });
    }
  }

  const inventoryAlerts: DashboardInventoryAlert[] = [];
  let outOfStockCount = 0;
  let lowStockCount = 0;
  for (const [productId, stat] of invAgg.entries()) {
    const prod = productMap.get(productId);
    if (!prod) continue;
    if (stat.available <= 0) {
      outOfStockCount++;
      inventoryAlerts.push({
        productId,
        name: prod.name,
        sku: prod.sku,
        available: 0,
        threshold: stat.threshold,
        isOutOfStock: true,
      });
    } else if (stat.available <= stat.threshold) {
      lowStockCount++;
      inventoryAlerts.push({
        productId,
        name: prod.name,
        sku: prod.sku,
        available: stat.available,
        threshold: stat.threshold,
        isOutOfStock: false,
      });
    }
  }
  inventoryAlerts.sort((a, b) => a.available - b.available);

  // Order count per user (non-cancelled)
  const orderCountByUser = new Map<string, number>();
  for (const ord of orders) {
    if (ord.userId && !EXCLUDED_REVENUE_STATUSES.has(ord.orderStatus)) {
      orderCountByUser.set(ord.userId, (orderCountByUser.get(ord.userId) ?? 0) + 1);
    }
  }

  const customers: DashboardCustomerRow[] = (profilesRes.data ?? []).map((p) => ({
    id: p.id,
    fullName: p.full_name?.trim() || p.email?.split('@')[0] || 'Customer',
    email: p.email,
    createdAt: p.created_at,
    orderCount: orderCountByUser.get(p.id) ?? 0,
  }));

  return {
    orders,
    orderItems,
    totalProducts: products.length,
    activeProducts,
    draftProducts,
    inventoryAlerts,
    outOfStockCount,
    lowStockCount,
    customers,
  };
}

export function buildAnalyticsForRange(
  snapshot: AdminDashboardSnapshot,
  range: AnalyticsRange,
  locale: DashboardLocale
) {
  const { currentStartMs, prevStartMs, nowMs, buckets } = getWindowBounds(range);
  const bucketMap = new Map<string, { revenue: number; orders: number; labelDate: Date }>();
  for (const b of buckets) {
    bucketMap.set(b.key, { revenue: 0, orders: 0, labelDate: b.labelDate });
  }

  let periodRevenue = 0;
  let prevRevenue = 0;
  let periodOrders = 0;
  let prevOrders = 0;

  for (const o of snapshot.orders) {
    const t = new Date(o.createdAt).getTime();
    if (Number.isNaN(t)) continue;
    const isValidSale = !EXCLUDED_REVENUE_STATUSES.has(o.orderStatus);

    if (t >= currentStartMs && t <= nowMs) {
      periodOrders += 1;
      if (isValidSale) {
        periodRevenue += o.totalAmount;
        const key = formatBucketKey(new Date(t), range);
        const existing = bucketMap.get(key);
        if (existing) {
          existing.revenue += o.totalAmount;
          existing.orders += 1;
        }
      }
    } else if (t >= prevStartMs && t < currentStartMs) {
      prevOrders += 1;
      if (isValidSale) {
        prevRevenue += o.totalAmount;
      }
    }
  }

  const series: RevenuePoint[] = buckets.map((b) => {
    const entry = bucketMap.get(b.key);
    return {
      key: b.key,
      label: formatBucketLabel(b.labelDate, range, locale),
      revenue: entry?.revenue ?? 0,
      orders: entry?.orders ?? 0,
    };
  });

  const validPeriodSalesCount = snapshot.orders.filter((o) => {
    const t = new Date(o.createdAt).getTime();
    return t >= currentStartMs && t <= nowMs && !EXCLUDED_REVENUE_STATUSES.has(o.orderStatus);
  }).length;

  const newCustomers = snapshot.customers.filter((c) => {
    const t = new Date(c.createdAt).getTime();
    return t >= currentStartMs && t <= nowMs;
  }).length;

  const returningCustomers = snapshot.customers.filter((c) => c.orderCount >= 2).length;
  const pendingOrders = snapshot.orders.filter((o) => PENDING_STATUSES.has(o.orderStatus)).length;

  // All-time totals
  const totalRevenue = snapshot.orders
    .filter((o) => !EXCLUDED_REVENUE_STATUSES.has(o.orderStatus))
    .reduce((sum, o) => sum + o.totalAmount, 0);

  return {
    totalRevenue,
    totalOrders: snapshot.orders.length,
    pendingOrders,
    periodRevenue,
    periodOrders,
    avgOrderValue: validPeriodSalesCount > 0 ? periodRevenue / validPeriodSalesCount : 0,
    revenueDelta: computePercentDelta(periodRevenue, prevRevenue),
    ordersDelta: computePercentDelta(periodOrders, prevOrders),
    newCustomers,
    returningCustomers,
    series,
  };
}

export function computeBestSellers(snapshot: AdminDashboardSnapshot): DashboardBestSeller[] {
  const validOrderIds = new Set(
    snapshot.orders.filter((o) => !EXCLUDED_REVENUE_STATUSES.has(o.orderStatus)).map((o) => o.id)
  );
  const map = new Map<string, DashboardBestSeller>();
  for (const item of snapshot.orderItems) {
    if (!validOrderIds.has(item.orderId)) continue;
    const key = item.productId ?? item.productName;
    const prev = map.get(key);
    if (prev) {
      prev.units += item.quantity;
      prev.revenue += item.lineTotal;
    } else {
      map.set(key, {
        key,
        productId: item.productId,
        name: item.productName,
        units: item.quantity,
        revenue: item.lineTotal,
      });
    }
  }
  return Array.from(map.values())
    .sort((a, b) => b.units - a.units || b.revenue - a.revenue)
    .slice(0, 5);
}
