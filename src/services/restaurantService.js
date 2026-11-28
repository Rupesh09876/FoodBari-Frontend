import { apiClient } from './apiClient.js';

/**
 * Service for public restaurant discovery, details, categories, and menu items.
 * All endpoints in this service are public and do not require authentication.
 */
export const restaurantService = {
  /**
   * Fetches public active restaurants with optional pagination, search, and district filter.
   * Conforms strictly to backend `restaurantQuerySchema`.
   *
   * @param {Object} [params]
   * @param {number} [params.page=1]
   * @param {number} [params.limit=20]
   * @param {string} [params.search]
   * @param {string} [params.district]
   * @returns {Promise<{ restaurants: Array, pagination: Object }>}
   */
  async getRestaurants({ page = 1, limit = 20, search, district } = {}) {
    const query = new URLSearchParams();
    if (page) query.set('page', String(page));
    if (limit) query.set('limit', String(limit));
    if (search && search.trim()) query.set('search', search.trim());
    if (district && district.trim()) query.set('district', district.trim());

    const queryString = query.toString();
    const endpoint = `/restaurants${queryString ? `?${queryString}` : ''}`;
    const response = await apiClient.get(endpoint);
    return response.data;
  },

  /**
   * Fetches single restaurant profile by slug.
   *
   * @param {string} slug
   * @returns {Promise<Object>} The restaurant entity
   */
  async getRestaurantBySlug(slug) {
    if (!slug) {
      throw new Error('Restaurant slug is required');
    }
    const cleanSlug = encodeURIComponent(slug.toLowerCase().trim());
    const response = await apiClient.get(`/restaurants/${cleanSlug}`);
    return response.data.restaurant;
  },

  /**
   * Fetches active categories for a restaurant by slug.
   *
   * @param {string} slug
   * @returns {Promise<{ restaurant: Object, categories: Array }>}
   */
  async getRestaurantCategories(slug) {
    if (!slug) {
      throw new Error('Restaurant slug is required');
    }
    const cleanSlug = encodeURIComponent(slug.toLowerCase().trim());
    const response = await apiClient.get(`/restaurants/${cleanSlug}/categories`);
    return response.data;
  },

  /**
   * Fetches available menu items for a restaurant by slug with optional category or search filters.
   *
   * @param {string} slug
   * @param {Object} [params]
   * @param {string} [params.categoryId]
   * @param {string} [params.search]
   * @returns {Promise<{ restaurant: Object, menuItems: Array }>}
   */
  async getRestaurantMenuItems(slug, { categoryId, search } = {}) {
    if (!slug) {
      throw new Error('Restaurant slug is required');
    }
    const cleanSlug = encodeURIComponent(slug.toLowerCase().trim());
    const query = new URLSearchParams();
    if (categoryId) query.set('categoryId', categoryId);
    if (search && search.trim()) query.set('search', search.trim());

    const queryString = query.toString();
    const endpoint = `/restaurants/${cleanSlug}/menu-items${queryString ? `?${queryString}` : ''}`;
    const response = await apiClient.get(endpoint);
    return response.data;
  },
};
