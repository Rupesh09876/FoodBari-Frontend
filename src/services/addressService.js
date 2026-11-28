import { apiClient } from './apiClient.js';

/**
 * Service for customer delivery address management.
 * Strictly requires authenticated CUSTOMER session.
 */
export const addressService = {
  /**
   * Fetches all delivery addresses for the authenticated customer.
   * Sorted with default address first.
   *
   * @returns {Promise<Array>} List of address objects
   */
  async getAddresses() {
    const response = await apiClient.get('/addresses');
    return response.data.addresses;
  },

  /**
   * Creates a new delivery address for the authenticated customer.
   * Strictly filters payload to conform with backend `createAddressSchema`.
   *
   * @param {Object} input
   * @param {string} input.addressLine - Street address / house number (min 3, max 500)
   * @param {string} input.district - District name (min 2, max 100)
   * @param {number} input.latitude - Latitude between -90 and 90
   * @param {number} input.longitude - Longitude between -180 and 180
   * @param {string|null} [input.landmark] - Optional landmark (max 255)
   * @param {boolean} [input.isDefault=false] - Whether this address is the default
   * @returns {Promise<Object>} Created address entity
   */
  async createAddress({ addressLine, district, latitude, longitude, landmark, isDefault = false }) {
    const payload = {
      addressLine: addressLine?.trim(),
      district: district?.trim(),
      latitude: Number(latitude),
      longitude: Number(longitude),
      isDefault: Boolean(isDefault),
    };

    if (landmark && landmark.trim()) {
      payload.landmark = landmark.trim();
    } else {
      payload.landmark = null;
    }

    const response = await apiClient.post('/addresses', payload);
    return response.data.address;
  },

  /**
   * Updates an existing delivery address owned by the authenticated customer.
   * Strictly filters payload to conform with backend `updateAddressSchema`.
   *
   * @param {string} id - Address UUID
   * @param {Object} input
   * @param {string} [input.addressLine]
   * @param {string} [input.district]
   * @param {number} [input.latitude]
   * @param {number} [input.longitude]
   * @param {string|null} [input.landmark]
   * @param {boolean} [input.isDefault]
   * @returns {Promise<Object>} Updated address entity
   */
  async updateAddress(id, input) {
    if (!id) {
      throw new Error('Address ID is required');
    }

    const payload = {};
    if (input.addressLine !== undefined) payload.addressLine = input.addressLine.trim();
    if (input.district !== undefined) payload.district = input.district.trim();
    if (input.latitude !== undefined) payload.latitude = Number(input.latitude);
    if (input.longitude !== undefined) payload.longitude = Number(input.longitude);
    if (input.landmark !== undefined) {
      payload.landmark = input.landmark ? input.landmark.trim() : null;
    }
    if (input.isDefault !== undefined) payload.isDefault = Boolean(input.isDefault);

    const response = await apiClient.patch(`/addresses/${encodeURIComponent(id)}`, payload);
    return response.data.address;
  },

  /**
   * Sets an address as the default delivery address.
   *
   * @param {string} id - Address UUID
   * @returns {Promise<Object>} Updated address entity
   */
  async setDefaultAddress(id) {
    return this.updateAddress(id, { isDefault: true });
  },

  /**
   * Deletes a delivery address owned by the authenticated customer.
   *
   * @param {string} id - Address UUID
   * @returns {Promise<void>}
   */
  async deleteAddress(id) {
    if (!id) {
      throw new Error('Address ID is required');
    }
    await apiClient.delete(`/addresses/${encodeURIComponent(id)}`);
  },
};
