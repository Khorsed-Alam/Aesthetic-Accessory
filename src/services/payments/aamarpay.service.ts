import {
  GATEWAY_META,
  invokeCreatePayment,
  type CreatePaymentOutcome,
} from '@/services/payments/payment.service';

export const aamarpayMeta = GATEWAY_META.aamarpay;

export function initiateAamarpayPayment(
  orderId: string,
  idempotencyKey: string
): Promise<CreatePaymentOutcome> {
  return invokeCreatePayment(orderId, 'aamarpay', idempotencyKey);
}
