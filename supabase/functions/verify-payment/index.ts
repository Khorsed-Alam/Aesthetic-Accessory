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

    const body = (await req.json().catch(() => ({}))) as {
      paymentId?: string;
      transactionId?: string;
      orderId?: string;
      valId?: string;
      paymentRefId?: string;
      paymentID?: string;
    };

    const serviceClient = createServiceClient();
    const staff = await isAdminOrStaff(serviceClient, user.id);

    let query = serviceClient
      .from('payments')
      .select('id, order_id, user_id, gateway, transaction_id, gateway_session_id, payment_status, amount, currency')
      .order('attempt_number', { ascending: false })
      .limit(1);

    if (body.paymentId) {
      query = query.eq('id', body.paymentId);
    } else if (body.transactionId) {
      query = query.eq('transaction_id', body.transactionId);
    } else if (body.orderId) {
      query = query.eq('order_id', body.orderId);
    } else {
      return jsonResponse({ error: 'LOOKUP_ID_REQUIRED' }, 400, origin);
    }

    const { data: rows, error: pErr } = await query;
    const payment = rows?.[0];
    if (pErr || !payment || (payment.user_id !== user.id && !staff)) {
      return jsonResponse({ error: 'PAYMENT_NOT_FOUND' }, 404, origin);
    }

    if (payment.payment_status === 'paid' || !isOnlineGateway(payment.gateway)) {
      return jsonResponse(
        {
          paymentId: payment.id,
          orderId: payment.order_id,
          transactionId: payment.transaction_id,
          paymentStatus: payment.payment_status,
          verified: payment.payment_status === 'paid',
          deduplicated: true,
        },
        200,
        origin
      );
    }

    let result: GatewayVerifyResult;
    try {
      if (payment.gateway === 'sslcommerz') {
        result = await verifySslcommerzPayment({
          valId: (body.valId ?? '').trim(),
          expectedTransactionId: payment.transaction_id,
        });
      } else if (payment.gateway === 'bkash') {
        result = await verifyBkashPayment({
          paymentId: (body.paymentID || payment.gateway_session_id || '').trim(),
          executeFirst: false,
        });
      } else if (payment.gateway === 'nagad') {
        result = await verifyNagadPayment(
          (body.paymentRefId || payment.gateway_session_id || '').trim()
        );
      } else {
        result = await verifyAamarpayPayment(payment.transaction_id);
      }
    } catch (err) {
      if (err instanceof GatewayConfigError) {
        return jsonResponse(
          {
            error: 'GATEWAY_NOT_CONFIGURED',
            gateway: payment.gateway,
            missingEnv: err.missingEnv,
            paymentId: payment.id,
            paymentStatus: payment.payment_status,
            verified: false,
            message: err.message,
          },
          503,
          origin
        );
      }
      throw err;
    }

    const { data: finalized, error: finErr } = await serviceClient.rpc('finalize_verified_payment', {
      p_payment_id: payment.id,
      p_target_status: result.resolvedStatus,
      p_gateway_transaction_id: result.gatewayTransactionId,
      p_verified_amount: result.verifiedAmount,
      p_verified_currency: result.verifiedCurrency,
      p_gateway_response: redactGatewayPayload(result.rawResponse),
      p_failure_reason: result.failureReason,
      p_trigger_source: staff ? 'admin_manual' : 'customer_return',
      p_actor_id: user.id,
    });

    if (finErr) {
      return jsonResponse({ error: 'FINALIZE_FAILED', message: finErr.message }, 400, origin);
    }

    return jsonResponse(
      {
        ...(finalized as Record<string, unknown>),
        transactionId: payment.transaction_id,
        gateway: payment.gateway,
      },
      200,
      origin
    );
  } catch (err) {
    console.error('verify-payment error:', err instanceof Error ? err.message : 'unknown');
    return jsonResponse({ error: 'INTERNAL_ERROR' }, 500, origin);
  }
});
