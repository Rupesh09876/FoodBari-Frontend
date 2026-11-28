import { apiClient } from './apiClient.js';

/**
 * Generates a RFC4122 v4 UUID string for checkout idempotency.
 * Uses native Web Crypto if available, falling back to Math.random.
 *
 * @returns {string} UUID v4 string
 */
export function generateUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Service for multi-restaurant atomic checkout and order tracking.
 * Strictly adheres to backend V2.5 order endpoints and Zod schemas.
 */
export const orderService = {
  /**
   * Submits an atomic multi-restaurant checkout request.
   * Conforms strictly to backend `checkoutSchema` and `checkoutItemSchema`.
   *
   * @param {Object} input
   * @param {string} input.addressId - UUID of the customer's delivery address
   * @param {Array<{ menuItemId?: string, itemId?: string, id?: string, quantity: number }>} input.items - Cart items
   * @param {string|null} [input.customerNotes] - Optional notes (max 500 characters)
   * @param {string} [idempotencyKey] - Optional UUID key. If not provided, a fresh UUID v4 is generated.
   * @returns {Promise<{ order: Object, message: string, isReplay: boolean, idempotencyKey: string }>}
   */
  async checkout({ addressId, items, customerNotes = null }, idempotencyKey = null) {
    if (!addressId) {
      throw new Error('A delivery address is required for checkout.');
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      throw new Error('Cart must contain at least one item.');
    }

    const key = idempotencyKey || generateUUID();

    // Map and deduplicate cart items by menu_item_id to satisfy backend schema
    const combinedItemsMap = new Map();
    for (const item of items) {
      const menuItemId = item.menuItemId || item.itemId || item.id;
      if (!menuItemId) {
        throw new Error('Each cart item must have a valid menu item ID.');
      }
      const qty = Number(item.quantity) || 1;
      if (qty < 1 || qty > 100) {
        throw new Error(`Quantity for item must be between 1 and 100 (received ${qty}).`);
      }

      if (combinedItemsMap.has(menuItemId)) {
        const existing = combinedItemsMap.get(menuItemId);
        existing.quantity = Math.min(100, existing.quantity + qty);
      } else {
        combinedItemsMap.set(menuItemId, {
          menu_item_id: menuItemId,
          quantity: qty,
          options: [], // Options array must be empty per V2.5 schema
        });
      }
    }

    const formattedItems = Array.from(combinedItemsMap.values());

    const payload = {
      address_id: addressId,
      items: formattedItems,
    };

    if (customerNotes && typeof customerNotes === 'string' && customerNotes.trim()) {
      payload.customer_notes = customerNotes.trim().slice(0, 500);
    } else {
      payload.customer_notes = null;
    }

    const res = await apiClient.post('/orders/checkout', payload, {
      headers: {
        'Idempotency-Key': key,
      },
      includeHeaders: true,
    });

    const isReplay =
      res.headers?.get('x-cache-lookup') === 'HIT-IDEMPOTENT' ||
      res.status === 200 ||
      res.data?.message?.toLowerCase().includes('idempotent');

    return {
      order: res.data?.data?.order,
      message: res.data?.message || 'Order placed successfully',
      isReplay: Boolean(isReplay),
      idempotencyKey: key,
    };
  },

  /**
   * Fetches full authoritative details for a parent order by ID.
   *
   * @param {string} orderId - UUID of the parent order
   * @returns {Promise<Object>} Parent order entity including sub-orders and payment status
   */
  async getOrder(orderId) {
    if (!orderId || typeof orderId !== 'string' || orderId.trim().length === 0) {
      throw new Error('Order ID is required.');
    }

    const response = await apiClient.get(`/orders/${orderId.trim()}`);
    return response.data?.order || response.data?.data?.order || response.order || response.data;
  },

  /**
   * Alias for getOrder(orderId) for backward compatibility.
   */
  async getOrderById(orderId) {
    return this.getOrder(orderId);
  },

  /**
   * Initiates WhatsApp payment coordination for an existing parent order.
   * Advances order status from SUBMITTED_WHATSAPP_PENDING to PAYMENT_PENDING.
   * Strictly relies on backend-generated whatsappUrl.
   *
   * @param {string} orderId - UUID of the parent order
   * @returns {Promise<Object>} Authoritative parent order entity with backend-generated whatsappUrl
   */
  async initiateWhatsApp(orderId) {
    if (!orderId || typeof orderId !== 'string' || orderId.trim().length === 0) {
      throw new Error('Order ID is required.');
    }

    const response = await apiClient.post(`/orders/${orderId.trim()}/initiate-whatsapp`, {});
    return response.data?.order || response.data?.data?.order || response.order || response.data;
  },

  /**
   * Fetches paginated order history for the currently authenticated customer.
   *
   * @param {Object} [params]
   * @param {number} [params.page=1]
   * @param {number} [params.limit=10]
   * @returns {Promise<{ orders: Array, pagination: Object }>}
   */
  async getMyOrders({ page = 1, limit = 10 } = {}) {
    const validPage = Math.max(1, Number(page) || 1);
    const validLimit = Math.min(50, Math.max(1, Number(limit) || 10));

    const response = await apiClient.get('/orders/my-orders', {
      params: { page: validPage, limit: validLimit },
    });
    return response.data?.orders ? response.data : (response.data || response);
  },
};

