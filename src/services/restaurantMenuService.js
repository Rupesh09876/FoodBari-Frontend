import { apiClient } from './apiClient.js';

/**
 * Service for Restaurant Menu and Category Catalog Management.
 * Authoritative Backend Authority: category.routes.ts & menu.routes.ts
 */
export const restaurantMenuService = {
  // =========================================================================
  // CATEGORIES
  // =========================================================================

  /**
   * Retrieves all categories for the authenticated restaurant tenant.
   */
  async getCategories({ includeInactive = false } = {}) {
    const params = includeInactive ? { includeInactive: 'true' } : {};
    const response = await apiClient.get('/restaurant/categories', { params });
    return response.data?.categories || [];
  },

  /**
   * Creates a new menu category for the restaurant.
   */
  async createCategory({ name, displayOrder = 0, isActive = true }) {
    if (!name || !name.trim()) {
      throw new Error('Category name is required');
    }
    const payload = {
      name: name.trim(),
      displayOrder: Number(displayOrder) || 0,
      isActive: Boolean(isActive),
    };
    const response = await apiClient.post('/restaurant/categories', payload);
    return response.data?.category;
  },

  /**
   * Updates an existing menu category.
   */
  async updateCategory(categoryId, { name, displayOrder, isActive }) {
    if (!categoryId) throw new Error('Category ID is required');
    const payload = {};
    if (name !== undefined) payload.name = name.trim();
    if (displayOrder !== undefined) payload.displayOrder = Number(displayOrder);
    if (isActive !== undefined) payload.isActive = Boolean(isActive);

    const response = await apiClient.patch(`/restaurant/categories/${categoryId}`, payload);
    return response.data?.category;
  },

  /**
   * Deletes a menu category.
   */
  async deleteCategory(categoryId) {
    if (!categoryId) throw new Error('Category ID is required');
    const response = await apiClient.delete(`/restaurant/categories/${categoryId}`);
    return response.data;
  },

  // =========================================================================
  // MENU ITEMS
  // =========================================================================

  /**
   * Retrieves all menu items for the authenticated restaurant tenant.
   */
  async getMenuItems({ categoryId, isAvailable, search } = {}) {
    const params = {};
    if (categoryId) params.categoryId = categoryId;
    if (isAvailable !== undefined && isAvailable !== '') {
      params.isAvailable = String(isAvailable);
    }
    if (search && search.trim()) params.search = search.trim();

    const response = await apiClient.get('/restaurant/menu-items', { params });
    return response.data?.menuItems || [];
  },

  /**
   * Creates a new dish/menu item in the restaurant catalog.
   */
  async createMenuItem({ categoryId, name, description = '', price, isAvailable = true }) {
    if (!categoryId) throw new Error('Category is required');
    if (!name || !name.trim()) throw new Error('Dish name is required');
    const numPrice = parseFloat(price);
    if (isNaN(numPrice) || numPrice < 0) throw new Error('Valid non-negative price is required');

    const payload = {
      categoryId,
      name: name.trim(),
      price: numPrice,
      isAvailable: Boolean(isAvailable),
    };
    if (description && description.trim()) {
      payload.description = description.trim();
    }

    const response = await apiClient.post('/restaurant/menu-items', payload);
    return response.data?.menuItem;
  },

  /**
   * Updates an existing menu item.
   */
  async updateMenuItem(itemId, { categoryId, name, description, price, isAvailable }) {
    if (!itemId) throw new Error('Item ID is required');
    const payload = {};
    if (categoryId) payload.categoryId = categoryId;
    if (name !== undefined) payload.name = name.trim();
    if (description !== undefined) {
      payload.description = description ? description.trim() : null;
    }
    if (price !== undefined) {
      const numPrice = parseFloat(price);
      if (isNaN(numPrice) || numPrice < 0) throw new Error('Valid non-negative price is required');
      payload.price = numPrice;
    }
    if (isAvailable !== undefined) payload.isAvailable = Boolean(isAvailable);

    const response = await apiClient.patch(`/restaurant/menu-items/${itemId}`, payload);
    return response.data?.menuItem;
  },

  /**
   * Deletes a menu item from the catalog.
   */
  async deleteMenuItem(itemId) {
    if (!itemId) throw new Error('Item ID is required');
    const response = await apiClient.delete(`/restaurant/menu-items/${itemId}`);
    return response.data;
  },

  /**
   * Uploads and updates the image for a specific menu item.
   * @param {string} itemId 
   * @param {File} file 
   */
  async uploadMenuItemImage(itemId, file) {
    if (!itemId) throw new Error('Item ID is required');
    if (!file) throw new Error('Image file is required');
    const formData = new FormData();
    formData.append('image', file);
    const response = await apiClient.post(`/restaurant/menu-items/${itemId}/image`, formData);
    return response.data?.menuItem;
  },

  /**
   * Removes the image from a specific menu item.
   * @param {string} itemId 
   */
  async removeMenuItemImage(itemId) {
    if (!itemId) throw new Error('Item ID is required');
    const response = await apiClient.delete(`/restaurant/menu-items/${itemId}/image`);
    return response.data?.menuItem;
  },
};

