import {
  GATEWAY_META,
  invokeCreatePayment,
  type CreatePaymentOutcome,
} from '@/services/payments/payment.service';

export const bkashMeta = GATEWAY_META.bkash;

export function initiateBkashPayment(
  orderId: string,
  idempotencyKey: string
): Promise<CreatePaymentOutcome> {
  return invokeCreatePayment(orderId, 'bkash', idempotencyKey);
}
