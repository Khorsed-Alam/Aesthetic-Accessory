export function buildCorsHeaders(origin?: string | null): Record<string, string> {
  const allowedOrigin = origin && origin.length > 0 ? origin : '*';
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-webhook-secret',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    Vary: 'Origin',
  };
}

export function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  origin?: string | null
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...buildCorsHeaders(origin),
      'Content-Type': 'application/json',
    },
  });
}

export function redirectResponse(url: string, status = 303): Response {
  return new Response(null, {
    status,
    headers: {
      Location: url,
      'Cache-Control': 'no-store',
    },
  });
}
