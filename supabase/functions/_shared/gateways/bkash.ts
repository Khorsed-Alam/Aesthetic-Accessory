import { getEnv } from '../supabase.ts';
import {
  GatewayConfigError,
  type GatewayInitInput,
  type GatewayInitResult,
  type GatewayVerifyResult,
} from './types.ts';

function getBkashConfig() {
  const appKey = getEnv('BKASH_APP_KEY');
  const appSecret = getEnv('BKASH_APP_SECRET');
  const username = getEnv('BKASH_USERNAME');
  const password = getEnv('BKASH_PASSWORD');
  const baseUrl = (
    getEnv('BKASH_BASE_URL') || 'https://tokenized.sandbox.bka.sh/v1.2.0-beta'
  ).replace(/\/+$/, '');

  const missing: string[] = [];
  if (!appKey) missing.push('BKASH_APP_KEY');
  if (!appSecret) missing.push('BKASH_APP_SECRET');
  if (!username) missing.push('BKASH_USERNAME');
  if (!password) missing.push('BKASH_PASSWORD');
  if (missing.length > 0) {
    throw new GatewayConfigError('bkash', missing);
  }

  const isLive = baseUrl.includes('tokenized.pay.bka.sh');
  return {
    appKey,
    appSecret,
    username,
    password,
    baseUrl,
    environment: isLive ? ('live' as const) : ('sandbox' as const),
  };
}

export function isBkashConfigured(): boolean {
  return Boolean(
    getEnv('BKASH_APP_KEY') &&
      getEnv('BKASH_APP_SECRET') &&
      getEnv('BKASH_USERNAME') &&
      getEnv('BKASH_PASSWORD')
  );
}

async function grantBkashToken(cfg: ReturnType<typeof getBkashConfig>): Promise<string> {
  const res = await fetch(`${cfg.baseUrl}/tokenized/checkout/token/grant`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      username: cfg.username,
      password: cfg.password,
    },
    body: JSON.stringify({
      app_key: cfg.appKey,
      app_secret: cfg.appSecret,
    }),
  });
  const data = (await res.json()) as Record<string, unknown>;
  const token = typeof data.id_token === 'string' ? data.id_token : '';
  if (!res.ok || !token) {
    throw new Error(`BKASH_TOKEN_FAILED:${String(data.statusMessage || res.statusText)}`);
  }
  return token;
}

export async function initBkashPayment(input: GatewayInitInput): Promise<GatewayInitResult> {
  const cfg = getBkashConfig();
  const idToken = await grantBkashToken(cfg);
  const callbackURL = `${input.webhookBaseUrl}?gateway=bkash&mode=return&tran_id=${encodeURIComponent(input.transactionId)}`;

  const res = await fetch(`${cfg.baseUrl}/tokenized/checkout/create`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      authorization: idToken,
      'x-app-key': cfg.appKey,
    },
    body: JSON.stringify({
      mode: '0011',
      payerReference: input.customer.phone,
      callbackURL,
      amount: input.amount.toFixed(2),
      currency: input.currency,
      intent: 'sale',
      merchantInvoiceNumber: input.transactionId,
    }),
  });

  const data = (await res.json()) as Record<string, unknown>;
  const redirectUrl = typeof data.bkashURL === 'string' ? data.bkashURL : '';
  const paymentId = typeof data.paymentID === 'string' ? data.paymentID : '';

  if (!res.ok || !redirectUrl || !paymentId) {
    throw new Error(`BKASH_INIT_FAILED:${String(data.statusMessage || res.statusText)}`);
  }

  return {
    redirectUrl,
    gatewaySessionId: paymentId,
    environment: cfg.environment,
    rawResponse: data,
  };
}

export async function verifyBkashPayment(params: {
  paymentId: string;
  executeFirst?: boolean;
}): Promise<GatewayVerifyResult> {
  const cfg = getBkashConfig();
  if (!params.paymentId) {
    return {
      resolvedStatus: 'awaiting_verification',
      gatewayTransactionId: null,
      verifiedAmount: null,
      verifiedCurrency: null,
      failureReason: 'Missing bKash paymentID',
      rawResponse: {},
    };
  }

  const idToken = await grantBkashToken(cfg);
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    authorization: idToken,
    'x-app-key': cfg.appKey,
  };

  let data: Record<string, unknown> = {};
  if (params.executeFirst) {
    const execRes = await fetch(`${cfg.baseUrl}/tokenized/checkout/execute`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ paymentID: params.paymentId }),
    });
    data = (await execRes.json()) as Record<string, unknown>;
  }

  // Always confirm with authoritative query endpoint if execute didn't complete cleanly
  if (String(data.transactionStatus ?? '') !== 'Completed') {
    const qRes = await fetch(`${cfg.baseUrl}/tokenized/checkout/payment/query`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ paymentID: params.paymentId }),
    });
    data = (await qRes.json()) as Record<string, unknown>;
  }

  const txStatus = String(data.transactionStatus ?? '');
  const trxID = typeof data.trxID === 'string' ? data.trxID : null;
  const amount = Number(data.amount ?? NaN);
  const currency = String(data.currency ?? 'BDT').toUpperCase();

  if (txStatus === 'Completed' && trxID) {
    return {
      resolvedStatus: 'paid',
      gatewayTransactionId: trxID,
      verifiedAmount: Number.isFinite(amount) ? amount : null,
      verifiedCurrency: currency,
      failureReason: null,
      rawResponse: data,
    };
  }

  if (txStatus === 'Cancelled') {
    return {
      resolvedStatus: 'cancelled',
      gatewayTransactionId: trxID,
      verifiedAmount: Number.isFinite(amount) ? amount : null,
      verifiedCurrency: currency,
      failureReason: 'Cancelled on bKash',
      rawResponse: data,
    };
  }

  if (txStatus === 'Initiated') {
    return {
      resolvedStatus: 'awaiting_verification',
      gatewayTransactionId: trxID,
      verifiedAmount: Number.isFinite(amount) ? amount : null,
      verifiedCurrency: currency,
      failureReason: 'Payment initiated but not yet completed on bKash',
      rawResponse: data,
    };
  }

  return {
    resolvedStatus: 'failed',
    gatewayTransactionId: trxID,
    verifiedAmount: Number.isFinite(amount) ? amount : null,
    verifiedCurrency: currency,
    failureReason: String(data.statusMessage || `bKash status: ${txStatus || 'UNKNOWN'}`),
    rawResponse: data,
  };
}
