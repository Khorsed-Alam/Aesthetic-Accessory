import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { buildCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { initAamarpayPayment } from '../_shared/gateways/aamarpay.ts';
import { initBkashPayment } from '../_shared/gateways/bkash.ts';
import { initNagadPayment } from '../_shared/gateways/nagad.ts';
import { initSslcommerzPayment } from '../_shared/gateways/sslcommerz.ts';
import {
  GatewayConfigError,
  isOnlineGateway,
  type GatewayInitInput,
  type GatewayInitResult,
} from '../_shared/gateways/types.ts';
import { redactGatewayPayload } from '../_shared/redaction.ts';
import {
  createServiceClient,
  getAuthenticatedUser,
  getSiteUrl,
  getWebhookBaseUrl,
} from '../_shared/supabase.ts';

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
      orderId?: string;
      gateway?: string;
      idempotencyKey?: string;
    };

    const orderId = (body.orderId ?? '').trim();
    const gateway = (body.gateway ?? '').trim().toLowerCase();
    const idempotencyKey = (body.idempotencyKey ?? '').trim();

    if (!orderId || !isOnlineGateway(gateway) || !idempotencyKey) {
      return jsonResponse(
        {
          error: 'INVALID_REQUEST',
          message: 'orderId, valid online gateway (sslcommerz|bkash|nagad|aamarpay), and idempotencyKey are required.',
        },
        400,
        origin
      );
    }

    const serviceClient = createServiceClient();

    // Load order + shipping address snapshot to verify ownership & supply gateway fields
    const { data: order, error: orderErr } = await serviceClient
      .from('orders')
      .select('id, order_number, user_id, total_amount, currency, order_status, payment_status')
      .eq('id', orderId)
      .maybeSingle();

    if (orderErr || !order || order.user_id !== user.id) {
      return jsonResponse({ error: 'ORDER_NOT_FOUND' }, 404, origin);
    }

    if (order.payment_status === 'paid') {
      return jsonResponse({ error: 'ORDER_ALREADY_PAID', message: 'This order is already paid.' }, 409, origin);
    }

    const { data: attemptData, error: attemptErr } = await serviceClient.rpc('record_payment_attempt', {
      p_order_id: order.id,
      p_user_id: user.id,
      p_gateway: gateway,
      p_idempotency_key: idempotencyKey,
      p_environment: 'sandbox',
    });

    if (attemptErr || !attemptData) {
      return jsonResponse(
        { error: 'PAYMENT_ATTEMPT_FAILED', message: attemptErr?.message ?? 'Could not create payment attempt.' },
        400,
        origin
      );
    }

    const attempt = attemptData as {
      payment_id: string;
      transaction_id: string;
      attempt_number: number;
      amount: number;
      currency: string;
      deduplicated: boolean;
    };

    const { data: address } = await serviceClient
      .from('order_addresses')
      .select('full_name, phone, email, address_line, city, district, postal_code, country')
      .eq('order_id', order.id)
      .eq('address_type', 'shipping')
      .maybeSingle();

    const initInput: GatewayInitInput = {
      paymentId: attempt.payment_id,
      transactionId: attempt.transaction_id,
      orderId: order.id,
      orderNumber: order.order_number,
      amount: Number(attempt.amount),
      currency: attempt.currency,
      customer: {
        name: address?.full_name || 'Aesthetic Accessory Customer',
        email: address?.email || user.email || 'customer@aestheticaccessory.example',
        phone: address?.phone || '01700000000',
        address: address?.address_line || 'Dhaka, Bangladesh',
        city: address?.city || 'Dhaka',
        district: address?.district || 'Dhaka',
        postcode: address?.postal_code || '1205',
        country: address?.country || 'Bangladesh',
      },
      webhookBaseUrl: getWebhookBaseUrl(),
      siteUrl: getSiteUrl(),
    };

    let initResult: GatewayInitResult;
    try {
      if (gateway === 'sslcommerz') {
        initResult = await initSslcommerzPayment(initInput);
      } else if (gateway === 'bkash') {
        initResult = await initBkashPayment(initInput);
      } else if (gateway === 'nagad') {
        initResult = await initNagadPayment(initInput);
      } else {
        initResult = await initAamarpayPayment(initInput);
      }
    } catch (err) {
      if (err instanceof GatewayConfigError) {
        await serviceClient
          .from('payments')
          .update({
            failure_reason: `GATEWAY_NOT_CONFIGURED:${err.missingEnv.join(',')}`,
          })
          .eq('id', attempt.payment_id);

        return jsonResponse(
          {
            error: 'GATEWAY_NOT_CONFIGURED',
            gateway,
            missingEnv: err.missingEnv,
            orderId: order.id,
            orderNumber: order.order_number,
            paymentId: attempt.payment_id,
            transactionId: attempt.transaction_id,
            message: err.message,
          },
          503,
          origin
        );
      }

      const msg = err instanceof Error ? err.message : 'GATEWAY_INIT_FAILED';
      await serviceClient
        .from('payments')
        .update({ failure_reason: msg.slice(0, 300) })
        .eq('id', attempt.payment_id);

      return jsonResponse(
        {
          error: 'GATEWAY_INIT_FAILED',
          gateway,
          orderId: order.id,
          paymentId: attempt.payment_id,
          transactionId: attempt.transaction_id,
          message: 'Could not connect to the payment gateway sandbox. Please try again or choose Cash on Delivery.',
        },
        502,
        origin
      );
    }

    await serviceClient
      .from('payments')
      .update({
        gateway_session_id: initResult.gatewaySessionId,
        gateway_redirect_url: initResult.redirectUrl,
        environment: initResult.environment,
        failure_reason: null,
        gateway_response: redactGatewayPayload(initResult.rawResponse),
      })
      .eq('id', attempt.payment_id);

    return jsonResponse(
      {
        paymentId: attempt.payment_id,
        transactionId: attempt.transaction_id,
        orderId: order.id,
        orderNumber: order.order_number,
        gateway,
        environment: initResult.environment,
        redirectUrl: initResult.redirectUrl,
        gatewaySessionId: initResult.gatewaySessionId,
        deduplicated: attempt.deduplicated,
      },
      200,
      origin
    );
  } catch (err) {
    console.error('create-payment error:', err instanceof Error ? err.message : 'unknown');
    return jsonResponse({ error: 'INTERNAL_ERROR' }, 500, origin);
  }
});
