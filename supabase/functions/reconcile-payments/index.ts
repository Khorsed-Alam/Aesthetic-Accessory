import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { verifyAamarpayPayment } from '../_shared/gateways/aamarpay.ts';
import { verifyBkashPayment } from '../_shared/gateways/bkash.ts';
import { verifyNagadPayment } from '../_shared/gateways/nagad.ts';
import { verifySslcommerzPayment } from '../_shared/gateways/sslcommerz.ts';
import {
  GatewayConfigError,
  isOnlineGateway,
  type GatewayVerifyResult,
} from '../_shared/gateways/types.ts';
import { redactGatewayPayload } from '../_shared/redaction.ts';
import { createServiceClient, getAuthenticatedUser, isAdminOrStaff } from '../_shared/supabase.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('Origin');
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: buildCorsHeaders(origin) });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'METHOD_NOT_ALLOWED' }, 405, origin);
  }

  try {
    const user = await getAuthenticatedUser(req);
    if (!user) {
      return jsonResponse({ error: 'AUTHENTICATION_REQUIRED' }, 401, origin);
    }

    const serviceClient = createServiceClient();
    const staff = await isAdminOrStaff(serviceClient, user.id);
    if (!staff) {
      return jsonResponse({ error: 'FORBIDDEN' }, 403, origin);
    }

    const body = (await req.json().catch(() => ({}))) as {
      paymentId?: string;
      limit?: number;
    };

    let query = serviceClient
      .from('payments')
      .select('id, order_id, gateway, transaction_id, gateway_session_id, payment_status')
      .in('gateway', ['sslcommerz', 'bkash', 'nagad', 'aamarpay'])
      .in('payment_status', ['pending', 'awaiting_verification'])
      .order('created_at', { ascending: true })
      .limit(Math.max(1, Math.min(25, Number(body.limit ?? 10))));

    if (body.paymentId) {
      query = serviceClient
        .from('payments')
        .select('id, order_id, gateway, transaction_id, gateway_session_id, payment_status')
        .eq('id', body.paymentId)
        .limit(1);
    }

    const { data: candidates, error: qErr } = await query;
    if (qErr) {
      return jsonResponse({ error: 'QUERY_FAILED', message: qErr.message }, 500, origin);
    }

    const summary: Array<Record<string, unknown>> = [];
    for (const pay of candidates ?? []) {
      if (!isOnlineGateway(pay.gateway)) continue;
      try {
        let res: GatewayVerifyResult;
        if (pay.gateway === 'sslcommerz') {
          res = await verifySslcommerzPayment({
            valId: pay.gateway_session_id ?? '',
            expectedTransactionId: pay.transaction_id,
          });
        } else if (pay.gateway === 'bkash') {
          res = await verifyBkashPayment({
            paymentId: pay.gateway_session_id ?? '',
            executeFirst: false,
          });
        } else if (pay.gateway === 'nagad') {
          res = await verifyNagadPayment(pay.gateway_session_id ?? '');
        } else {
          res = await verifyAamarpayPayment(pay.transaction_id);
        }

        const { data: finalized } = await serviceClient.rpc('finalize_verified_payment', {
          p_payment_id: pay.id,
          p_target_status: res.resolvedStatus,
          p_gateway_transaction_id: res.gatewayTransactionId,
          p_verified_amount: res.verifiedAmount,
          p_verified_currency: res.verifiedCurrency,
          p_gateway_response: redactGatewayPayload(res.rawResponse),
          p_failure_reason: res.failureReason,
          p_trigger_source: 'admin_manual',
          p_actor_id: user.id,
        });

        summary.push({
          paymentId: pay.id,
          transactionId: pay.transaction_id,
          gateway: pay.gateway,
          ok: true,
          result: finalized,
        });
      } catch (err) {
        summary.push({
          paymentId: pay.id,
          transactionId: pay.transaction_id,
          gateway: pay.gateway,
          ok: false,
          error: err instanceof GatewayConfigError ? 'GATEWAY_NOT_CONFIGURED' : 'VERIFY_FAILED',
          message: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }

    return jsonResponse(
      {
        checked: summary.length,
        results: summary,
      },
      200,
      origin
    );
  } catch (err) {
    console.error('reconcile-payments error:', err instanceof Error ? err.message : 'unknown');
    return jsonResponse({ error: 'INTERNAL_ERROR' }, 500, origin);
  }
});
