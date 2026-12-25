import {
  GATEWAY_META,
  invokeCreatePayment,
  type CreatePaymentOutcome,
} from '@/services/payments/payment.service';

export const sslcommerzMeta = GATEWAY_META.sslcommerz;

export function initiateSslcommerzPayment(
  orderId: string,
  idempotencyKey: string
): Promise<CreatePaymentOutcome> {
  return invokeCreatePayment(orderId, 'sslcommerz', idempotencyKey);
}
