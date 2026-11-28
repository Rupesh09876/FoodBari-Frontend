import { apiClient } from './apiClient.js';

/**
 * Service for Restaurant Operational Details, Branding & Image Assets.
 */
export const restaurantProfileService = {
  /**
   * Retrieves restaurant details by ID or queries public list as fallback.
   */
  async getRestaurantById(restaurantId) {
    if (!restaurantId || restaurantId === 'undefined') return null;
    try {
      const response = await apiClient.get(`/restaurant/profile?restaurantId=${encodeURIComponent(restaurantId)}`);
      if (response.data?.restaurant) {
        return response.data.restaurant;
      }
    } catch {
      // Fallback to public catalog
    }
    try {
      const response = await apiClient.get('/restaurants');
      const list = response.data?.restaurants || [];
      return list.find((r) => r.id === restaurantId) || null;
    } catch (err) {
      console.warn('Failed to fetch restaurant profile:', err.message);
      return null;
    }
  },

  /**
   * Retrieves authenticated staff member's assigned restaurant profile.
   */
  async getMyRestaurantProfile() {
    const response = await apiClient.get('/restaurant/profile');
    return response.data?.restaurant;
  },

  /**
   * Updates restaurant metadata (phone, address, delivery settings, etc.).
   */
  async updateProfile(data) {
    const response = await apiClient.patch('/restaurant/profile', data);
    return response.data?.restaurant;
  },

  /**
   * Uploads and updates restaurant logo/profile image.
   * @param {File} file 
   */
  async uploadLogo(file) {
    const formData = new FormData();
    formData.append('logo', file);
    const response = await apiClient.post('/restaurant/profile/logo', formData);
    return response.data?.restaurant;
  },

  /**
   * Removes restaurant logo image.
   */
  async removeLogo() {
    const response = await apiClient.delete('/restaurant/profile/logo');
    return response.data?.restaurant;
  },

  /**
   * Uploads and updates restaurant cover/banner image.
   * @param {File} file 
   */
  async uploadCover(file) {
    const formData = new FormData();
    formData.append('cover', file);
    const response = await apiClient.post('/restaurant/profile/cover', formData);
    return response.data?.restaurant;
  },

  /**
   * Removes restaurant cover image.
   */
  async removeCover() {
    const response = await apiClient.delete('/restaurant/profile/cover');
    return response.data?.restaurant;
  },
};
