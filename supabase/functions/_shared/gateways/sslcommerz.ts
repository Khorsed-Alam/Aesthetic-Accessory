import { getEnv } from '../supabase.ts';
import {
  GatewayConfigError,
  type GatewayInitInput,
  type GatewayInitResult,
  type GatewayVerifyResult,
} from './types.ts';

function getSslcommerzConfig() {
  const storeId = getEnv('SSLCOMMERZ_STORE_ID');
  const storePassword = getEnv('SSLCOMMERZ_STORE_PASSWORD');
  const isLive = getEnv('SSLCOMMERZ_IS_LIVE').toLowerCase() === 'true';

  const missing: string[] = [];
  if (!storeId) missing.push('SSLCOMMERZ_STORE_ID');
  if (!storePassword) missing.push('SSLCOMMERZ_STORE_PASSWORD');
  if (missing.length > 0) {
    throw new GatewayConfigError('sslcommerz', missing);
  }

  return {
    storeId,
    storePassword,
    isLive,
    environment: isLive ? ('live' as const) : ('sandbox' as const),
    baseUrl: isLive ? 'https://securepay.sslcommerz.com' : 'https://sandbox.sslcommerz.com',
  };
}

export function isSslcommerzConfigured(): boolean {
  return Boolean(getEnv('SSLCOMMERZ_STORE_ID') && getEnv('SSLCOMMERZ_STORE_PASSWORD'));
}

export async function initSslcommerzPayment(input: GatewayInitInput): Promise<GatewayInitResult> {
  const cfg = getSslcommerzConfig();
  const baseCb = `${input.webhookBaseUrl}?gateway=sslcommerz`;

  const body = new URLSearchParams({
    store_id: cfg.storeId,
    store_passwd: cfg.storePassword,
    total_amount: input.amount.toFixed(2),
    currency: input.currency,
    tran_id: input.transactionId,
    success_url: `${baseCb}&mode=return&outcome=success`,
    fail_url: `${baseCb}&mode=return&outcome=failed`,
    cancel_url: `${baseCb}&mode=return&outcome=cancelled`,
    ipn_url: `${baseCb}&mode=ipn`,
    shipping_method: 'Courier',
    product_name: `Order ${input.orderNumber}`,
    product_category: 'Fashion Accessories',
    product_profile: 'physical-goods',
    cus_name: input.customer.name,
    cus_email: input.customer.email,
    cus_add1: input.customer.address,
    cus_city: input.customer.city,
    cus_state: input.customer.district,
    cus_postcode: input.customer.postcode || '1205',
    cus_country: input.customer.country || 'Bangladesh',
    cus_phone: input.customer.phone,
    ship_name: input.customer.name,
    ship_add1: input.customer.address,
    ship_city: input.customer.city,
    ship_state: input.customer.district,
    ship_postcode: input.customer.postcode || '1205',
    ship_country: input.customer.country || 'Bangladesh',
    value_a: input.orderId,
    value_b: input.paymentId,
  });

  const res = await fetch(`${cfg.baseUrl}/gwprocess/v4/api.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  const data = (await res.json()) as Record<string, unknown>;
  const redirectUrl = typeof data.GatewayPageURL === 'string' ? data.GatewayPageURL : '';
  const sessionKey = typeof data.sessionkey === 'string' ? data.sessionkey : input.transactionId;

  if (!res.ok || data.status !== 'SUCCESS' || !redirectUrl) {
    throw new Error(
      `SSLCOMMERZ_INIT_FAILED:${String(data.failedreason || res.statusText || 'Unknown error')}`
    );
  }

  return {
    redirectUrl,
    gatewaySessionId: sessionKey,
    environment: cfg.environment,
    rawResponse: data,
  };
}

export async function verifySslcommerzPayment(params: {
  valId: string;
  expectedTransactionId: string;
}): Promise<GatewayVerifyResult> {
  const cfg = getSslcommerzConfig();
  if (!params.valId) {
    return {
      resolvedStatus: 'awaiting_verification',
      gatewayTransactionId: null,
      verifiedAmount: null,
      verifiedCurrency: null,
      failureReason: 'Missing SSLCOMMERZ val_id',
      rawResponse: {},
    };
  }

  const query = new URLSearchParams({
    val_id: params.valId,
    store_id: cfg.storeId,
    store_passwd: cfg.storePassword,
    v: '1',
    format: 'json',
  });

  const res = await fetch(`${cfg.baseUrl}/validator/api/validationserverAPI.php?${query.toString()}`);
  const data = (await res.json()) as Record<string, unknown>;

  const status = String(data.status ?? '').toUpperCase();
  const tranId = String(data.tran_id ?? '');
  const amount = Number(data.amount ?? NaN);
  const currency = String(data.currency ?? '').toUpperCase();
  const bankTranId = String(data.bank_tran_id || data.val_id || params.valId);

  if (tranId && tranId !== params.expectedTransactionId) {
    return {
      resolvedStatus: 'failed',
      gatewayTransactionId: bankTranId,
      verifiedAmount: Number.isFinite(amount) ? amount : null,
      verifiedCurrency: currency || null,
      failureReason: 'TRANSACTION_ID_MISMATCH',
      rawResponse: data,
    };
  }

  if (status === 'VALID' || status === 'VALIDATED') {
    return {
      resolvedStatus: 'paid',
      gatewayTransactionId: bankTranId,
      verifiedAmount: Number.isFinite(amount) ? amount : null,
      verifiedCurrency: currency || null,
      failureReason: null,
      rawResponse: data,
    };
  }

  if (status === 'CANCELLED') {
    return {
      resolvedStatus: 'cancelled',
      gatewayTransactionId: bankTranId || null,
      verifiedAmount: Number.isFinite(amount) ? amount : null,
      verifiedCurrency: currency || null,
      failureReason: 'Cancelled by customer on SSLCOMMERZ',
      rawResponse: data,
    };
  }

  if (status === 'FAILED' || status === 'INVALID_TRANSACTION') {
    return {
      resolvedStatus: 'failed',
      gatewayTransactionId: bankTranId || null,
      verifiedAmount: Number.isFinite(amount) ? amount : null,
      verifiedCurrency: currency || null,
      failureReason: `SSLCOMMERZ status: ${status}`,
      rawResponse: data,
    };
  }

  return {
    resolvedStatus: 'awaiting_verification',
    gatewayTransactionId: bankTranId || null,
    verifiedAmount: Number.isFinite(amount) ? amount : null,
    verifiedCurrency: currency || null,
    failureReason: `SSLCOMMERZ pending status: ${status || 'UNKNOWN'}`,
    rawResponse: data,
  };
}
