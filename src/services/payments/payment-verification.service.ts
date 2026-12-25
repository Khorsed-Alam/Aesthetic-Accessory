import {
  fetchCustomerPaymentStatus,
  invokeVerifyPayment,
  type CustomerPaymentStatus,
} from '@/services/payments/payment.service';

export interface VerifyAndLoadInput {
  transactionId?: string | null;
  orderId?: string | null;
  valId?: string | null;
  paymentID?: string | null;
  paymentRefId?: string | null;
  attemptVerify?: boolean;
}

/**
 * Authoritative payment verification helper.
 * NEVER trusts URL status paths or query flags — always asks the backend
 * Edge Function (when gateway reference params exist) and reads the final
 * PostgreSQL state via `get_customer_payment_status()`.
 */
export async function verifyAndLoadPaymentStatus(
  input: VerifyAndLoadInput
): Promise<CustomerPaymentStatus> {
  const hasGatewayRef = Boolean(input.valId || input.paymentID || input.paymentRefId);
  if (input.attemptVerify || hasGatewayRef) {
    try {
      await invokeVerifyPayment({
        transactionId: input.transactionId || undefined,
        orderId: input.orderId || undefined,
        valId: input.valId || undefined,
        paymentID: input.paymentID || undefined,
        paymentRefId: input.paymentRefId || undefined,
      });
    } catch {
      // Fall through cleanly to authoritative DB read below
    }
  }

  return fetchCustomerPaymentStatus({
    transactionId: input.transactionId,
    orderId: input.orderId,
  });
}
