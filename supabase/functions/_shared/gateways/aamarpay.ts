import { getEnv } from '../supabase.ts';
import {
  GatewayConfigError,
  type GatewayInitInput,
  type GatewayInitResult,
  type GatewayVerifyResult,
} from './types.ts';

function getAamarpayConfig() {
  const storeId = getEnv('AAMARPAY_STORE_ID');
  const signatureKey = getEnv('AAMARPAY_SIGNATURE_KEY');
  const isLive = getEnv('AAMARPAY_IS_LIVE').toLowerCase() === 'true';

  const missing: string[] = [];
  if (!storeId) missing.push('AAMARPAY_STORE_ID');
  if (!signatureKey) missing.push('AAMARPAY_SIGNATURE_KEY');
  if (missing.length > 0) {
    throw new GatewayConfigError('aamarpay', missing);
  }

  return {
    storeId,
    signatureKey,
    isLive,
    environment: isLive ? ('live' as const) : ('sandbox' as const),
    baseUrl: isLive ? 'https://secure.aamarpay.com' : 'https://sandbox.aamarpay.com',
  };
}

export function isAamarpayConfigured(): boolean {
  return Boolean(getEnv('AAMARPAY_STORE_ID') && getEnv('AAMARPAY_SIGNATURE_KEY'));
}

export async function initAamarpayPayment(input: GatewayInitInput): Promise<GatewayInitResult> {
  const cfg = getAamarpayConfig();
  const baseCb = `${input.webhookBaseUrl}?gateway=aamarpay&mode=return&tran_id=${encodeURIComponent(input.transactionId)}`;

  const res = await fetch(`${cfg.baseUrl}/jsonpost.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      store_id: cfg.storeId,
      signature_key: cfg.signatureKey,
      tran_id: input.transactionId,
      success_url: `${baseCb}&outcome=success`,
      fail_url: `${baseCb}&outcome=failed`,
      cancel_url: `${baseCb}&outcome=cancelled`,
      amount: input.amount.toFixed(2),
      currency: input.currency,
      desc: `Aesthetic Accessory Order ${input.orderNumber}`,
      cus_name: input.customer.name,
      cus_email: input.customer.email,
      cus_add1: input.customer.address,
      cus_add2: input.customer.district,
      cus_city: input.customer.city,
      cus_state: input.customer.district,
      cus_postcode: input.customer.postcode || '1205',
      cus_country: input.customer.country || 'Bangladesh',
      cus_phone: input.customer.phone,
      opt_a: input.orderId,
      opt_b: input.paymentId,
      type: 'json',
    }),
  });

  const data = (await res.json()) as Record<string, unknown>;
  const redirectUrl = typeof data.payment_url === 'string' ? data.payment_url : '';
  if (!res.ok || !redirectUrl) {
    throw new Error(`AAMARPAY_INIT_FAILED:${JSON.stringify(data)}`);
  }

  return {
    redirectUrl,
    gatewaySessionId: input.transactionId,
    environment: cfg.environment,
    rawResponse: data,
  };
}

export async function verifyAamarpayPayment(transactionId: string): Promise<GatewayVerifyResult> {
  const cfg = getAamarpayConfig();
  const query = new URLSearchParams({
    request_id: transactionId,
    store_id: cfg.storeId,
    signature_key: cfg.signatureKey,
    type: 'json',
  });

  const res = await fetch(`${cfg.baseUrl}/api/v1/trxcheck/request.php?${query.toString()}`);
  const data = (await res.json()) as Record<string, unknown>;
  const payStatus = String(data.pay_status ?? '').toLowerCase();
  const pgTxnid = typeof data.pg_txnid === 'string' ? data.pg_txnid : null;
  const amount = Number(data.amount_original ?? data.amount ?? NaN);
  const currency = String(data.currency ?? 'BDT').toUpperCase();

  if (payStatus === 'successful' && pgTxnid) {
    return {
      resolvedStatus: 'paid',
      gatewayTransactionId: pgTxnid,
      verifiedAmount: Number.isFinite(amount) ? amount : null,
      verifiedCurrency: currency,
      failureReason: null,
      rawResponse: data,
    };
  }
  if (payStatus === 'cancel' || payStatus === 'cancelled') {
    return {
      resolvedStatus: 'cancelled',
      gatewayTransactionId: pgTxnid,
      verifiedAmount: Number.isFinite(amount) ? amount : null,
      verifiedCurrency: currency,
      failureReason: 'Cancelled on aamarPay',
      rawResponse: data,
    };
  }
  if (payStatus === 'pending' || payStatus === 'initiated') {
    return {
      resolvedStatus: 'awaiting_verification',
      gatewayTransactionId: pgTxnid,
      verifiedAmount: Number.isFinite(amount) ? amount : null,
      verifiedCurrency: currency,
      failureReason: `aamarPay status: ${String(data.pay_status)}`,
      rawResponse: data,
    };
  }

  return {
    resolvedStatus: 'failed',
    gatewayTransactionId: pgTxnid,
    verifiedAmount: Number.isFinite(amount) ? amount : null,
    verifiedCurrency: currency,
    failureReason: `aamarPay status: ${String(data.pay_status ?? 'UNKNOWN')}`,
    rawResponse: data,
  };
}
