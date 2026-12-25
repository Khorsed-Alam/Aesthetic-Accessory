import { constants, createSign, privateDecrypt, publicEncrypt } from 'node:crypto';
import { getEnv } from '../supabase.ts';
import {
  GatewayConfigError,
  type GatewayInitInput,
  type GatewayInitResult,
  type GatewayVerifyResult,
} from './types.ts';

function normalizePem(raw: string, label: string): string {
  const cleaned = raw.replace(/\\n/g, '\n').trim();
  if (cleaned.includes('-----BEGIN')) return cleaned;
  return `-----BEGIN ${label}-----\n${cleaned}\n-----END ${label}-----`;
}

function getNagadConfig() {
  const merchantId = getEnv('NAGAD_MERCHANT_ID');
  const publicKey = getEnv('NAGAD_PUBLIC_KEY');
  const privateKey = getEnv('NAGAD_PRIVATE_KEY');
  const baseUrl = (
    getEnv('NAGAD_BASE_URL') ||
    'https://sandboxapi.nagad.com.bd/remote-payment-gateway-1.0/api/dfs/check-out'
  ).replace(/\/+$/, '');

  const missing: string[] = [];
  if (!merchantId) missing.push('NAGAD_MERCHANT_ID');
  if (!publicKey) missing.push('NAGAD_PUBLIC_KEY');
  if (!privateKey) missing.push('NAGAD_PRIVATE_KEY');
  if (missing.length > 0) {
    throw new GatewayConfigError('nagad', missing);
  }

  const isLive = baseUrl.includes('api.mynagad.com');
  return {
    merchantId,
    publicKeyPem: normalizePem(publicKey, 'PUBLIC KEY'),
    privateKeyPem: normalizePem(privateKey, 'PRIVATE KEY'),
    baseUrl,
    environment: isLive ? ('live' as const) : ('sandbox' as const),
  };
}

export function isNagadConfigured(): boolean {
  return Boolean(
    getEnv('NAGAD_MERCHANT_ID') && getEnv('NAGAD_PUBLIC_KEY') && getEnv('NAGAD_PRIVATE_KEY')
  );
}

function dhakaTimestamp(): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  return `${pick('year')}${pick('month')}${pick('day')}${pick('hour')}${pick('minute')}${pick('second')}`;
}

function encryptWithPublicKey(payload: string, publicKeyPem: string): string {
  return publicEncrypt(
    { key: publicKeyPem, padding: constants.RSA_PKCS1_PADDING },
    Buffer.from(payload, 'utf8')
  ).toString('base64');
}

function decryptWithPrivateKey(encryptedBase64: string, privateKeyPem: string): string {
  return privateDecrypt(
    { key: privateKeyPem, padding: constants.RSA_PKCS1_PADDING },
    Buffer.from(encryptedBase64, 'base64')
  ).toString('utf8');
}

function signPayload(payload: string, privateKeyPem: string): string {
  const signer = createSign('RSA-SHA256');
  signer.update(payload);
  signer.end();
  return signer.sign(privateKeyPem, 'base64');
}

export async function initNagadPayment(input: GatewayInitInput): Promise<GatewayInitResult> {
  const cfg = getNagadConfig();
  const dateTime = dhakaTimestamp();
  const orderRef = input.transactionId.replace(/[^A-Za-z0-9]/g, '').slice(0, 20);
  const challenge = crypto.randomUUID().replace(/-/g, '').slice(0, 20).toUpperCase();

  const sensitiveInit = JSON.stringify({
    merchantId: cfg.merchantId,
    datetime: dateTime,
    orderId: orderRef,
    challenge,
  });

  const initRes = await fetch(`${cfg.baseUrl}/initialize/${cfg.merchantId}/${orderRef}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-KM-Api-Version': 'v-0.2.0',
      'X-KM-IP-V4': '127.0.0.1',
      'X-KM-Client-Type': 'PC_WEB',
    },
    body: JSON.stringify({
      dateTime,
      sensitiveData: encryptWithPublicKey(sensitiveInit, cfg.publicKeyPem),
      signature: signPayload(sensitiveInit, cfg.privateKeyPem),
    }),
  });

  const initData = (await initRes.json()) as Record<string, unknown>;
  if (!initRes.ok || typeof initData.sensitiveData !== 'string') {
    throw new Error(`NAGAD_INIT_FAILED:${String(initData.message || initRes.statusText)}`);
  }

  const decrypted = JSON.parse(
    decryptWithPrivateKey(initData.sensitiveData, cfg.privateKeyPem)
  ) as { paymentReferenceId?: string; challenge?: string };
  const paymentRefId = decrypted.paymentReferenceId ?? '';
  const serverChallenge = decrypted.challenge ?? '';
  if (!paymentRefId || !serverChallenge) {
    throw new Error('NAGAD_INIT_FAILED:Missing paymentReferenceId or challenge');
  }

  const sensitiveComplete = JSON.stringify({
    merchantId: cfg.merchantId,
    orderId: orderRef,
    currencyCode: '050',
    amount: input.amount.toFixed(2),
    challenge: serverChallenge,
  });

  const callbackURL = `${input.webhookBaseUrl}?gateway=nagad&mode=return&tran_id=${encodeURIComponent(input.transactionId)}`;

  const completeRes = await fetch(`${cfg.baseUrl}/complete/${paymentRefId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-KM-Api-Version': 'v-0.2.0',
      'X-KM-IP-V4': '127.0.0.1',
      'X-KM-Client-Type': 'PC_WEB',
    },
    body: JSON.stringify({
      sensitiveData: encryptWithPublicKey(sensitiveComplete, cfg.publicKeyPem),
      signature: signPayload(sensitiveComplete, cfg.privateKeyPem),
      merchantCallbackURL: callbackURL,
    }),
  });

  const completeData = (await completeRes.json()) as Record<string, unknown>;
  const redirectUrl = typeof completeData.callBackUrl === 'string' ? completeData.callBackUrl : '';
  if (!completeRes.ok || !redirectUrl) {
    throw new Error(`NAGAD_COMPLETE_FAILED:${String(completeData.message || completeRes.statusText)}`);
  }

  return {
    redirectUrl,
    gatewaySessionId: paymentRefId,
    environment: cfg.environment,
    rawResponse: completeData,
  };
}

export async function verifyNagadPayment(paymentRefId: string): Promise<GatewayVerifyResult> {
  const cfg = getNagadConfig();
  if (!paymentRefId) {
    return {
      resolvedStatus: 'awaiting_verification',
      gatewayTransactionId: null,
      verifiedAmount: null,
      verifiedCurrency: null,
      failureReason: 'Missing Nagad payment_ref_id',
      rawResponse: {},
    };
  }

  const res = await fetch(`${cfg.baseUrl}/verify/payment/${encodeURIComponent(paymentRefId)}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-KM-Api-Version': 'v-0.2.0',
      'X-KM-Client-Type': 'PC_WEB',
    },
  });

  const data = (await res.json()) as Record<string, unknown>;
  const status = String(data.status ?? '').toLowerCase();
  const issuerRef =
    typeof data.issuerPaymentRefNo === 'string' && data.issuerPaymentRefNo
      ? data.issuerPaymentRefNo
      : paymentRefId;
  const amount = Number(data.amount ?? NaN);

  if (status === 'success') {
    return {
      resolvedStatus: 'paid',
      gatewayTransactionId: issuerRef,
      verifiedAmount: Number.isFinite(amount) ? amount : null,
      verifiedCurrency: 'BDT',
      failureReason: null,
      rawResponse: data,
    };
  }
  if (status === 'cancelled' || status === 'aborted') {
    return {
      resolvedStatus: 'cancelled',
      gatewayTransactionId: issuerRef,
      verifiedAmount: Number.isFinite(amount) ? amount : null,
      verifiedCurrency: 'BDT',
      failureReason: `Nagad status: ${String(data.status)}`,
      rawResponse: data,
    };
  }
  if (status === 'initiated' || status === 'pending') {
    return {
      resolvedStatus: 'awaiting_verification',
      gatewayTransactionId: issuerRef,
      verifiedAmount: Number.isFinite(amount) ? amount : null,
      verifiedCurrency: 'BDT',
      failureReason: `Nagad pending status: ${String(data.status)}`,
      rawResponse: data,
    };
  }

  return {
    resolvedStatus: 'failed',
    gatewayTransactionId: issuerRef,
    verifiedAmount: Number.isFinite(amount) ? amount : null,
    verifiedCurrency: 'BDT',
    failureReason: String(data.message || `Nagad status: ${String(data.status ?? 'UNKNOWN')}`),
    rawResponse: data,
  };
}
