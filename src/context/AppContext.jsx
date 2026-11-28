import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { 
  DEFAULT_LOCATION 
} from '../data/userMockData';
import { useToast } from './ToastContext';
import { useAuth } from './AuthContext';
import { restaurantService } from '../services/restaurantService';
import { addressService } from '../services/addressService';
import { orderService } from '../services/orderService.js';
import { isAddressWithinDeliveryRadius } from '../utils/locationUtils.js';

export function normalizeRestaurant(r) {
  if (!r) return null;
  const cover = r.coverImageUrl || r.coverImage || r.image || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80';
  const logo = r.logoUrl || r.logo || null;
  return {
    ...r,
    id: r.id || r.slug,
    restaurantId: r.id || r.restaurantId,
    slug: r.slug,
    name: r.name,
    location: r.district ? `${r.addressLine}, ${r.district}` : r.addressLine,
    district: r.district,
    addressLine: r.addressLine,
    cuisine: r.cuisine || 'Multi-Cuisine',
    rating: r.rating ?? 4.8,
    deliveryFee: Number(r.deliveryCharge ?? 0),
    deliveryCharge: Number(r.deliveryCharge ?? 0),
    maxDeliveryRadiusKm: Number(r.maxDeliveryRadiusKm ?? 10),
    deliveryEnabled: r.deliveryEnabled !== false,
    minOrder: r.minOrder ?? 100,
    coordinates: {
      lat: Number(r.latitude ?? 27.7172),
      lng: Number(r.longitude ?? 85.3240),
    },
    latitude: Number(r.latitude ?? 27.7172),
    longitude: Number(r.longitude ?? 85.3240),
    logoUrl: logo,
    logo: logo,
    coverImageUrl: cover,
    coverImage: cover,
    image: cover,
    logoText: r.name ? r.name.substring(0, 16).toUpperCase() : 'RESTAURANT',
    logoBg: 'bg-orange-500 text-white',
    description: r.description || `Specialty food & dining from ${r.name}`,
  };
}

export function formatBackendParentOrder(createdOrder) {
  if (!createdOrder) return null;
  const createdAtDate = createdOrder.createdAt ? new Date(createdOrder.createdAt) : new Date();
  const dateStr = createdAtDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const timeStr = createdAtDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  const addrSnapshot = createdOrder.deliveryAddressSnapshot || {};
  const fullAddr = addrSnapshot.district
    ? `${addrSnapshot.address_line}, ${addrSnapshot.district}`
    : addrSnapshot.address_line || 'Delivery Address';

  const parentStatus = createdOrder.parentOrderStatus || createdOrder.status || 'SUBMITTED_WHATSAPP_PENDING';

  const mappedSubOrders = (createdOrder.subOrders || []).map(so => {
    const rawItems = so.items || so.orderItems || [];
    const mappedItems = rawItems.map(it => {
      const uPrice = Number(it.unitPriceSnapshot ?? it.unitPrice ?? 0);
      const qty = Number(it.quantity || 1);
      const tPrice = Number(it.totalPrice ?? (uPrice * qty));
      const iName = it.itemNameSnapshot || it.name || 'Food Item';
      return {
        id: it.id,
        menuItemId: it.menuItemId,
        itemNameSnapshot: iName,
        name: iName,
        unitPriceSnapshot: uPrice,
        unitPrice: uPrice,
        quantity: qty,
        totalPrice: tPrice,
      };
    });

    const subTotal = Number(so.subtotalAmount ?? so.subtotal ?? 0);
    const delCharge = Number(so.deliveryCharge ?? so.deliveryFee ?? 0);
    const sTotal = Number(so.totalAmount ?? (subTotal + delCharge));
    const sStatus = so.subOrderStatus || so.status || 'PENDING_FORWARD';
    const rName = so.restaurantNameSnapshot || so.restaurantName || 'Restaurant';

    return {
      id: so.id,
      restaurantId: so.restaurantId,
      restaurantNameSnapshot: rName,
      restaurantName: rName,
      subOrderStatus: sStatus,
      status: sStatus,
      subtotalAmount: subTotal,
      subtotal: subTotal,
      deliveryCharge: delCharge,
      deliveryFee: delCharge,
      totalAmount: sTotal,
      createdAt: so.createdAt,
      items: mappedItems,
    };
  });

  const allItems = mappedSubOrders.flatMap(so => so.items || []);
  const itemsSummary = allItems.length > 0
    ? allItems.map(i => `${i.quantity}x ${i.name}`).join(', ')
    : (createdOrder.itemsSummary || 'Order Items');
  const restaurantName = mappedSubOrders.map(so => so.restaurantName).filter(Boolean).join(', ')
    || createdOrder.restaurantName
    || 'FoodBari Kitchen';
  const restaurantImage = createdOrder.restaurantImage
    || (mappedSubOrders[0]?.restaurantImage || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=200&q=80');

  return {
    id: createdOrder.id,
    date: dateStr,
    time: timeStr,
    createdAt: createdOrder.createdAt,
    updatedAt: createdOrder.updatedAt,
    location: fullAddr,
    deliveryAddress: addrSnapshot.landmark ? `${addrSnapshot.landmark}: ${fullAddr}` : fullAddr,
    status: parentStatus,
    parentOrderStatus: parentStatus,
    totalAmount: Number(createdOrder.totalAmount),
    subtotalAmount: Number(createdOrder.subtotalAmount ?? 0),
    deliveryChargeTotal: Number(createdOrder.deliveryChargeTotal ?? 0),
    discountAmount: Number(createdOrder.discountAmount ?? 0),
    deliveryAddressSnapshot: addrSnapshot,
    subOrders: mappedSubOrders,
    restaurantOrders: mappedSubOrders,
    itemsSummary,
    restaurantName,
    restaurantImage,
    payment: createdOrder.payment ? {
      id: createdOrder.payment.id,
      baseExpectedAmount: Number(createdOrder.payment.baseExpectedAmount ?? createdOrder.totalAmount),
      verificationStatus: createdOrder.payment.verificationStatus || 'PENDING',
    } : {
      id: null,
      baseExpectedAmount: Number(createdOrder.totalAmount),
      verificationStatus: 'PENDING',
    },
    whatsappUrl: createdOrder.whatsappUrl || null,
  };
}

export function normalizeAddress(a) {
  if (!a) return null;
  return {
    ...a,
    id: a.id,
    label: a.landmark || `${a.district || 'Delivery'} Location`,
    fullAddress: a.addressLine ? (a.district ? `${a.addressLine}, ${a.district}` : a.addressLine) : 'Delivery Address',
    addressLine: a.addressLine,
    district: a.district,
    landmark: a.landmark || '',
    note: a.landmark || '',
    latitude: Number(a.latitude),
    longitude: Number(a.longitude),
    coordinates: {
      lat: Number(a.latitude),
      lng: Number(a.longitude),
    },
    isDefault: Boolean(a.isDefault),
    icon: (a.landmark || a.addressLine || '').toLowerCase().includes('office') ? 'briefcase' : 'home',
  };
}

const AppContext = createContext();

export function AppProvider({ children }) {
  const { showToast } = useToast();
  const { isAuthenticated, currentUser } = useAuth();

  // Search State
  const [searchQuery, setSearchQuery] = useState('');

  // Location State (User's GPS or Default Location)
  const [userLocation, setUserLocation] = useState(() => {
    try {
      const saved = localStorage.getItem('foodbari_user_location');
      return saved ? JSON.parse(saved) : DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  });

  const [locationPermissionDenied, setLocationPermissionDenied] = useState(false);

  // Attempt browser geolocation on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLoc = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            address: 'Kathmandu, Nepal'
          };
          setUserLocation(newLoc);
          setLocationPermissionDenied(false);
        },
        (error) => {
          console.warn('Geolocation permission denied or error:', error.message);
          setLocationPermissionDenied(true);
        }
      );
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('foodbari_user_location', JSON.stringify(userLocation));
  }, [userLocation]);

  // Restaurants State (Authoritative backend data)
  const [restaurants, setRestaurants] = useState([]);
  const [isLoadingRestaurants, setIsLoadingRestaurants] = useState(true);
  const [restaurantsError, setRestaurantsError] = useState(null);

  const loadRestaurants = useCallback(async () => {
    setIsLoadingRestaurants(true);
    setRestaurantsError(null);
    try {
      const data = await restaurantService.getRestaurants({ limit: 100 });
      const normalized = (data.restaurants || []).map(normalizeRestaurant);
      setRestaurants(normalized);
    } catch (err) {
      console.warn('Failed to load backend restaurants:', err?.message);
      setRestaurantsError(err?.message || 'Failed to load restaurants');
    } finally {
      setIsLoadingRestaurants(false);
    }
  }, []);

  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  // Favorites State (Scoped strictly to Authenticated Customer ID)
  const [favorites, setFavorites] = useState(() => {
    try {
      localStorage.removeItem('foodbari_favorites'); // Purge legacy unscoped mock favorites key
      const savedUser = localStorage.getItem('foodbari_user');
      const parsedUser = savedUser ? JSON.parse(savedUser) : null;
      if (parsedUser?.id) {
        const saved = localStorage.getItem(`foodbari_favorites_${parsedUser.id}`);
        return saved ? JSON.parse(saved) : [];
      }
    } catch {
      // ignore
    }
    return [];
  });

  // Sync favorites when currentUser changes
  useEffect(() => {
    try {
      localStorage.removeItem('foodbari_favorites');
    } catch {}
    if (isAuthenticated && currentUser?.id) {
      try {
        const saved = localStorage.getItem(`foodbari_favorites_${currentUser.id}`);
        setFavorites(saved ? JSON.parse(saved) : []);
      } catch {
        setFavorites([]);
      }
    } else {
      setFavorites([]);
    }
  }, [isAuthenticated, currentUser?.id]);

  useEffect(() => {
    if (isAuthenticated && currentUser?.id) {
      try {
        localStorage.setItem(`foodbari_favorites_${currentUser.id}`, JSON.stringify(favorites));
      } catch {}
    }
  }, [favorites, isAuthenticated, currentUser?.id]);

  // MULTI-RESTAURANT CART STATE (Array of Restaurant Groups)
  // Structure: [ { restaurantId, restaurantName, restaurantCuisine, restaurantImage, deliveryFee, minOrder, items: [...] } ]
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem('foodbari_multi_cart');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(g => g && typeof g === 'object')
        .map(g => ({
          ...g,
          items: Array.isArray(g.items) ? g.items : []
        }));
    } catch {
      return [];
    }
  });

  // Orders State (Authoritative Customer Orders from Backend)
  const [orders, setOrders] = useState([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState(null);
  const [ordersPagination, setOrdersPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  // Authoritative Order History Synchronization
  const loadMyOrders = useCallback(async ({ page = 1, limit = 10 } = {}) => {
    // Strictly restrict to authenticated customer role (admins/staff use dedicated portals)
    if (!isAuthenticated || currentUser?.role !== 'CUSTOMER') {
      setOrders([]);
      setIsLoadingOrders(false);
      return { orders: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 1 } };
    }

    setIsLoadingOrders(true);
    setOrdersError(null);
    try {
      const data = await orderService.getMyOrders({ page, limit });
      const rawOrders = data.orders || [];
      const normalizedList = rawOrders.map(formatBackendParentOrder).filter(Boolean);

      // Cleanly replace orders for currently loaded page (resolves multi-page accumulation)
      setOrders(normalizedList);

      if (data.pagination) {
        setOrdersPagination({
          total: Number(data.pagination.total ?? normalizedList.length),
          page: Number(data.pagination.page ?? page),
          limit: Number(data.pagination.limit ?? limit),
          totalPages: Number(data.pagination.totalPages ?? 1),
        });
      }

      return data;
    } catch (err) {
      console.warn('[AppContext] Failed to load customer orders:', err.message);
      setOrdersError(err.message || 'Failed to load order history');
      return { orders: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 1 } };
    } finally {
      setIsLoadingOrders(false);
    }
  }, [isAuthenticated, currentUser?.role]);

  useEffect(() => {
    if (isAuthenticated && currentUser?.role === 'CUSTOMER') {
      loadMyOrders();
    }
  }, [loadMyOrders, isAuthenticated, currentUser?.role]);

  // Synchronizes a single updated order into the context collection in-place
  const updateOrderInState = useCallback((orderData) => {
    if (!orderData?.id) return null;
    const normalized = formatBackendParentOrder(orderData);
    setOrders(prev => {
      const idx = prev.findIndex(o => o.id === normalized.id);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], ...normalized };
        return updated;
      }
      return [normalized, ...prev];
    });
    return normalized;
  }, []);

  // Addresses State (Authoritative Customer Address data)
  const [addresses, setAddresses] = useState([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [addressesError, setAddressesError] = useState(null);
  const [isMutatingAddress, setIsMutatingAddress] = useState(false);

  const loadAddresses = useCallback(async () => {
    // Strictly restrict to authenticated customer role
    if (!isAuthenticated || currentUser?.role !== 'CUSTOMER') {
      setAddresses([]);
      setIsLoadingAddresses(false);
      return;
    }

    setIsLoadingAddresses(true);
    setAddressesError(null);
    try {
      const raw = await addressService.getAddresses();
      const normalized = (raw || []).map(normalizeAddress);
      setAddresses(normalized);

      // If user has a default address, sync location
      const defaultAddr = normalized.find(a => a.isDefault);
      if (defaultAddr && defaultAddr.coordinates) {
        setUserLocation(prev => ({
          ...prev,
          lat: defaultAddr.coordinates.lat,
          lng: defaultAddr.coordinates.lng,
          address: defaultAddr.fullAddress
        }));
      }
    } catch (err) {
      console.warn('Failed to load customer addresses:', err?.message);
      setAddressesError(err?.message || 'Failed to load addresses');
    } finally {
      setIsLoadingAddresses(false);
    }
  }, [isAuthenticated, currentUser?.role]);

  useEffect(() => {
    if (isAuthenticated && currentUser?.role === 'CUSTOMER') {
      loadAddresses();
    }
  }, [loadAddresses, isAuthenticated, currentUser?.role]);

  // Preferences & Settings State
  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = localStorage.getItem('foodbari_preferences');
      return saved ? JSON.parse(saved) : {
        preferredCuisines: [],
        vegetarianOnly: false,
        spicyFoodPreference: 'Medium',
        defaultDeliveryInstructions: '',
      };
    } catch {
      return {
        preferredCuisines: [],
        vegetarianOnly: false,
        spicyFoodPreference: 'Medium',
        defaultDeliveryInstructions: '',
      };
    }
  });

  const [notificationSettings, setNotificationSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('foodbari_notif_settings');
      return saved ? JSON.parse(saved) : {
        orderUpdates: true,
        promotions: false,
        restaurantOffers: false,
        deliveryNotifications: true,
      };
    } catch {
      return {
        orderUpdates: true,
        promotions: false,
        restaurantOffers: false,
        deliveryNotifications: true,
      };
    }
  });

  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem('foodbari_notifications');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Persistence Effects
  useEffect(() => {
    try {
      localStorage.setItem('foodbari_multi_cart', JSON.stringify(cart));
    } catch {}
  }, [cart]);


  useEffect(() => {
    try {
      localStorage.setItem('foodbari_preferences', JSON.stringify(preferences));
    } catch {}
  }, [preferences]);

  useEffect(() => {
    try {
      localStorage.setItem('foodbari_notif_settings', JSON.stringify(notificationSettings));
    } catch {}
  }, [notificationSettings]);

  useEffect(() => {
    try {
      localStorage.setItem('foodbari_notifications', JSON.stringify(notifications));
    } catch {}
  }, [notifications]);

  // FAVORITES LOGIC (Pure state updates without side-effects in updater)
  const toggleFavorite = (restaurantId) => {
    const isFav = favorites.includes(restaurantId);
    setFavorites(prev => {
      const exists = prev.includes(restaurantId);
      return exists ? prev.filter(id => id !== restaurantId) : [...prev, restaurantId];
    });
    showToast(isFav ? 'Removed from favorites' : 'Added to favorites!', isFav ? 'info' : 'success');
  };

  // MULTI-RESTAURANT CART LOGIC
  const addToCart = (item, restaurant, customization = {}, quantity = 1) => {
    let unitPrice = Number(item.price ?? item.unitPrice ?? 0);
    if (customization.size && customization.size.price) {
      unitPrice += Number(customization.size.price);
    }
    if (customization.extras && Array.isArray(customization.extras)) {
      customization.extras.forEach(extra => {
        unitPrice += Number(extra.price || 0);
      });
    }

    const restId = restaurant.restaurantId || restaurant.id;
    const restSlug = restaurant.slug || restaurant.id;
    const menuItemId = item.menuItemId || item.itemId || item.id;

    setCart(prevCart => {
      const updatedCart = [...prevCart];
      let groupIndex = updatedCart.findIndex(g =>
        (restId && g.restaurantId === restId) ||
        (restSlug && (g.slug === restSlug || g.restaurantId === restSlug))
      );

      if (groupIndex === -1) {
        // Create new restaurant group
        updatedCart.push({
          restaurantId: restId,
          slug: restSlug,
          restaurantName: restaurant.name,
          restaurantCuisine: restaurant.cuisine || 'Multi-Cuisine',
          restaurantImage: restaurant.image,
          deliveryFee: Number(restaurant.deliveryCharge ?? restaurant.deliveryFee ?? 0),
          deliveryCharge: Number(restaurant.deliveryCharge ?? restaurant.deliveryFee ?? 0),
          maxDeliveryRadiusKm: Number(restaurant.maxDeliveryRadiusKm ?? 10),
          latitude: Number(restaurant.latitude ?? restaurant.coordinates?.lat ?? 27.7172),
          longitude: Number(restaurant.longitude ?? restaurant.coordinates?.lng ?? 85.3240),
          coordinates: restaurant.coordinates || {
            lat: Number(restaurant.latitude ?? 27.7172),
            lng: Number(restaurant.longitude ?? 85.3240),
          },
          minOrder: Number(restaurant.minOrder ?? 0),
          items: [{
            id: `${menuItemId}-${Date.now()}`,
            menuItemId,
            itemId: menuItemId,
            name: item.name,
            image: item.imageUrl || item.image || null,
            imageUrl: item.imageUrl || item.image || null,
            unitPrice,
            totalPrice: unitPrice * quantity,
            quantity,
            customization
          }]
        });
      } else {
        // Group exists, ensure freshest location & radius data
        const group = { ...updatedCart[groupIndex] };
        if (!group.latitude && restaurant.latitude) group.latitude = Number(restaurant.latitude);
        if (!group.longitude && restaurant.longitude) group.longitude = Number(restaurant.longitude);
        if (!group.maxDeliveryRadiusKm && restaurant.maxDeliveryRadiusKm) {
          group.maxDeliveryRadiusKm = Number(restaurant.maxDeliveryRadiusKm);
        }
        if (!group.slug && restSlug) group.slug = restSlug;
        if (!group.restaurantId && restId) group.restaurantId = restId;

        const items = [...group.items];
        const itemIndex = items.findIndex(i =>
          (i.menuItemId && i.menuItemId === menuItemId) ||
          (i.itemId && i.itemId === menuItemId) ||
          (i.id && i.id === menuItemId)
        );

        if (itemIndex > -1) {
          const existingItem = { ...items[itemIndex] };
          const newQty = Math.min(100, existingItem.quantity + quantity);
          existingItem.quantity = newQty;
          existingItem.totalPrice = existingItem.unitPrice * newQty;
          items[itemIndex] = existingItem;
        } else {
          items.push({
            id: `${menuItemId}-${Date.now()}`,
            menuItemId,
            itemId: menuItemId,
            name: item.name,
            image: item.imageUrl || item.image || null,
            imageUrl: item.imageUrl || item.image || null,
            unitPrice,
            totalPrice: unitPrice * quantity,
            quantity,
            customization
          });
        }
        group.items = items;
        updatedCart[groupIndex] = group;
      }

      return updatedCart;
    });

    showToast(`Added ${quantity} x ${item.name} to cart!`, 'success');
    return true;
  };

  // Polymorphic Cart Quantity Update: accepts (restaurantId, itemIndexOrId, delta) OR (itemIdentifier, delta)
  const updateCartQuantity = (arg1, arg2, arg3) => {
    let removed = false;
    setCart(prevCart => {
      let updatedCart = [...prevCart];

      if (arg3 !== undefined) {
        // (restaurantId, itemIndexOrId, delta)
        const restaurantId = arg1;
        const itemIdentifier = arg2;
        const delta = arg3;

        const groupIndex = updatedCart.findIndex(g =>
          g.restaurantId === restaurantId || g.slug === restaurantId
        );
        if (groupIndex === -1) return prevCart;

        const group = { ...updatedCart[groupIndex] };
        const items = [...(group.items || [])];
        
        const itemIndex = typeof itemIdentifier === 'number'
          ? itemIdentifier
          : items.findIndex(i => i.id === itemIdentifier || i.menuItemId === itemIdentifier || i.itemId === itemIdentifier);

        if (itemIndex < 0 || itemIndex >= items.length) return prevCart;

        const targetItem = { ...items[itemIndex] };
        const newQty = targetItem.quantity + delta;
        if (newQty <= 0) {
          items.splice(itemIndex, 1);
          removed = true;
        } else {
          targetItem.quantity = Math.min(100, newQty);
          targetItem.totalPrice = targetItem.unitPrice * targetItem.quantity;
          items[itemIndex] = targetItem;
        }

        if (items.length === 0) {
          updatedCart.splice(groupIndex, 1);
        } else {
          group.items = items;
          updatedCart[groupIndex] = group;
        }
      } else {
        // (itemIdentifier, delta)
        const itemIdentifier = arg1;
        const delta = arg2;

        let found = false;
        updatedCart = updatedCart.map(group => {
          if (found) return group;
          const itemsList = group.items || [];
          const itemIndex = itemsList.findIndex(i =>
            i.id === itemIdentifier || i.menuItemId === itemIdentifier || i.itemId === itemIdentifier
          );
          if (itemIndex > -1) {
            found = true;
            const items = [...itemsList];
            const targetItem = { ...items[itemIndex] };
            const newQty = targetItem.quantity + delta;
            if (newQty <= 0) {
              items.splice(itemIndex, 1);
              removed = true;
            } else {
              targetItem.quantity = Math.min(100, newQty);
              targetItem.totalPrice = targetItem.unitPrice * targetItem.quantity;
              items[itemIndex] = targetItem;
            }
            return { ...group, items };
          }
          return group;
        }).filter(g => (g.items || []).length > 0);
      }

      return updatedCart;
    });

    if (removed) {
      showToast('Item removed from cart', 'info');
    }
  };

  // Polymorphic Remove From Cart: accepts (restaurantId, itemIndexOrId) OR (itemIdentifier)
  const removeFromCart = (arg1, arg2) => {
    setCart(prevCart => {
      let updatedCart = [...prevCart];

      if (arg2 !== undefined) {
        // (restaurantId, itemIndexOrId)
        const restaurantId = arg1;
        const itemIdentifier = arg2;

        const groupIndex = updatedCart.findIndex(g =>
          g.restaurantId === restaurantId || g.slug === restaurantId
        );
        if (groupIndex === -1) return prevCart;

        const group = { ...updatedCart[groupIndex] };
        const items = typeof itemIdentifier === 'number'
          ? (group.items || []).filter((_, i) => i !== itemIdentifier)
          : (group.items || []).filter(i => i.id !== itemIdentifier && i.menuItemId !== itemIdentifier && i.itemId !== itemIdentifier);

        if (items.length === 0) {
          updatedCart.splice(groupIndex, 1);
        } else {
          group.items = items;
          updatedCart[groupIndex] = group;
        }
      } else {
        // (itemIdentifier)
        const itemIdentifier = arg1;
        updatedCart = updatedCart.map(group => {
          const items = (group.items || []).filter(i =>
            i.id !== itemIdentifier && i.menuItemId !== itemIdentifier && i.itemId !== itemIdentifier
          );
          return { ...group, items };
        }).filter(g => (g.items || []).length > 0);
      }

      return updatedCart;
    });

    showToast('Item removed from cart', 'info');
  };

  const clearCart = () => {
    setCart([]);
  };

  // MULTI-RESTAURANT CART CALCULATIONS (Defensive with fallback to empty array)
  const safeCart = Array.isArray(cart) ? cart : [];

  const totalFoodItemsCount = safeCart.reduce((total, group) => {
    const items = Array.isArray(group?.items) ? group.items : [];
    return total + items.reduce((sum, item) => sum + (Number(item?.quantity) || 1), 0);
  }, 0);

  const cartSubtotal = safeCart.reduce((total, group) => {
    const items = Array.isArray(group?.items) ? group.items : [];
    return total + items.reduce((sum, item) => sum + (Number(item?.totalPrice) || 0), 0);
  }, 0);

  const deliveryFeesBreakdown = safeCart.map(group => ({
    restaurantId: group?.restaurantId,
    restaurantName: group?.restaurantName || 'Restaurant',
    deliveryFee: Number(group?.deliveryFee ?? group?.deliveryCharge ?? 0)
  }));

  const totalDeliveryFees = deliveryFeesBreakdown.reduce((sum, df) => sum + df.deliveryFee, 0);
  const cartDiscount = 0;
  const cartTotal = cartSubtotal + totalDeliveryFees - cartDiscount;

  const minOrderStatuses = safeCart.map(group => {
    const items = Array.isArray(group?.items) ? group.items : [];
    const groupSubtotal = items.reduce((sum, item) => sum + (Number(item?.totalPrice) || 0), 0);
    const minOrder = Number(group?.minOrder || 0);
    const meetsMinOrder = groupSubtotal >= minOrder;
    return {
      restaurantId: group?.restaurantId,
      restaurantName: group?.restaurantName || 'Restaurant',
      minOrder,
      subtotal: groupSubtotal,
      meetsMinOrder,
      amountNeeded: meetsMinOrder ? 0 : minOrder - groupSubtotal
    };
  });

  const allMinOrdersMet = minOrderStatuses.every(s => s.meetsMinOrder);

  // Advisory Delivery Serviceability Checker for Cart
  const checkDeliveryServiceability = useCallback((address) => {
    if (!address || cart.length === 0) {
      return { isAllServiceable: true, unserviceableRestaurants: [] };
    }

    const unserviceable = [];
    for (const group of cart) {
      // Find full restaurant entity if missing coordinates
      const rest = restaurants.find(r =>
        (r.restaurantId && r.restaurantId === group.restaurantId) ||
        (r.slug && group.slug && r.slug === group.slug) ||
        (r.id && (r.id === group.restaurantId || r.id === group.slug))
      ) || group;

      const assessment = isAddressWithinDeliveryRadius(address, {
        latitude: rest.latitude ?? group.latitude,
        longitude: rest.longitude ?? group.longitude,
        maxDeliveryRadiusKm: rest.maxDeliveryRadiusKm ?? group.maxDeliveryRadiusKm ?? 10,
        coordinates: rest.coordinates || group.coordinates,
      });

      if (assessment && assessment.isServiceable === false) {
        unserviceable.push({
          restaurantId: group.restaurantId,
          restaurantName: group.restaurantName,
          distanceKm: assessment.distanceKm,
          maxRadiusKm: assessment.maxRadiusKm,
        });
      }
    }

    return {
      isAllServiceable: unserviceable.length === 0,
      unserviceableRestaurants: unserviceable,
    };
  }, [cart, restaurants]);

  // REAL BACKEND ATOMIC CHECKOUT (Stage 3 Authoritative Method)
  const checkoutOrder = async ({ addressId, customerNotes = null, idempotencyKey = null }) => {
    if (cart.length === 0) {
      throw new Error('Your cart is empty.');
    }
    if (!addressId) {
      throw new Error('Please select a delivery address.');
    }

    // Flatten all items across all restaurant groups
    const flatItems = cart.flatMap(group =>
      group.items.map(item => ({
        menuItemId: item.menuItemId || item.itemId || item.id,
        quantity: item.quantity,
      }))
    );

    const result = await orderService.checkout({
      addressId,
      items: flatItems,
      customerNotes,
    }, idempotencyKey);

    const createdOrder = result.order;

    // Build normalized parent order representation
    const normalizedOrder = {
      ...formatBackendParentOrder(createdOrder),
      isReplay: result.isReplay,
      idempotencyKey: result.idempotencyKey,
    };

    // Update local orders list (authoritative)
    setOrders(prev => [normalizedOrder, ...prev.filter(o => o.id !== normalizedOrder.id)]);

    // Clear cart upon successful checkout
    clearCart();

    // Create notification
    const newNotif = {
      id: `notif-${Date.now()}`,
      title: result.isReplay ? 'Order Retrieved (Idempotent)' : 'Order Placed Successfully!',
      message: `Your order #${createdOrder.id.slice(0, 8)} has been placed.`,
      time: 'Just now',
      read: false,
      type: 'order',
      orderId: createdOrder.id,
    };
    setNotifications(prev => [newNotif, ...prev]);

    return {
      order: normalizedOrder,
      rawOrder: createdOrder,
      isReplay: result.isReplay,
      idempotencyKey: result.idempotencyKey,
    };
  };

  // In-flight WhatsApp initiation lock
  const [inFlightWhatsAppIds, setInFlightWhatsAppIds] = useState(new Set());
  const inFlightWhatsAppRef = useRef(new Set());

  // REAL BACKEND WHATSAPP PREPAYMENT INITIATION (Stage 4A)
  const initiateOrderWhatsApp = async (orderId) => {
    if (!orderId || typeof orderId !== 'string') {
      throw new Error('Order ID is required to initiate WhatsApp coordination.');
    }

    const cleanId = orderId.trim();

    if (inFlightWhatsAppRef.current.has(cleanId)) {
      console.warn(`[AppContext] WhatsApp initiation already in progress for order ${cleanId}`);
      return null;
    }

    inFlightWhatsAppRef.current.add(cleanId);
    setInFlightWhatsAppIds(new Set(inFlightWhatsAppRef.current));

    try {
      const updatedBackendOrder = await orderService.initiateWhatsApp(cleanId);
      const normalized = formatBackendParentOrder(updatedBackendOrder);

      // Update orders in application state (authoritative)
      setOrders(prev => {
        const existingIdx = prev.findIndex(o => o.id === cleanId);
        if (existingIdx > -1) {
          const updatedList = [...prev];
          updatedList[existingIdx] = {
            ...updatedList[existingIdx],
            ...normalized,
          };
          return updatedList;
        }
        return [normalized, ...prev];
      });

      showToast('WhatsApp coordination initiated!', 'success');

      return {
        order: normalized,
        rawOrder: updatedBackendOrder,
        whatsappUrl: updatedBackendOrder.whatsappUrl,
      };
    } catch (err) {
      console.error('[AppContext] Failed to initiate WhatsApp coordination:', err);
      showToast(err.message || 'Failed to initiate WhatsApp coordination', 'error');
      throw err;
    } finally {
      inFlightWhatsAppRef.current.delete(cleanId);
      setInFlightWhatsAppIds(new Set(inFlightWhatsAppRef.current));
    }
  };

  // ORDERS LOGIC (Legacy fallback)
  const placeOrder = ({ deliveryAddress, paymentMethod = 'Cash on Delivery' }) => {
    if (cart.length === 0) return null;

    const newOrderId = `ORD-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

    const restaurantOrders = cart.map(group => ({
      restaurantId: group.restaurantId,
      restaurantName: group.restaurantName,
      restaurantCuisine: group.restaurantCuisine,
      restaurantImage: group.restaurantImage,
      status: 'Preparing',
      items: group.items
    }));

    const newOrder = {
      id: newOrderId,
      date: dateStr,
      time: timeStr,
      location: typeof deliveryAddress === 'object' ? deliveryAddress.fullAddress : deliveryAddress,
      deliveryAddress: typeof deliveryAddress === 'object' ? `${deliveryAddress.label}: ${deliveryAddress.fullAddress}` : deliveryAddress,
      paymentMethod,
      subtotal: cartSubtotal,
      deliveryFee: totalDeliveryFees,
      discount: cartDiscount,
      totalAmount: cartTotal,
      estimatedDeliveryTime: '30-40 mins',
      restaurantOrders
    };

    setOrders(prev => [newOrder, ...prev]);

    const newNotif = {
      id: `notif-${Date.now()}`,
      title: 'Combined Order Placed!',
      message: `Your order ${newOrderId} from ${cart.length} restaurant(s) is being prepared.`,
      time: 'Just now',
      read: false,
      type: 'order',
      orderId: newOrderId
    };
    setNotifications(prev => [newNotif, ...prev]);

    clearCart();
    showToast('Multi-restaurant order placed successfully!', 'success');
    return newOrder;
  };

  const cancelOrder = (orderId) => {
    setOrders(prev => prev.map(order => {
      if (order.id === orderId) {
        const updatedRestOrders = order.restaurantOrders ? order.restaurantOrders.map(ro => ({ ...ro, status: 'Cancelled' })) : [];
        return { ...order, status: 'Cancelled', restaurantOrders: updatedRestOrders };
      }
      return order;
    }));
    showToast('Order cancelled', 'info');
  };

  const reorder = (order) => {
    clearCart();
    if (order.restaurantOrders) {
      order.restaurantOrders.forEach(group => {
        const matchingRestaurant = restaurants.find(r => r.id === group.restaurantId) || {
          id: group.restaurantId,
          name: group.restaurantName,
          cuisine: group.restaurantCuisine,
          image: group.restaurantImage,
          deliveryFee: 0,
          minOrder: 0
        };

        group.items.forEach(item => {
          addToCart(item, matchingRestaurant, item.customization || {}, item.quantity || 1);
        });
      });
    }
    showToast('Reordered items added to cart!', 'success');
  };

  // ADDRESSES LOGIC (Real Backend Customer Address Operations)
  const addAddress = async (addressData) => {
    setIsMutatingAddress(true);
    try {
      const created = await addressService.createAddress(addressData);
      const normalized = normalizeAddress(created);

      setAddresses(prev => {
        if (normalized.isDefault) {
          return [normalized, ...prev.map(a => ({ ...a, isDefault: false }))];
        }
        return [...prev, normalized];
      });

      if (normalized.isDefault && normalized.coordinates) {
        setUserLocation(prev => ({
          ...prev,
          lat: normalized.coordinates.lat,
          lng: normalized.coordinates.lng,
          address: normalized.fullAddress
        }));
      }

      showToast('Address saved successfully!', 'success');
      return normalized;
    } catch (err) {
      showToast(err.message || 'Failed to save address', 'error');
      throw err;
    } finally {
      setIsMutatingAddress(false);
    }
  };

  const editAddress = async (id, updatedData) => {
    setIsMutatingAddress(true);
    try {
      const updated = await addressService.updateAddress(id, updatedData);
      const normalized = normalizeAddress(updated);

      setAddresses(prev => prev.map(a => {
        if (a.id === id) return normalized;
        if (normalized.isDefault) return { ...a, isDefault: false };
        return a;
      }));

      if (normalized.isDefault && normalized.coordinates) {
        setUserLocation(prev => ({
          ...prev,
          lat: normalized.coordinates.lat,
          lng: normalized.coordinates.lng,
          address: normalized.fullAddress
        }));
      }

      showToast('Address updated!', 'success');
      return normalized;
    } catch (err) {
      showToast(err.message || 'Failed to update address', 'error');
      throw err;
    } finally {
      setIsMutatingAddress(false);
    }
  };

  const deleteAddress = async (id) => {
    setIsMutatingAddress(true);
    try {
      await addressService.deleteAddress(id);
      setAddresses(prev => prev.filter(a => a.id !== id));
      showToast('Address deleted', 'info');
    } catch (err) {
      showToast(err.message || 'Failed to delete address', 'error');
      throw err;
    } finally {
      setIsMutatingAddress(false);
    }
  };

  const setDefaultAddress = async (id) => {
    setIsMutatingAddress(true);
    try {
      const updated = await addressService.setDefaultAddress(id);
      const normalized = normalizeAddress(updated);

      setAddresses(prev => prev.map(a => ({
        ...a,
        isDefault: a.id === id
      })));

      if (normalized && normalized.coordinates) {
        setUserLocation(prev => ({
          ...prev,
          lat: normalized.coordinates.lat,
          lng: normalized.coordinates.lng,
          address: normalized.fullAddress
        }));
      }

      showToast('Default delivery address updated!', 'success');
      return normalized;
    } catch (err) {
      showToast(err.message || 'Failed to set default address', 'error');
      throw err;
    } finally {
      setIsMutatingAddress(false);
    }
  };

  // PREFERENCES & NOTIFICATION SETTINGS
  const updatePreferences = (newPrefs) => {
    setPreferences(prev => ({ ...prev, ...newPrefs }));
    showToast('Preferences updated', 'success');
  };

  const updateNotificationSettings = (newSettings) => {
    setNotificationSettings(prev => ({ ...prev, ...newSettings }));
    showToast('Notification settings updated', 'success');
  };

  const markNotificationRead = (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    showToast('All notifications marked as read', 'info');
  };

  const unreadNotifCount = notifications.filter(n => !n.read).length;

  return (
    <AppContext.Provider value={{
      searchQuery,
      setSearchQuery,
      userLocation,
      setUserLocation,
      locationPermissionDenied,
      restaurants,
      isLoadingRestaurants,
      restaurantsError,
      loadRestaurants,
      favorites,
      toggleFavorite,
      cart,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      totalFoodItemsCount,
      cartSubtotal,
      deliveryFeesBreakdown,
      totalDeliveryFees,
      cartDiscount,
      cartTotal,
      minOrderStatuses,
      allMinOrdersMet,
      checkDeliveryServiceability,
      orders,
      isLoadingOrders,
      ordersError,
      ordersPagination,
      loadMyOrders,
      updateOrderInState,
      placeOrder,
      checkoutOrder,
      initiateOrderWhatsApp,
      inFlightWhatsAppIds,
      formatBackendParentOrder,
      cancelOrder,
      reorder,
      addresses,
      isLoadingAddresses,
      addressesError,
      isMutatingAddress,
      loadAddresses,
      addAddress,
      editAddress,
      deleteAddress,
      setDefaultAddress,
      preferences,
      updatePreferences,
      notificationSettings,
      updateNotificationSettings,
      notifications,
      markNotificationRead,
      markAllNotificationsRead,
      unreadNotifCount
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useUserApp() {
  const context = useContext(AppContext);
  if (!context) {
    console.warn('[useUserApp] Invoked outside of AppProvider context. Falling back to default empty state.');
    return {
      restaurants: [],
      isLoadingRestaurants: false,
      restaurantsError: null,
      loadRestaurants: () => {},
      favorites: [],
      toggleFavorite: () => {},
      searchQuery: '',
      setSearchQuery: () => {},
      userLocation: DEFAULT_LOCATION,
      setUserLocation: () => {},
      locationPermissionDenied: false,
      cart: [],
      addToCart: () => {},
      updateCartQuantity: () => {},
      removeFromCart: () => {},
      clearCart: () => {},
      totalFoodItemsCount: 0,
      cartSubtotal: 0,
      deliveryFeesBreakdown: [],
      totalDeliveryFees: 0,
      cartDiscount: 0,
      cartTotal: 0,
      minOrderStatuses: [],
      allMinOrdersMet: true,
      checkDeliveryServiceability: () => ({ isAllServiceable: true, unserviceableRestaurants: [] }),
      orders: [],
      isLoadingOrders: false,
      ordersError: null,
      ordersPagination: { total: 0, page: 1, limit: 10, totalPages: 1 },
      loadMyOrders: async () => ({ orders: [], pagination: { total: 0, page: 1, limit: 10, totalPages: 1 } }),
      updateOrderInState: () => {},
      placeOrder: async () => {},
      checkoutOrder: async () => {},
      initiateOrderWhatsApp: async () => {},
      inFlightWhatsAppIds: new Set(),
      formatBackendParentOrder: () => null,
      cancelOrder: async () => {},
      reorder: () => {},
      addresses: [],
      isLoadingAddresses: false,
      addressesError: null,
      isMutatingAddress: false,
      loadAddresses: async () => {},
      addAddress: async () => {},
      editAddress: async () => {},
      deleteAddress: async () => {},
      setDefaultAddress: async () => {},
      preferences: { preferredCuisines: [], vegetarianOnly: false, spicyFoodPreference: 'Medium', defaultDeliveryInstructions: '' },
      updatePreferences: () => {},
      notificationSettings: { orderUpdates: true, promotions: false, restaurantOffers: false, deliveryNotifications: true },
      updateNotificationSettings: () => {},
      notifications: [],
      markNotificationRead: () => {},
      markAllNotificationsRead: () => {},
      unreadNotifCount: 0,
    };
  }
  return context;
}
