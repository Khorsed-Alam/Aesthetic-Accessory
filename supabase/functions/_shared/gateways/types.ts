export type OnlineGatewayCode = 'sslcommerz' | 'bkash' | 'nagad' | 'aamarpay';

export interface GatewayCustomerInfo {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  postcode: string;
  country: string;
}

export interface GatewayInitInput {
  paymentId: string;
  transactionId: string;
  orderId: string;
  orderNumber: string;
  amount: number;
  currency: string;
  customer: GatewayCustomerInfo;
  webhookBaseUrl: string;
  siteUrl: string;
}

export interface GatewayInitResult {
  redirectUrl: string;
  gatewaySessionId: string;
  environment: 'sandbox' | 'live';
  rawResponse: Record<string, unknown>;
}

export interface GatewayVerifyResult {
  resolvedStatus: 'paid' | 'failed' | 'cancelled' | 'awaiting_verification';
  gatewayTransactionId: string | null;
  verifiedAmount: number | null;
  verifiedCurrency: string | null;
  failureReason: string | null;
  rawResponse: Record<string, unknown>;
}

export class GatewayConfigError extends Error {
  readonly code = 'GATEWAY_NOT_CONFIGURED';
  readonly gateway: OnlineGatewayCode;
  readonly missingEnv: string[];

  constructor(gateway: OnlineGatewayCode, missingEnv: string[]) {
    super(`Gateway "${gateway}" is missing required Edge Function secrets: ${missingEnv.join(', ')}`);
    this.name = 'GatewayConfigError';
    this.gateway = gateway;
    this.missingEnv = missingEnv;
  }
}

export function isOnlineGateway(code: string): code is OnlineGatewayCode {
  return code === 'sslcommerz' || code === 'bkash' || code === 'nagad' || code === 'aamarpay';
}

export async function timingSafeEqualHex(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}
