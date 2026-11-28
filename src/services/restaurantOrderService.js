import { apiClient } from './apiClient.js';

/**
 * Service for Restaurant Sub-Order Operations & Kitchen Workflow Transitions.
 * Authoritative Backend Authority: FoodBari V2.5 restaurant.order.routes.ts
 */
export const restaurantOrderService = {
  /**
   * Retrieves paginated sub-orders for the authenticated restaurant tenant.
   * Supports server-side pagination, status filtering, and sorting.
   */
  async getSubOrders(params = {}) {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page);
    if (params.limit) query.append('limit', params.limit);
    if (params.status) query.append('status', params.status);
    if (params.sort) query.append('sort', params.sort);

    const queryString = query.toString();
    const url = `/restaurant/sub-orders${queryString ? `?${queryString}` : ''}`;
    const response = await apiClient.get(url);
    return response.data; // { subOrders: [...], pagination: { total, page, limit, totalPages } }
  },

  /**
   * Retrieves single sub-order details with items, amounts, and tenant context.
   * Scoped to the authenticated restaurant tenant or platform ADMIN.
   */
  async getSubOrderById(subOrderId) {
    if (!subOrderId || !subOrderId.trim()) {
      throw new Error('Valid sub-order ID is required');
    }
    const response = await apiClient.get(`/restaurant/sub-orders/${subOrderId.trim()}`);
    return response.data?.subOrder;
  },

  /**
   * Transitions sub-order state according to V2.5 rules:
   * - FORWARDED_TO_RESTAURANT -> ACCEPTED
   * - FORWARDED_TO_RESTAURANT -> REJECTED (reason required)
   * - ACCEPTED -> PREPARING
   * - PREPARING -> READY_FOR_DELIVERY
   * - READY_FOR_DELIVERY -> OUT_FOR_DELIVERY
   * - OUT_FOR_DELIVERY -> DELIVERED
   * - ACCEPTED / PREPARING -> CANCELLED (emergency cancel, reason required)
   */
  async updateSubOrderStatus(subOrderId, { status, reason = null }) {
    if (!subOrderId || !subOrderId.trim()) {
      throw new Error('Valid sub-order ID is required');
    }
    if (!status) {
      throw new Error('Target sub-order status is required');
    }

    const payload = { status };
    if (reason && reason.trim()) {
      payload.reason = reason.trim();
    }

    const response = await apiClient.patch(
      `/restaurant/sub-orders/${subOrderId.trim()}/status`,
      payload
    );
    return response.data?.subOrder;
  },
};

