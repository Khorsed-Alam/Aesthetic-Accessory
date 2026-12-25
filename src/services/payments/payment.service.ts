import { supabaseEnv } from '@/lib/env';
import { requireSupabase } from '@/lib/supabase';
import type { OrderStatus, PaymentMethodCode, PaymentStatus } from '@/services/checkout.service';
import type { Enums, Json } from '@/types/database.types';

export type OnlineGatewayCode = 'sslcommerz' | 'bkash' | 'nagad' | 'aamarpay';

export interface GatewayMeta {
  code: OnlineGatewayCode;
  displayName: string;
  shortLabel: string;
  tagline: string;
  badgeLabel: string;
}

export const GATEWAY_META: Record<OnlineGatewayCode, GatewayMeta> = {
  sslcommerz: {
    code: 'sslcommerz',
    displayName: 'SSLCOMMERZ (Cards / MFS)',
    shortLabel: 'SSLCOMMERZ',
    tagline: 'Visa, Mastercard, AMEX, bKash, Nagad, Rocket & Internet Banking.',
    badgeLabel: 'Sandbox Ready',
  },
  bkash: {
    code: 'bkash',
    displayName: 'bKash',
    shortLabel: 'bKash',
    tagline: 'Direct bKash Tokenized Checkout with OTP & PIN verification.',
    badgeLabel: 'Sandbox Ready',
  },
  nagad: {
    code: 'nagad',
    displayName: 'Nagad',
    shortLabel: 'Nagad',
    tagline: 'Direct Nagad checkout with encrypted RSA signing.',
    badgeLabel: 'Sandbox Ready',
  },
  aamarpay: {
    code: 'aamarpay',
    displayName: 'aamarPay',
    shortLabel: 'aamarPay',
    tagline: 'Cards, mobile banking & internet banking via aamarPay.',
    badgeLabel: 'Sandbox Ready',
  },
};

export function isOnlineGatewayCode(code: PaymentMethodCode | string): code is OnlineGatewayCode {
  return code === 'sslcommerz' || code === 'bkash' || code === 'nagad' || code === 'aamarpay';
}

export interface CreatePaymentResult {
  ok: true;
  paymentId: string;
  transactionId: string;
  orderId: string;
  orderNumber: string;
  gateway: OnlineGatewayCode;
  environment: 'sandbox' | 'live';
  redirectUrl: string;
  gatewaySessionId: string;
  deduplicated: boolean;
}

export interface CreatePaymentErrorResult {
  ok: false;
  code: string;
  message: string;
  missingEnv?: string[];
  orderId?: string;
  orderNumber?: string;
  paymentId?: string;
  transactionId?: string;
}

export type CreatePaymentOutcome = CreatePaymentResult | CreatePaymentErrorResult;

export interface CustomerPaymentStatus {
  found: boolean;
  paymentId: string | null;
  transactionId: string | null;
  gateway: PaymentMethodCode | null;
  gatewayTransactionId: string | null;
  paymentStatus: PaymentStatus | null;
  amount: number;
  currency: string;
  attemptNumber: number;
  environment: 'sandbox' | 'live';
  failureReason: string | null;
  paidAt: string | null;
  createdAt: string | null;
  orderId: string | null;
  orderNumber: string | null;
  orderStatus: OrderStatus | null;
  orderPaymentStatus: PaymentStatus | null;
  orderTotalAmount: number;
}

export interface PaymentListItem {
  id: string;
  orderId: string;
  orderNumber: string;
  userId: string | null;
  gateway: PaymentMethodCode;
  transactionId: string;
  gatewayTransactionId: string | null;
  amount: number;
  currency: string;
  paymentStatus: PaymentStatus;
  attemptNumber: number;
  environment: string;
  failureReason: string | null;
  paidAt: string | null;
  reconciledAt: string | null;
  createdAt: string;
}

export interface WebhookEventRecord {
  id: string;
  gateway: PaymentMethodCode;
  eventId: string;
  transactionId: string | null;
  signatureValid: boolean | null;
  processingStatus: Enums<'webhook_status_enum'>;
  errorMessage: string | null;
  processedAt: string | null;
  createdAt: string;
  payload: Json;
}

export interface ReconciliationRecord {
  id: string;
  paymentId: string;
  orderId: string;
  gateway: PaymentMethodCode;
  triggerSource: string;
  previousStatus: PaymentStatus;
  resolvedStatus: PaymentStatus;
  gatewayStatusRaw: string | null;
  amountMatched: boolean | null;
  currencyMatched: boolean | null;
  note: string | null;
  createdAt: string;
}

export interface RefundRecord {
  id: string;
  paymentId: string;
  orderId: string;
  amount: number;
  currency: string;
  reason: string;
  status: Enums<'refund_status_enum'>;
  gatewayRefundId: string | null;
  processedAt: string | null;
  createdAt: string;
}

export interface AdminPaymentDetail extends PaymentListItem {
  orderStatus: OrderStatus | null;
  orderTotalAmount: number | null;
  gatewaySessionId: string | null;
  gatewayRedirectUrl: string | null;
  verifiedAt: string | null;
  webhooks: WebhookEventRecord[];
  reconciliations: ReconciliationRecord[];
  refunds: RefundRecord[];
}

export interface AdminPaymentKpis {
  totalTransactions: number;
  paidVolume: number;
  pendingCount: number;
  failedCount: number;
  refundedTotal: number;
}

export interface AdminPaymentQueryParams {
  search?: string;
  gateway?: PaymentMethodCode | 'all';
  status?: PaymentStatus | 'all';
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export interface AdminPaymentListResult {
  items: PaymentListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export function mapPaymentError(error: unknown): string {
  const raw =
    error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message
      : '';
  if (raw.includes('GATEWAY_NOT_CONFIGURED')) {
    return 'Sandbox merchant credentials for this gateway are not configured yet in Supabase Edge Function secrets.';
  }
  if (raw.includes('ORDER_ALREADY_PAID')) {
    return 'This order has already been paid.';
  }
  if (raw.includes('AMOUNT_OR_CURRENCY_MISMATCH')) {
    return 'Payment verification rejected due to an amount or currency mismatch.';
  }
  if (raw.includes('INVALID_PAYMENT_TRANSITION')) {
    return 'That payment status transition is not allowed from the current state.';
  }
  if (raw.includes('REFUND_EXCEEDS_PAYMENT')) {
    return 'Refund amount cannot exceed the remaining paid balance.';
  }
  if (raw.includes('PAYMENT_NOT_REFUNDABLE')) {
    return 'Only paid or partially refunded payments can be refunded.';
  }
  if (raw.includes('FORBIDDEN') || raw.includes('AUTHENTICATION_REQUIRED')) {
    return 'You do not have permission for this payment action. Please sign in again.';
  }
  if (raw.toLowerCase().includes('network') || raw.toLowerCase().includes('failed to fetch')) {
    return 'Network connection error while reaching the payment service. Please try again.';
  }
  return 'Could not complete the payment request right now. Please try again.';
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

async function callEdgeFunction(
  functionName: 'create-payment' | 'verify-payment' | 'reconcile-payments',
  body: Record<string, unknown>
): Promise<{ status: number; ok: boolean; data: Record<string, unknown> }> {
  const client = requireSupabase();
  const { data: sessionData } = await client.auth.getSession();
  const token = sessionData.session?.access_token;
  if (!token) {
    return { status: 401, ok: false, data: { error: 'AUTHENTICATION_REQUIRED' } };
  }

  if (!supabaseEnv) {
    return { status: 503, ok: false, data: { error: 'SUPABASE_NOT_CONFIGURED' } };
  }

  const res = await fetch(
    `${supabaseEnv.VITE_SUPABASE_URL.replace(/\/+$/, '')}/functions/v1/${functionName}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseEnv.VITE_SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    }
  );

  const data = asRecord(await res.json().catch(() => ({})));
  return { status: res.status, ok: res.ok, data };
}

export async function invokeCreatePayment(
  orderId: string,
  gateway: OnlineGatewayCode,
  idempotencyKey: string
): Promise<CreatePaymentOutcome> {
  try {
    const res = await callEdgeFunction('create-payment', { orderId, gateway, idempotencyKey });
    if (!res.ok || typeof res.data.redirectUrl !== 'string') {
      return {
        ok: false,
        code: typeof res.data.error === 'string' ? res.data.error : 'GATEWAY_INIT_FAILED',
        message:
          typeof res.data.message === 'string'
            ? res.data.message
            : 'Could not initialize payment with the gateway.',
        missingEnv: Array.isArray(res.data.missingEnv)
          ? res.data.missingEnv.filter((v): v is string => typeof v === 'string')
          : undefined,
        orderId: typeof res.data.orderId === 'string' ? res.data.orderId : orderId,
        orderNumber: typeof res.data.orderNumber === 'string' ? res.data.orderNumber : undefined,
        paymentId: typeof res.data.paymentId === 'string' ? res.data.paymentId : undefined,
        transactionId:
          typeof res.data.transactionId === 'string' ? res.data.transactionId : undefined,
      };
    }

    return {
      ok: true,
      paymentId: String(res.data.paymentId ?? ''),
      transactionId: String(res.data.transactionId ?? ''),
      orderId: String(res.data.orderId ?? orderId),
      orderNumber: String(res.data.orderNumber ?? ''),
      gateway,
      environment: res.data.environment === 'live' ? 'live' : 'sandbox',
      redirectUrl: res.data.redirectUrl,
      gatewaySessionId: String(res.data.gatewaySessionId ?? ''),
      deduplicated: Boolean(res.data.deduplicated),
    };
  } catch (err) {
    return {
      ok: false,
      code: 'NETWORK_ERROR',
      message: mapPaymentError(err),
      orderId,
    };
  }
}

export async function invokeVerifyPayment(payload: {
  paymentId?: string;
  transactionId?: string;
  orderId?: string;
  valId?: string;
  paymentRefId?: string;
  paymentID?: string;
}): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  return callEdgeFunction('verify-payment', payload);
}

export async function fetchCustomerPaymentStatus(params: {
  transactionId?: string | null;
  orderId?: string | null;
}): Promise<CustomerPaymentStatus> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('get_customer_payment_status', {
    p_transaction_id: params.transactionId?.trim() || undefined,
    p_order_id: params.orderId?.trim() || undefined,
  });
  if (error) throw error;
  const rec = asRecord(data);
  if (!rec.found) {
    return {
      found: false,
      paymentId: null,
      transactionId: null,
      gateway: null,
      gatewayTransactionId: null,
      paymentStatus: null,
      amount: 0,
      currency: 'BDT',
      attemptNumber: 0,
      environment: 'sandbox',
      failureReason: null,
      paidAt: null,
      createdAt: null,
      orderId: null,
      orderNumber: null,
      orderStatus: null,
      orderPaymentStatus: null,
      orderTotalAmount: 0,
    };
  }

  return {
    found: true,
    paymentId: typeof rec.payment_id === 'string' ? rec.payment_id : null,
    transactionId: typeof rec.transaction_id === 'string' ? rec.transaction_id : null,
    gateway: typeof rec.gateway === 'string' ? (rec.gateway as PaymentMethodCode) : null,
    gatewayTransactionId:
      typeof rec.gateway_transaction_id === 'string' ? rec.gateway_transaction_id : null,
    paymentStatus:
      typeof rec.payment_status === 'string' ? (rec.payment_status as PaymentStatus) : null,
    amount: Number(rec.amount ?? 0),
    currency: String(rec.currency ?? 'BDT'),
    attemptNumber: Number(rec.attempt_number ?? 0),
    environment: rec.environment === 'live' ? 'live' : 'sandbox',
    failureReason: typeof rec.failure_reason === 'string' ? rec.failure_reason : null,
    paidAt: typeof rec.paid_at === 'string' ? rec.paid_at : null,
    createdAt: typeof rec.created_at === 'string' ? rec.created_at : null,
    orderId: typeof rec.order_id === 'string' ? rec.order_id : null,
    orderNumber: typeof rec.order_number === 'string' ? rec.order_number : null,
    orderStatus: typeof rec.order_status === 'string' ? (rec.order_status as OrderStatus) : null,
    orderPaymentStatus:
      typeof rec.order_payment_status === 'string'
        ? (rec.order_payment_status as PaymentStatus)
        : null,
    orderTotalAmount: Number(rec.order_total_amount ?? 0),
  };
}

export async function fetchAdminPaymentKpis(): Promise<AdminPaymentKpis> {
  const client = requireSupabase();
  const [paymentsRes, refundsRes] = await Promise.all([
    client.from('payments').select('payment_status, amount'),
    client.from('refunds').select('amount, status'),
  ]);
  if (paymentsRes.error) throw paymentsRes.error;

  const kpis: AdminPaymentKpis = {
    totalTransactions: 0,
    paidVolume: 0,
    pendingCount: 0,
    failedCount: 0,
    refundedTotal: 0,
  };

  for (const row of paymentsRes.data ?? []) {
    kpis.totalTransactions += 1;
    if (row.payment_status === 'paid' || row.payment_status === 'partially_refunded') {
      kpis.paidVolume += Number(row.amount ?? 0);
    } else if (row.payment_status === 'pending' || row.payment_status === 'awaiting_verification') {
      kpis.pendingCount += 1;
    } else if (row.payment_status === 'failed' || row.payment_status === 'cancelled') {
      kpis.failedCount += 1;
    }
  }

  for (const r of refundsRes.data ?? []) {
    if (r.status === 'completed') {
      kpis.refundedTotal += Number(r.amount ?? 0);
    }
  }

  return kpis;
}

export async function fetchAdminPayments(
  params: AdminPaymentQueryParams
): Promise<AdminPaymentListResult> {
  const client = requireSupabase();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, Math.min(50, params.pageSize ?? 12));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  // Explicit columns — NEVER select gateway_response directly (revoked by DB privilege)
  let query = client
    .from('payments')
    .select(
      'id, order_id, user_id, gateway, transaction_id, gateway_transaction_id, amount, currency, payment_status, attempt_number, environment, failure_reason, paid_at, reconciled_at, created_at, orders(order_number)',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false });

  if (params.gateway && params.gateway !== 'all') {
    query = query.eq('gateway', params.gateway);
  }
  if (params.status && params.status !== 'all') {
    query = query.eq('payment_status', params.status);
  }
  if (params.dateFrom) {
    query = query.gte('created_at', `${params.dateFrom}T00:00:00+06:00`);
  }
  if (params.dateTo) {
    query = query.lte('created_at', `${params.dateTo}T23:59:59.999+06:00`);
  }
  if (params.search && params.search.trim()) {
    const clean = params.search.trim().replace(/[,%()]/g, '');
    query = query.or(`transaction_id.ilike.%${clean}%,gateway_transaction_id.ilike.%${clean}%`);
  }

  const { data, error, count } = await query.range(from, to);
  if (error) throw error;

  const total = count ?? 0;
  return {
    items: (data ?? []).map((row) => {
      const orderRef = Array.isArray(row.orders) ? row.orders[0] : row.orders;
      return {
        id: row.id,
        orderId: row.order_id,
        orderNumber: orderRef?.order_number ?? '—',
        userId: row.user_id,
        gateway: row.gateway,
        transactionId: row.transaction_id,
        gatewayTransactionId: row.gateway_transaction_id,
        amount: Number(row.amount),
        currency: row.currency,
        paymentStatus: row.payment_status,
        attemptNumber: row.attempt_number,
        environment: row.environment,
        failureReason: row.failure_reason,
        paidAt: row.paid_at,
        reconciledAt: row.reconciled_at,
        createdAt: row.created_at,
      };
    }),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function fetchAdminPaymentDetail(
  paymentId: string
): Promise<AdminPaymentDetail | null> {
  const client = requireSupabase();
  const { data: row, error } = await client
    .from('payments')
    .select(
      'id, order_id, user_id, gateway, transaction_id, gateway_transaction_id, gateway_session_id, gateway_redirect_url, amount, currency, payment_status, attempt_number, environment, failure_reason, verified_at, paid_at, reconciled_at, created_at, orders(order_number, order_status, total_amount)'
    )
    .eq('id', paymentId)
    .maybeSingle();

  if (error) throw error;
  if (!row) return null;

  const [webhooksRes, reconRes, refundsRes] = await Promise.all([
    client
      .from('payment_webhook_events')
      .select(
        'id, gateway, event_id, transaction_id, signature_valid, processing_status, error_message, processed_at, created_at, payload'
      )
      .or(`payment_id.eq.${paymentId},transaction_id.eq.${row.transaction_id}`)
      .order('created_at', { ascending: false }),
    client
      .from('payment_reconciliations')
      .select(
        'id, payment_id, order_id, gateway, trigger_source, previous_status, resolved_status, gateway_status_raw, amount_matched, currency_matched, note, created_at'
      )
      .eq('payment_id', paymentId)
      .order('created_at', { ascending: false }),
    client
      .from('refunds')
      .select(
        'id, payment_id, order_id, amount, currency, reason, status, gateway_refund_id, processed_at, created_at'
      )
      .eq('payment_id', paymentId)
      .order('created_at', { ascending: false }),
  ]);

  const orderRef = Array.isArray(row.orders) ? row.orders[0] : row.orders;

  return {
    id: row.id,
    orderId: row.order_id,
    orderNumber: orderRef?.order_number ?? '—',
    orderStatus: orderRef?.order_status ?? null,
    orderTotalAmount: orderRef?.total_amount !== undefined ? Number(orderRef.total_amount) : null,
    userId: row.user_id,
    gateway: row.gateway,
    transactionId: row.transaction_id,
    gatewayTransactionId: row.gateway_transaction_id,
    gatewaySessionId: row.gateway_session_id,
    gatewayRedirectUrl: row.gateway_redirect_url,
    amount: Number(row.amount),
    currency: row.currency,
    paymentStatus: row.payment_status,
    attemptNumber: row.attempt_number,
    environment: row.environment,
    failureReason: row.failure_reason,
    verifiedAt: row.verified_at,
    paidAt: row.paid_at,
    reconciledAt: row.reconciled_at,
    createdAt: row.created_at,
    webhooks: (webhooksRes.data ?? []).map((w) => ({
      id: w.id,
      gateway: w.gateway,
      eventId: w.event_id,
      transactionId: w.transaction_id,
      signatureValid: w.signature_valid,
      processingStatus: w.processing_status,
      errorMessage: w.error_message,
      processedAt: w.processed_at,
      createdAt: w.created_at,
      payload: w.payload,
    })),
    reconciliations: (reconRes.data ?? []).map((r) => ({
      id: r.id,
      paymentId: r.payment_id,
      orderId: r.order_id,
      gateway: r.gateway,
      triggerSource: r.trigger_source,
      previousStatus: r.previous_status,
      resolvedStatus: r.resolved_status,
      gatewayStatusRaw: r.gateway_status_raw,
      amountMatched: r.amount_matched,
      currencyMatched: r.currency_matched,
      note: r.note,
      createdAt: r.created_at,
    })),
    refunds: (refundsRes.data ?? []).map((rf) => ({
      id: rf.id,
      paymentId: rf.payment_id,
      orderId: rf.order_id,
      amount: Number(rf.amount),
      currency: rf.currency,
      reason: rf.reason,
      status: rf.status,
      gatewayRefundId: rf.gateway_refund_id,
      processedAt: rf.processed_at,
      createdAt: rf.created_at,
    })),
  };
}

export async function fetchRedactedGatewayResponse(paymentId: string): Promise<Json | null> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('get_admin_payment_gateway_response', {
    p_payment_id: paymentId,
  });
  if (error) throw error;
  return data;
}

export async function invokeReconcilePayments(
  paymentId?: string
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  return callEdgeFunction('reconcile-payments', paymentId ? { paymentId } : { limit: 15 });
}

export async function recordAdminRefund(input: {
  paymentId: string;
  amount: number;
  reason: string;
  gatewayRefundId?: string;
}): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('admin_record_refund', {
    p_payment_id: input.paymentId,
    p_amount: input.amount,
    p_reason: input.reason.trim(),
    p_gateway_refund_id: input.gatewayRefundId?.trim() || undefined,
  });
  if (error) throw error;
}
