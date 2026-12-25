import {
  GATEWAY_META,
  invokeCreatePayment,
  type CreatePaymentOutcome,
} from '@/services/payments/payment.service';

export const nagadMeta = GATEWAY_META.nagad;

export function initiateNagadPayment(
  orderId: string,
  idempotencyKey: string
): Promise<CreatePaymentOutcome> {
  return invokeCreatePayment(orderId, 'nagad', idempotencyKey);
}
