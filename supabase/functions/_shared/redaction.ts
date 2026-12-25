const SENSITIVE_KEYS = new Set([
  'store_passwd',
  'signature_key',
  'app_secret',
  'password',
  'id_token',
  'refresh_token',
  'private_key',
  'verify_sign',
  'verify_key',
  'access_token',
  'authorization',
  'x-app-key',
  'x-webhook-secret',
  'apikey',
  'secret',
  'api_key',
]);

export function redactGatewayPayload(input: unknown): unknown {
  if (input === null || input === undefined) return input;
  if (Array.isArray(input)) {
    return input.map((item) => redactGatewayPayload(item));
  }
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      const lower = k.toLowerCase();
      if (SENSITIVE_KEYS.has(lower)) {
        out[k] = '[REDACTED]';
      } else if (lower === 'card_no' && typeof v === 'string' && v.length > 4) {
        out[k] = `${'*'.repeat(Math.max(4, v.length - 4))}${v.slice(-4)}`;
      } else {
        out[k] = redactGatewayPayload(v);
      }
    }
    return out;
  }
  return input;
}

export function redactHeaders(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  const keep = [
    'content-type',
    'user-agent',
    'x-forwarded-for',
    'x-webhook-secret',
    'x-signature',
    'x-km-api-v',
  ];
  for (const key of keep) {
    const val = headers.get(key);
    if (!val) continue;
    out[key] = SENSITIVE_KEYS.has(key) || key.includes('signature') ? '[REDACTED]' : val;
  }
  return out;
}
