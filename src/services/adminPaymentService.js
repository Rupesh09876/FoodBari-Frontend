import { apiClient } from './apiClient.js';

/**
 * Service for Admin Payment Verification and Cash Ledger Operations.
 * Authoritative Backend Authority: FoodBari V2.5 admin.payment.routes.ts
 */
export const adminPaymentService = {
  /**
   * Retrieves pending payments awaiting verification.
   * Backend clamps page >= 1, limit 1..50 (default 10).
   */
  async getPendingPayments({ page = 1, limit = 10 } = {}) {
    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

    const response = await apiClient.get('/admin/payments/pending', {
      params: { page: safePage, limit: safeLimit },
    });
    return response.data;
  },

  /**
   * Retrieves single payment details with immutable ledger transactions,
   * adjustments, and parent order summary context.
   */
  async getPaymentById(paymentId) {
    if (!paymentId) throw new Error('Payment ID is required');
    const response = await apiClient.get(`/admin/payments/${paymentId}`);
    return response.data?.payment;
  },

  /**
   * Records a manually verified payment receipt in the cash ledger.
   * Payload strictly validated against recordReceiptSchema.
   */
  async recordReceipt(paymentId, { amount, paymentMethod, transactionReference, notes = null }) {
    if (!paymentId) throw new Error('Payment ID is required');
    if (!amount || Number(amount) <= 0) throw new Error('Valid receipt amount is required');
    if (!transactionReference || !transactionReference.trim()) {
      throw new Error('Transaction reference is required');
    }

    const payload = {
      amount: typeof amount === 'number' ? amount.toFixed(2) : parseFloat(amount).toFixed(2),
      payment_method: paymentMethod,
      transaction_reference: transactionReference.trim(),
    };

    if (notes && notes.trim()) {
      payload.notes = notes.trim();
    }

    const response = await apiClient.post(`/admin/payments/${paymentId}/receipts`, payload);
    return response.data?.payment;
  },

  /**
   * Records a manual payment reversal in the immutable cash ledger.
   * Payload strictly validated against recordReversalSchema.
   */
  async recordReversal(paymentId, { targetTransactionId, amount, reversalReference, reason }) {
    if (!paymentId) throw new Error('Payment ID is required');
    if (!targetTransactionId) throw new Error('Target transaction ID is required');
    if (!amount || Number(amount) <= 0) throw new Error('Valid reversal amount is required');
    if (!reversalReference || !reversalReference.trim()) {
      throw new Error('Reversal reference is required');
    }
    if (!reason || !reason.trim()) {
      throw new Error('Reversal reason is required');
    }

    const payload = {
      target_transaction_id: targetTransactionId,
      amount: typeof amount === 'number' ? amount.toFixed(2) : parseFloat(amount).toFixed(2),
      reversal_reference: reversalReference.trim(),
      reason: reason.trim(),
    };

    const response = await apiClient.post(`/admin/payments/${paymentId}/reversals`, payload);
    return response.data?.payment;
  },
};
