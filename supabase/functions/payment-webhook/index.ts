import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { jsonResponse, redirectResponse } from '../_shared/cors.ts';
import { verifyAamarpayPayment } from '../_shared/gateways/aamarpay.ts';
import { verifyBkashPayment } from '../_shared/gateways/bkash.ts';
import { verifyNagadPayment } from '../_shared/gateways/nagad.ts';
import { verifySslcommerzPayment } from '../_shared/gateways/sslcommerz.ts';
import {
  GatewayConfigError,
  isOnlineGateway,
  timingSafeEqualHex,
  type GatewayVerifyResult,
} from '../_shared/gateways/types.ts';
import { redactGatewayPayload, redactHeaders } from '../_shared/redaction.ts';
import { createServiceClient, getEnv, getSiteUrl } from '../_shared/supabase.ts';

async function parsePayload(req: Request, url: URL): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const [k, v] of url.searchParams.entries()) {
    out[k] = v;
  }

  if (req.method === 'POST') {
    const contentType = (req.headers.get('content-type') ?? '').toLowerCase();
    if (contentType.includes('application/json')) {
      const json = (await req.json().catch(() => ({}))) as Record<string, unknown>;
      for (const [k, v] of Object.entries(json)) {
        if (v !== undefined && v !== null) out[k] = String(v);
      }
    } else if (
      contentType.includes('application/x-www-form-urlencoded') ||
      contentType.includes('multipart/form-data')
    ) {
      const fd = await req.formData().catch(() => null);
      if (fd) {
        for (const [k, v] of fd.entries()) {
          out[k] = String(v);
        }
      }
    }
  }
  return out;
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return jsonResponse({ error: 'METHOD_NOT_ALLOWED' }, 405);
  }

  const url = new URL(req.url);
  const gateway = (url.searchParams.get('gateway') ?? '').trim().toLowerCase();
  const mode = (url.searchParams.get('mode') ?? 'ipn').trim().toLowerCase();
  const outcomeHint = (url.searchParams.get('outcome') ?? '').trim().toLowerCase();
  const siteUrl = getSiteUrl();

  if (!isOnlineGateway(gateway)) {
    return jsonResponse({ error: 'INVALID_GATEWAY' }, 400);
  }

  const serviceClient = createServiceClient();
  const payload = await parsePayload(req, url);

  // Resolve webhook secret verification when provided for IPN callbacks
  const configuredSecret = getEnv('PAYMENT_WEBHOOK_SECRET');
  const providedSecret = req.headers.get('x-webhook-secret') ?? '';
  const hasSecretHeader = providedSecret.length > 0;
  let secretCheckPassed: boolean | null = null;
  if (mode === 'ipn' && configuredSecret && hasSecretHeader) {
    secretCheckPassed = await timingSafeEqualHex(configuredSecret, providedSecret);
    if (!secretCheckPassed) {
      const badEventId =
        payload.event_id || payload.val_id || payload.paymentID || `invalid-${Date.now()}`;
      await serviceClient.from('payment_webhook_events').insert({
        gateway,
        event_id: badEventId,
        transaction_id: payload.tran_id || payload.mer_txnid || null,
        payload: redactGatewayPayload(payload),
        http_headers_redacted: redactHeaders(req.headers),
        signature_valid: false,
        processing_status: 'failed',
        error_message: 'INVALID_WEBHOOK_SIGNATURE',
        processed_at: new Date().toISOString(),
      });
      return jsonResponse({ error: 'INVALID_WEBHOOK_SIGNATURE' }, 401);
    }
  }

  const tranId =
    payload.tran_id ||
    payload.mer_txnid ||
    payload.merchantInvoiceNumber ||
    '';
  const sessionRef = payload.paymentID || payload.payment_ref_id || payload.val_id || '';
  const eventId =
    payload.event_id ||
    (gateway === 'sslcommerz' && payload.val_id
      ? `ssl-${payload.val_id}-${mode}`
      : gateway === 'bkash' && payload.paymentID
        ? `bkash-${payload.paymentID}-${payload.status ?? mode}`
        : gateway === 'nagad' && payload.payment_ref_id
          ? `nagad-${payload.payment_ref_id}-${payload.status ?? mode}`
          : gateway === 'aamarpay' && tranId
            ? `aamarpay-${tranId}-${payload.pg_txnid ?? payload.pay_status ?? mode}`
            : `${gateway}-${tranId || 'unknown'}-${mode}-${outcomeHint || 'evt'}`);

  // Lookup payment record strictly in DB
  let payment: {
    id: string;
    order_id: string;
    transaction_id: string;
    gateway_session_id: string | null;
    payment_status: string;
  } | null = null;

  if (tranId) {
    const { data } = await serviceClient
      .from('payments')
      .select('id, order_id, transaction_id, gateway_session_id, payment_status')
      .eq('transaction_id', tranId)
      .maybeSingle();
    payment = data;
  }
  if (!payment && sessionRef) {
    const { data } = await serviceClient
      .from('payments')
      .select('id, order_id, transaction_id, gateway_session_id, payment_status')
      .eq('gateway_session_id', sessionRef)
      .maybeSingle();
    payment = data;
  }

  // Insert idempotent webhook event log
  const { data: evtRow, error: evtErr } = await serviceClient
    .from('payment_webhook_events')
    .insert({
      gateway,
      event_id: eventId,
      transaction_id: payment?.transaction_id ?? (tranId || null),
      payment_id: payment?.id ?? null,
      order_id: payment?.order_id ?? null,
      payload: redactGatewayPayload(payload),
      http_headers_redacted: redactHeaders(req.headers),
      signature_valid: secretCheckPassed,
      processing_status: 'received',
    })
    .select('id')
    .single();

  if (evtErr && evtErr.code === '23505') {
    if (mode === 'return') {
      const qs = new URLSearchParams();
      if (payment?.transaction_id || tranId) qs.set('tran_id', payment?.transaction_id || tranId);
      if (payment?.order_id) qs.set('order_id', payment.order_id);
      return redirectResponse(`${siteUrl}/payment/pending?${qs.toString()}`);
    }
    return jsonResponse({ received: true, duplicate: true, eventId }, 200);
  }

  const webhookId = evtRow?.id ?? null;

  if (!payment) {
    if (webhookId) {
      await serviceClient
        .from('payment_webhook_events')
        .update({
          processing_status: 'ignored',
          error_message: 'PAYMENT_NOT_FOUND',
          processed_at: new Date().toISOString(),
        })
        .eq('id', webhookId);
    }
    if (mode === 'return') {
      return redirectResponse(`${siteUrl}/payment/failed`);
    }
    return jsonResponse({ received: true, ignored: true, reason: 'PAYMENT_NOT_FOUND' }, 200);
  }

  const qs = new URLSearchParams({
    tran_id: payment.transaction_id,
    order_id: payment.order_id,
  });

  // Never trust outcomeHint alone for 'paid'! If user explicitly cancelled/failed on return, still verify or mark non-paid safely.
  if (mode === 'return' && (outcomeHint === 'cancelled' || payload.status === 'cancel' || payload.status === 'CANCELLED')) {
    await serviceClient.rpc('finalize_verified_payment', {
      p_payment_id: payment.id,
      p_target_status: 'cancelled',
      p_gateway_transaction_id: null,
      p_verified_amount: null,
      p_verified_currency: null,
      p_gateway_response: redactGatewayPayload(payload),
      p_failure_reason: 'Customer cancelled payment on gateway',
      p_trigger_source: 'customer_return',
      p_actor_id: null,
    });
    if (webhookId) {
      await serviceClient
        .from('payment_webhook_events')
        .update({
          processing_status: 'processed',
          signature_valid: true,
          processed_at: new Date().toISOString(),
        })
        .eq('id', webhookId);
    }
    return redirectResponse(`${siteUrl}/payment/cancelled?${qs.toString()}`);
  }

  // Authoritative server-to-server verification against gateway API
  let verifyResult: GatewayVerifyResult;
  try {
    if (gateway === 'sslcommerz') {
      verifyResult = await verifySslcommerzPayment({
        valId: payload.val_id ?? '',
        expectedTransactionId: payment.transaction_id,
      });
    } else if (gateway === 'bkash') {
      verifyResult = await verifyBkashPayment({
        paymentId: payload.paymentID || payment.gateway_session_id || '',
        executeFirst: mode === 'return' && payload.status === 'success',
      });
    } else if (gateway === 'nagad') {
      verifyResult = await verifyNagadPayment(
        payload.payment_ref_id || payment.gateway_session_id || ''
      );
    } else {
      verifyResult = await verifyAamarpayPayment(payment.transaction_id);
    }
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'VERIFY_EXCEPTION';
    const isCfgErr = err instanceof GatewayConfigError;
    if (webhookId) {
      await serviceClient
        .from('payment_webhook_events')
        .update({
          signature_valid: false,
          processing_status: 'failed',
          error_message: errMsg.slice(0, 300),
          processed_at: new Date().toISOString(),
        })
        .eq('id', webhookId);
    }
    if (mode === 'return') {
      return redirectResponse(`${siteUrl}/payment/pending?${qs.toString()}`);
    }
    return jsonResponse(
      {
        received: true,
        verified: false,
        error: isCfgErr ? 'GATEWAY_NOT_CONFIGURED' : 'GATEWAY_VERIFY_FAILED',
      },
      isCfgErr ? 503 : 502
    );
  }

  const { data: finalized } = await serviceClient.rpc('finalize_verified_payment', {
    p_payment_id: payment.id,
    p_target_status: verifyResult.resolvedStatus,
    p_gateway_transaction_id: verifyResult.gatewayTransactionId,
    p_verified_amount: verifyResult.verifiedAmount,
    p_verified_currency: verifyResult.verifiedCurrency,
    p_gateway_response: redactGatewayPayload(verifyResult.rawResponse),
    p_failure_reason: verifyResult.failureReason,
    p_trigger_source: mode === 'return' ? 'customer_return' : 'webhook',
    p_actor_id: null,
  });

  const finalStatus = String(
    (finalized as Record<string, unknown> | null)?.payment_status ?? verifyResult.resolvedStatus
  );

  if (webhookId) {
    await serviceClient
      .from('payment_webhook_events')
      .update({
        signature_valid: finalStatus === 'paid',
        processing_status: 'processed',
        processed_at: new Date().toISOString(),
      })
      .eq('id', webhookId);
  }

  if (mode === 'return') {
    const dest =
      finalStatus === 'paid'
        ? 'success'
        : finalStatus === 'cancelled'
          ? 'cancelled'
          : finalStatus === 'failed'
            ? 'failed'
            : 'pending';
    return redirectResponse(`${siteUrl}/payment/${dest}?${qs.toString()}`);
  }

  return jsonResponse({ received: true, eventId, result: finalized }, 200);
});
