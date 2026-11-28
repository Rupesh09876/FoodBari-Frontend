import { apiClient } from './apiClient.js';

/**
 * Service for Admin Refund Lifecycle Management.
 * Authoritative Backend Authority: FoodBari V2.5 admin.refund.routes.ts
 */
export const adminRefundService = {
  /**
   * Lists refund requests with optional filters and server-side pagination.
   */
  async listRefunds({ status, paymentId, parentOrderId, page = 1, limit = 10 } = {}) {
    const params = {
      page: Math.max(1, parseInt(page, 10) || 1),
      limit: Math.min(50, Math.max(1, parseInt(limit, 10) || 10)),
    };

    if (status) params.status = status;
    if (paymentId) params.payment_id = paymentId;
    if (parentOrderId) params.parent_order_id = parentOrderId;

    const response = await apiClient.get('/admin/refunds', { params });
    return response.data;
  },

  /**
   * Retrieves single refund request details with associated payment and parent order context.
   */
  async getRefundById(refundId) {
    if (!refundId) throw new Error('Refund ID is required');
    const response = await apiClient.get(`/admin/refunds/${refundId}`);
    return response.data?.refund;
  },

  /**
   * Transitions refund from PENDING to PROCESSING.
   */
  async processRefund(refundId) {
    if (!refundId) throw new Error('Refund ID is required');
    const response = await apiClient.post(`/admin/refunds/${refundId}/process`);
    return response.data?.refund;
  },

  /**
   * Completes a refund in PROCESSING status: creates immutable REFUND transaction.
   * Payload strictly validated against completeRefundSchema.
   */
  async completeRefund(refundId, { refundMethod, refundReference, notes = null }) {
    if (!refundId) throw new Error('Refund ID is required');
    if (!refundMethod) throw new Error('Refund method is required');
    if (!refundReference || !refundReference.trim()) {
      throw new Error('Refund reference is required');
    }

    const payload = {
      refund_method: refundMethod,
      refund_reference: refundReference.trim(),
    };

    if (notes && notes.trim()) {
      payload.notes = notes.trim();
    }

    const response = await apiClient.post(`/admin/refunds/${refundId}/complete`, payload);
    return response.data?.refund;
  },

  /**
   * Marks refund as FAILED and releases commitments.
   */
  async failRefund(refundId, { failureReason }) {
    if (!refundId) throw new Error('Refund ID is required');
    if (!failureReason || !failureReason.trim()) {
      throw new Error('Failure reason is required');
    }

    const response = await apiClient.post(`/admin/refunds/${refundId}/fail`, {
      failure_reason: failureReason.trim(),
    });
    return response.data?.refund;
  },

  /**
   * Retries a FAILED refund: FAILED -> PROCESSING.
   */
  async retryRefund(refundId) {
    if (!refundId) throw new Error('Refund ID is required');
    const response = await apiClient.post(`/admin/refunds/${refundId}/retry`);
    return response.data?.refund;
  },

  /**
   * Cancels a FAILED refund and archives it.
   */
  async cancelRefund(refundId, { cancellationReason }) {
    if (!refundId) throw new Error('Refund ID is required');
    if (!cancellationReason || !cancellationReason.trim()) {
      throw new Error('Cancellation reason is required');
    }

    const response = await apiClient.post(`/admin/refunds/${refundId}/cancel`, {
      cancellation_reason: cancellationReason.trim(),
    });
    return response.data?.refund;
  },
};
