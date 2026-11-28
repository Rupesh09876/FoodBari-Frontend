import { apiClient } from './apiClient.js';

/**
 * Service for Admin Order Management, Forwarding & Sub-order Lifecycle Operations.
 * Authoritative Backend Authority: FoodBari V2.5 admin.order.routes.ts & restaurant.order.routes.ts
 */
export const adminOrderService = {
  /**
   * Forwards eligible pending sub-orders of a verified order to restaurants.
   * Advances parent order status to IN_FULFILLMENT.
   * Fails if payment is not VERIFIED or OVERPAID.
   */
  async forwardOrder(parentOrderId) {
    if (!parentOrderId) throw new Error('Parent order ID is required');
    const response = await apiClient.post(`/admin/orders/${parentOrderId}/forward`);
    return response.data?.order;
  },

  /**
   * Retrieves single sub-order details with items, amounts, and tenant context.
   * Authorized for ADMIN, RESTAURANT_OWNER, and RESTAURANT_MANAGER.
   */
  async getSubOrderById(subOrderId) {
    if (!subOrderId) throw new Error('Sub-order ID is required');
    const response = await apiClient.get(`/restaurant/sub-orders/${subOrderId}`);
    return response.data?.subOrder;
  },

  /**
   * Transitions sub-order status according to V2.5 state rules.
   * Admin is permitted for DELIVERED, CANCELLED (triggers automatic refund request if paid).
   */
  async updateSubOrderStatus(subOrderId, { status, reason = null }) {
    if (!subOrderId) throw new Error('Sub-order ID is required');
    if (!status) throw new Error('Target sub-order status is required');

    const payload = { status };
    if (reason && reason.trim()) {
      payload.reason = reason.trim();
    }

    const response = await apiClient.patch(`/restaurant/sub-orders/${subOrderId}/status`, payload);
    return response.data?.subOrder;
  },
};
