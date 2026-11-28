import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { restaurantOrderService } from '../services/restaurantOrderService';
import { restaurantMenuService } from '../services/restaurantMenuService';
import { restaurantProfileService } from '../services/restaurantProfileService';

const RestaurantContext = createContext(null);

export function useRestaurant() {
  const context = useContext(RestaurantContext);
  if (!context) {
    throw new Error('useRestaurant must be used within a RestaurantProvider');
  }
  return context;
}

export function RestaurantProvider({ children }) {
  const { currentUser, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const isRestaurantStaff =
    isAuthenticated &&
    currentUser &&
    (currentUser.role === 'RESTAURANT_OWNER' || currentUser.role === 'RESTAURANT_MANAGER') &&
    Boolean(currentUser.restaurantId);

  // Restaurant Metadata
  const [restaurantProfile, setRestaurantProfile] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);

  // Kitchen Sub-Orders state
  const [kitchenOrders, setKitchenOrders] = useState(() => {
    try {
      const saved =
        localStorage.getItem(`foodbari_kitchen_orders_${currentUser?.restaurantId}`) ||
        localStorage.getItem(`foodbare_kitchen_orders_${currentUser?.restaurantId}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [ordersPagination, setOrdersPagination] = useState({
    total: 0,
    page: 1,
    limit: 50,
    totalPages: 0,
  });

  // Polling lock and timer refs
  const pollingTimerRef = useRef(null);
  const isPollingRef = useRef(false);

  // Categories & Menu Items
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [isLoadingMenu, setIsLoadingMenu] = useState(false);

  // Persist kitchen orders to localStorage for non-authoritative session durability
  useEffect(() => {
    if (currentUser?.restaurantId) {
      try {
        localStorage.setItem(
          `foodbari_kitchen_orders_${currentUser.restaurantId}`,
          JSON.stringify(kitchenOrders)
        );
      } catch (e) {
        // Ignore quota errors
      }
    }
  }, [kitchenOrders, currentUser?.restaurantId]);

  // Load Restaurant Profile
  const loadRestaurantProfile = useCallback(async () => {
    if (!isRestaurantStaff) return;
    setIsLoadingProfile(true);
    try {
      const profile = await restaurantProfileService.getMyRestaurantProfile();
      setRestaurantProfile(profile);
      return profile;
    } catch (err) {
      console.warn('Failed to load restaurant profile:', err.message);
      setRestaurantProfile(null);
    } finally {
      setIsLoadingProfile(false);
    }
  }, [isRestaurantStaff]);

  const updateRestaurantProfile = async (data) => {
    try {
      const updated = await restaurantProfileService.updateProfile(data);
      setRestaurantProfile(updated);
      showToast('Restaurant details updated successfully', 'success');
      return updated;
    } catch (err) {
      showToast(err.message || 'Failed to update details', 'error');
      throw err;
    }
  };

  const uploadLogo = async (file) => {
    try {
      const updated = await restaurantProfileService.uploadLogo(file);
      setRestaurantProfile(updated);
      showToast('Restaurant logo uploaded successfully', 'success');
      return updated;
    } catch (err) {
      showToast(err.message || 'Failed to upload logo', 'error');
      throw err;
    }
  };

  const removeLogo = async () => {
    try {
      const updated = await restaurantProfileService.removeLogo();
      setRestaurantProfile(updated);
      showToast('Restaurant logo removed', 'info');
      return updated;
    } catch (err) {
      showToast(err.message || 'Failed to remove logo', 'error');
      throw err;
    }
  };

  const uploadCover = async (file) => {
    try {
      const updated = await restaurantProfileService.uploadCover(file);
      setRestaurantProfile(updated);
      showToast('Restaurant cover banner uploaded successfully', 'success');
      return updated;
    } catch (err) {
      showToast(err.message || 'Failed to upload cover banner', 'error');
      throw err;
    }
  };

  const removeCover = async () => {
    try {
      const updated = await restaurantProfileService.removeCover();
      setRestaurantProfile(updated);
      showToast('Restaurant cover banner removed', 'info');
      return updated;
    } catch (err) {
      showToast(err.message || 'Failed to remove cover banner', 'error');
      throw err;
    }
  };

  const uploadMenuItemImage = async (itemId, file) => {
    try {
      const updatedItem = await restaurantMenuService.uploadMenuItemImage(itemId, file);
      setMenuItems((prev) =>
        prev.map((item) => (item.id === itemId ? { ...item, ...updatedItem } : item))
      );
      showToast('Dish image uploaded successfully', 'success');
      return updatedItem;
    } catch (err) {
      showToast(err.message || 'Failed to upload dish image', 'error');
      throw err;
    }
  };

  const removeMenuItemImage = async (itemId) => {
    try {
      const updatedItem = await restaurantMenuService.removeMenuItemImage(itemId);
      setMenuItems((prev) =>
        prev.map((item) => (item.id === itemId ? { ...item, ...updatedItem, imageUrl: null } : item))
      );
      showToast('Dish image removed', 'info');
      return updatedItem;
    } catch (err) {
      showToast(err.message || 'Failed to remove dish image', 'error');
      throw err;
    }
  };

  // Load Menu & Categories
  const loadMenuData = useCallback(async () => {
    if (!isRestaurantStaff) return;
    setIsLoadingMenu(true);
    try {
      const [catList, itemList] = await Promise.all([
        restaurantMenuService.getCategories({ includeInactive: true }).catch(() => []),
        restaurantMenuService.getMenuItems().catch(() => []),
      ]);
      setCategories(catList);
      setMenuItems(itemList);
    } catch (err) {
      console.warn('Failed to load restaurant menu data:', err.message);
    } finally {
      setIsLoadingMenu(false);
    }
  }, [isRestaurantStaff]);

  /**
   * Loads real kitchen sub-orders from the authoritative backend listing endpoint.
   * Supports server-side pagination, status filtering, and deduplication.
   */
  const loadKitchenOrders = useCallback(
    async (options = {}) => {
      if (!isRestaurantStaff) return;
      if (options.showLoading !== false) {
        setIsLoadingOrders(true);
      }

      try {
        const params = {
          page: options.page || 1,
          limit: options.limit || 50,
          sort: 'desc',
        };
        if (options.status && options.status !== 'ALL') {
          params.status = options.status;
        }

        const result = await restaurantOrderService.getSubOrders(params);
        const serverOrders = result?.subOrders || [];

        setKitchenOrders((prev) => {
          const map = new Map();
          // Insert server orders first (freshest source of truth)
          serverOrders.forEach((o) => {
            if (o?.id) map.set(o.id, o);
          });

          // For pagination beyond page 1, preserve older records
          if (options.page && options.page > 1) {
            prev.forEach((o) => {
              if (o?.id && !map.has(o.id)) {
                map.set(o.id, o);
              }
            });
          }

          return Array.from(map.values()).sort(
            (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
          );
        });

        if (result?.pagination) {
          setOrdersPagination(result.pagination);
        }
        return result;
      } catch (err) {
        console.warn('Failed to load authoritative kitchen orders:', err.message);
      } finally {
        if (options.showLoading !== false) {
          setIsLoadingOrders(false);
        }
      }
    },
    [isRestaurantStaff]
  );

  useEffect(() => {
    if (isRestaurantStaff) {
      loadRestaurantProfile();
      loadMenuData();
      loadKitchenOrders();
    } else {
      setRestaurantProfile(null);
      setCategories([]);
      setMenuItems([]);
      setKitchenOrders([]);
    }
  }, [isRestaurantStaff, loadRestaurantProfile, loadMenuData, loadKitchenOrders]);

  /**
   * Adds or updates a sub-order in kitchen state.
   */
  const addOrUpdateKitchenOrder = useCallback((subOrder) => {
    if (!subOrder?.id) return;
    setKitchenOrders((prev) => {
      const idx = prev.findIndex((o) => o.id === subOrder.id);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], ...subOrder };
        return next;
      }
      return [subOrder, ...prev];
    });
  }, []);

  /**
   * Fetches sub-order by ID from backend and updates local kitchen state.
   */
  const fetchSubOrder = useCallback(
    async (subOrderId) => {
      if (!isRestaurantStaff || !subOrderId) return null;
      try {
        const order = await restaurantOrderService.getSubOrderById(subOrderId);
        if (order) {
          addOrUpdateKitchenOrder(order);
        }
        return order;
      } catch (err) {
        showToast(err.message || 'Failed to fetch sub-order', 'error');
        throw err;
      }
    },
    [isRestaurantStaff, addOrUpdateKitchenOrder, showToast]
  );

  /**
   * Transitions sub-order status with backend validation and local state synchronization.
   */
  const transitionSubOrderStatus = useCallback(
    async (subOrderId, nextStatus, reason = null) => {
      if (!isRestaurantStaff || !subOrderId) return null;
      try {
        const updated = await restaurantOrderService.updateSubOrderStatus(subOrderId, {
          status: nextStatus,
          reason,
        });
        if (updated) {
          addOrUpdateKitchenOrder(updated);
          showToast(`Order updated to: ${nextStatus}`, 'success');
          // Re-sync server queue in background
          loadKitchenOrders({ showLoading: false });
        }
        return updated;
      } catch (err) {
        showToast(err.message || 'Failed to update order status', 'error');
        throw err;
      }
    },
    [isRestaurantStaff, addOrUpdateKitchenOrder, showToast, loadKitchenOrders]
  );

  // Polling logic for authoritative kitchen sub-orders queue
  const pollActiveOrders = useCallback(async () => {
    if (
      !isRestaurantStaff ||
      isPollingRef.current ||
      typeof document === 'undefined' ||
      document.visibilityState !== 'visible'
    ) {
      return;
    }

    isPollingRef.current = true;
    try {
      await loadKitchenOrders({ showLoading: false, limit: 50 });
    } catch {
      // Ignore network hiccup during background polling
    } finally {
      isPollingRef.current = false;
    }
  }, [isRestaurantStaff, loadKitchenOrders]);

  // Visibility-aware background polling
  useEffect(() => {
    if (!isRestaurantStaff) return;

    const startPolling = () => {
      if (pollingTimerRef.current) clearInterval(pollingTimerRef.current);
      pollingTimerRef.current = setInterval(pollActiveOrders, 15000);
    };

    const stopPolling = () => {
      if (pollingTimerRef.current) {
        clearInterval(pollingTimerRef.current);
        pollingTimerRef.current = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        pollActiveOrders();
        startPolling();
      } else {
        stopPolling();
      }
    };

    startPolling();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isRestaurantStaff, pollActiveOrders]);

  // Derived station counters for fast UI binding
  const stationCounts = {
    incoming: kitchenOrders.filter((o) => o.subOrderStatus === 'FORWARDED_TO_RESTAURANT').length,
    cooking: kitchenOrders.filter(
      (o) => o.subOrderStatus === 'ACCEPTED' || o.subOrderStatus === 'PREPARING'
    ).length,
    ready: kitchenOrders.filter((o) => o.subOrderStatus === 'READY_FOR_DELIVERY').length,
    outForDelivery: kitchenOrders.filter((o) => o.subOrderStatus === 'OUT_FOR_DELIVERY').length,
    completed: kitchenOrders.filter(
      (o) =>
        o.subOrderStatus === 'DELIVERED' ||
        o.subOrderStatus === 'REJECTED' ||
        o.subOrderStatus === 'CANCELLED'
    ).length,
    total: kitchenOrders.length,
  };

  const value = {
    isRestaurantStaff,
    role: currentUser?.role,
    restaurantId: currentUser?.restaurantId,
    restaurantProfile,
    isLoadingProfile,
    kitchenOrders,
    setKitchenOrders,
    isLoadingOrders,
    ordersPagination,
    loadKitchenOrders,
    stationCounts,
    addOrUpdateKitchenOrder,
    fetchSubOrder,
    transitionSubOrderStatus,
    categories,
    menuItems,
    isLoadingMenu,
    loadMenuData,
    loadRestaurantProfile,
    updateRestaurantProfile,
    uploadLogo,
    removeLogo,
    uploadCover,
    removeCover,
    uploadMenuItemImage,
    removeMenuItemImage,
  };

  return <RestaurantContext.Provider value={value}>{children}</RestaurantContext.Provider>;
}

