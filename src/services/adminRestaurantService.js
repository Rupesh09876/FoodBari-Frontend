import { apiClient } from './apiClient.js';

/**
 * Service for Platform Admin Restaurant Operations & Staff Provisioning.
 * Authoritative Backend Authority: FoodBari V2.5 admin.restaurant.routes.ts
 */
export const adminRestaurantService = {
  /**
   * Retrieves all restaurants on the platform (including operational status and metrics).
   */
  async getRestaurants() {
    const response = await apiClient.get('/admin/restaurants');
    return response.data?.restaurants || [];
  },

  /**
   * Retrieves single restaurant details.
   */
  async getRestaurantById(restaurantId) {
    if (!restaurantId) throw new Error('Restaurant ID is required');
    const response = await apiClient.get(`/admin/restaurants/${restaurantId}`);
    return response.data?.restaurant;
  },

  /**
   * Creates a new restaurant on the platform.
   */
  async createRestaurant(data) {
    const response = await apiClient.post('/admin/restaurants', data);
    return response.data?.restaurant;
  },

  /**
   * Updates restaurant metadata, operating info, or active status.
   */
  async updateRestaurant(restaurantId, data) {
    if (!restaurantId) throw new Error('Restaurant ID is required');
    const response = await apiClient.patch(`/admin/restaurants/${restaurantId}`, data);
    return response.data?.restaurant;
  },

  /**
   * Retrieves staff accounts for a restaurant.
   */
  async getStaff(restaurantId) {
    if (!restaurantId) throw new Error('Restaurant ID is required');
    const response = await apiClient.get(`/admin/restaurants/${restaurantId}/staff`);
    return response.data?.staff || [];
  },

  /**
   * Provisions a new RESTAURANT_OWNER or RESTAURANT_MANAGER account.
   */
  async provisionStaff(restaurantId, { email, phone, password, role }) {
    if (!restaurantId) throw new Error('Restaurant ID is required');
    const response = await apiClient.post(`/admin/restaurants/${restaurantId}/staff`, {
      email,
      phone,
      password,
      role,
    });
    return response.data?.user;
  },
};
