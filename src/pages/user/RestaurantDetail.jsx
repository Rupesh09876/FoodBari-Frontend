import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  Star, 
  Heart, 
  Clock, 
  Bike, 
  MapPin, 
  ArrowLeft, 
  Plus, 
  Minus,
  ShoppingBag, 
  Utensils, 
  ChevronRight,
  Store,
  AlertCircle,
  ArrowRight,
  Check,
  Compass,
  Loader2,
  Phone,
  Mail,
  Trash2
} from 'lucide-react';
import UserLayout from '../../components/user/UserLayout';
import { useUserApp, normalizeRestaurant } from '../../context/AppContext';
import { restaurantService } from '../../services/restaurantService';
import { isAddressWithinDeliveryRadius } from '../../utils/locationUtils';
import ItemCustomizationModal from '../../components/user/ItemCustomizationModal';

const FOOD_IMAGES = [
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=80',
  'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80',
];

export default function RestaurantDetail() {
  const { restaurantId } = useParams();
  const { 
    restaurants, 
    favorites, 
    toggleFavorite, 
    cart, 
    addToCart,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    deliveryFeesBreakdown,
    totalDeliveryFees,
    cartTotal,
    minOrderStatuses,
    totalFoodItemsCount,
    addresses
  } = useUserApp();

  const navigate = useNavigate();

  // Component State
  const [restaurant, setRestaurant] = useState(null);
  const [categories, setCategories] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedItem, setSelectedItem] = useState(null);

  // Determine slug
  const matchedFromContext = restaurants.find(
    (r) => r.slug === restaurantId || r.id === restaurantId || r.restaurantId === restaurantId
  );
  const targetSlug = matchedFromContext?.slug || restaurantId;

  // Fetch real backend restaurant, categories, and menu items
  useEffect(() => {
    let isMounted = true;
    async function fetchRestaurantData() {
      if (!targetSlug) return;
      setIsLoading(true);
      setError(null);
      try {
        const [restData, catData, menuData] = await Promise.all([
          restaurantService.getRestaurantBySlug(targetSlug),
          restaurantService.getRestaurantCategories(targetSlug).catch(() => ({ categories: [] })),
          restaurantService.getRestaurantMenuItems(targetSlug).catch(() => ({ menuItems: [] })),
        ]);

        if (isMounted) {
          setRestaurant(normalizeRestaurant(restData));
          setCategories(catData.categories || []);
          setMenuItems(menuData.menuItems || []);
        }
      } catch (err) {
        if (isMounted) {
          console.warn('Failed to load restaurant details:', err?.message);
          setError(err?.message || 'Restaurant not found or is currently unavailable');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchRestaurantData();
    return () => {
      isMounted = false;
    };
  }, [targetSlug]);

  if (isLoading) {
    return (
      <UserLayout searchPlaceholder="Loading restaurant...">
        <div className="space-y-6 animate-pulse">
          <div className="h-4 w-32 bg-slate-200 rounded" />
          <div className="h-64 bg-slate-200 rounded-3xl" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-4">
              <div className="h-10 bg-slate-200 rounded-xl w-2/3" />
              <div className="h-32 bg-slate-100 rounded-2xl" />
              <div className="h-32 bg-slate-100 rounded-2xl" />
            </div>
            <div className="lg:col-span-4 h-64 bg-slate-100 rounded-3xl" />
          </div>
        </div>
      </UserLayout>
    );
  }

  if (error || !restaurant) {
    return (
      <UserLayout searchPlaceholder="Restaurant not found">
        <div className="space-y-6">
          <Link 
            to="/restaurants" 
            className="inline-flex items-center space-x-2 text-xs font-bold text-slate-500 hover:text-[#FF6500] transition-colors"
          >
            <ArrowLeft size={16} />
            <span>Back to Restaurants</span>
          </Link>

          <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm space-y-4 max-w-lg mx-auto">
            <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
              <AlertCircle size={32} />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Restaurant Unavailable
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              {error || "The restaurant you're looking for could not be found or is currently inactive."}
            </p>
            <Link
              to="/restaurants"
              className="inline-flex items-center space-x-2 bg-[#FF6500] hover:bg-[#e05800] text-white text-xs font-bold px-6 py-3 rounded-xl shadow-md transition-all"
            >
              <span>Explore Other Restaurants</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </UserLayout>
    );
  }

  const isFav = favorites.includes(restaurant.slug) || favorites.includes(restaurant.id);

  // Delivery serviceability assessment against customer's default address
  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0];
  const serviceability = isAddressWithinDeliveryRadius(defaultAddress, restaurant);

  // Group menu items by category
  const categoryNames = ['All', ...categories.map((c) => c.name)];

  const filteredMenuItems = menuItems.filter((item) => {
    if (activeCategory === 'All') return true;
    return item.category?.name === activeCategory || item.categoryId === activeCategory;
  });

  // Group items by category name for display
  const itemsByCategory = {};
  filteredMenuItems.forEach((item, index) => {
    const catName = item.category?.name || 'Menu Items';
    if (!itemsByCategory[catName]) {
      itemsByCategory[catName] = [];
    }
    // Prefer real uploaded food image; fallback to deterministic food image if absent
    const assignedImage = item.imageUrl || item.image || FOOD_IMAGES[index % FOOD_IMAGES.length];
    itemsByCategory[catName].push({
      ...item,
      image: assignedImage,
      imageUrl: item.imageUrl || item.image || null,
    });
  });

  const handleAddItem = (item) => {
    if (item.customizations) {
      setSelectedItem(item);
    } else {
      addToCart(item, restaurant, {}, 1);
    }
  };

  return (
    <UserLayout searchPlaceholder={`Search menu in ${restaurant.name}...`}>
      <div className="space-y-6">
        
        {/* Back Link */}
        <Link 
          to="/restaurants" 
          className="inline-flex items-center space-x-2 text-xs font-bold text-slate-500 hover:text-[#FF6500] transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Back to Restaurants</span>
        </Link>

        {/* Restaurant Header Banner Card */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          {/* Cover Photo */}
          <div className="relative h-48 sm:h-64 overflow-hidden">
            <img 
              src={restaurant.coverImage} 
              alt={restaurant.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.src = 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

            {/* Favorite Button */}
            <button
              onClick={() => toggleFavorite(restaurant.slug || restaurant.id)}
              className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-700 flex items-center justify-center shadow-md transition-colors cursor-pointer"
              aria-label="Save to favorites"
            >
              <Heart size={20} className={isFav ? "fill-red-500 text-red-500" : "text-slate-600"} />
            </button>
          </div>

          {/* Restaurant Details Row */}
          <div className="p-6 sm:p-8 relative">
            
            {/* Logo Badge */}
            <div className="absolute -top-12 left-6 sm:left-8 w-20 h-20 sm:w-24 sm:h-24 rounded-full border-4 border-white bg-white shadow-xl flex items-center justify-center overflow-hidden">
              {restaurant.logoUrl || restaurant.logo ? (
                <img 
                  src={restaurant.logoUrl || restaurant.logo} 
                  alt={restaurant.name} 
                  className="w-full h-full object-cover rounded-full" 
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              ) : (
                <div className="w-full h-full rounded-full bg-[#FF6500] text-white flex items-center justify-center font-bold text-xs uppercase p-2 text-center">
                  {restaurant.logoText || restaurant.name.slice(0, 10)}
                </div>
              )}
            </div>

            <div className="pt-8 sm:pt-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              
              <div className="space-y-2">
                <div className="flex items-center space-x-3">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                    {restaurant.name}
                  </h1>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    Open Now
                  </span>
                </div>

                <p className="text-xs text-slate-500 max-w-xl leading-relaxed">
                  {restaurant.description || `Fresh meals and authentic specialties from ${restaurant.name}.`}
                </p>

                {/* Location & Contact Meta */}
                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600 pt-1">
                  <div className="flex items-center space-x-1">
                    <MapPin size={14} className="text-[#FF6500]" />
                    <span>{restaurant.location}</span>
                  </div>

                  {restaurant.phone && (
                    <div className="flex items-center space-x-1 text-slate-500">
                      <Phone size={13} className="text-slate-400" />
                      <span>{restaurant.phone}</span>
                    </div>
                  )}

                  <div className="flex items-center space-x-1 text-slate-500">
                    <Bike size={14} className="text-emerald-600" />
                    <span>
                      {restaurant.deliveryCharge === 0 ? 'Free Delivery' : `Delivery: Rs. ${restaurant.deliveryCharge}`}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1 text-slate-500">
                    <Compass size={14} className="text-slate-400" />
                    <span>Max {restaurant.maxDeliveryRadiusKm} km radius</span>
                  </div>
                </div>

                {/* Serviceability Badge */}
                <div className="pt-2">
                  {serviceability ? (
                    serviceability.isServiceable ? (
                      <div className="inline-flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 font-semibold">
                        <Check size={14} />
                        <span>
                          Delivers to your address ({serviceability.distanceKm} km away • Max {serviceability.maxRadiusKm} km)
                        </span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200 font-semibold">
                        <AlertCircle size={14} />
                        <span>
                          Outside delivery radius ({serviceability.distanceKm} km away • Max {serviceability.maxRadiusKm} km)
                        </span>
                      </div>
                    )
                  ) : (
                    <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 font-semibold">
                      <Bike size={14} className="text-[#FF6500]" />
                      <span>Delivering up to {restaurant.maxDeliveryRadiusKm} km</span>
                    </div>
                  )}
                </div>

              </div>

            </div>

          </div>
        </div>

        {/* Content Columns: Menu on Left, Cart on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Main Menu Area (8 Columns) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-100 scrollbar-none">
              {categoryNames.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`
                    px-4 py-2.5 text-xs font-bold transition-all shrink-0 cursor-pointer border-b-2 -mb-px
                    ${activeCategory === cat 
                      ? 'border-[#FF6500] text-[#FF6500]' 
                      : 'border-transparent text-slate-500 hover:text-slate-900'}
                  `}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Menu Items Render */}
            {menuItems.length === 0 ? (
              <div className="bg-white p-12 rounded-3xl border border-slate-100 text-center space-y-3">
                <Utensils size={32} className="mx-auto text-slate-300" />
                <h3 className="text-base font-extrabold text-slate-800">
                  No menu items available
                </h3>
                <p className="text-xs text-slate-500">
                  This kitchen hasn't published active menu items yet. Check back soon!
                </p>
              </div>
            ) : Object.keys(itemsByCategory).length === 0 ? (
              <div className="bg-white p-10 rounded-3xl border border-slate-100 text-center text-slate-500 text-xs">
                No items match category "{activeCategory}".
              </div>
            ) : (
              Object.entries(itemsByCategory).map(([groupTitle, items]) => (
                <div key={groupTitle} className="space-y-4">
                  <h3 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-2">
                    {groupTitle}
                  </h3>

                  <div className="grid grid-cols-1 gap-4">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-xs hover:shadow-md transition-all flex items-center justify-between gap-4 group"
                      >
                        <div className="flex-1 space-y-1.5">
                          <div className="flex items-center space-x-2">
                            <h4 className="font-extrabold text-slate-900 text-sm group-hover:text-[#FF6500] transition-colors">
                              {item.name}
                            </h4>
                            <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              Available
                            </span>
                          </div>

                          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed font-medium">
                            {item.description || 'Prepared fresh with quality ingredients.'}
                          </p>

                          <p className="text-sm font-extrabold text-slate-900 pt-1">
                            Rs. {item.price}
                          </p>
                        </div>

                        {/* Image & Add Button */}
                        <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-2xl overflow-hidden bg-slate-100">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          
                          <button
                            onClick={() => handleAddItem(item)}
                            className="absolute bottom-2 right-2 bg-[#FF6500] hover:bg-[#e05800] text-white text-xs font-bold px-3 py-1.5 rounded-xl shadow-md transition-transform active:scale-95 flex items-center space-x-1 cursor-pointer"
                          >
                            <Plus size={14} />
                            <span>Add</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}

          </div>

          {/* Right Sidebar: Multi-Restaurant Persistent Cart Panel (4 Columns) */}
          <div className="lg:col-span-4">
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-5 sticky top-24">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-2">
                  <ShoppingBag size={20} className="text-[#FF6500]" />
                  <h3 className="font-extrabold text-slate-900 text-base">Your Order</h3>
                </div>
                <span className="text-xs font-bold text-slate-400">
                  {totalFoodItemsCount} Items
                </span>
              </div>

              {cart.length === 0 ? (
                <div className="text-center py-10 space-y-3">
                  <div className="w-14 h-14 rounded-full bg-orange-50 text-[#FF6500] flex items-center justify-center mx-auto">
                    <ShoppingBag size={24} />
                  </div>
                  <p className="text-xs text-slate-500 font-medium">
                    Your cart is empty. Add delicious items from the menu!
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {cart.map((group) => (
                    <div key={group.restaurantId} className="border border-slate-100 rounded-2xl p-4 bg-slate-50/50 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-xs text-slate-800">
                          {group.restaurantName}
                        </h4>
                        <span className="text-[10px] font-semibold text-slate-500">
                          Fee: {group.deliveryFee === 0 ? 'FREE' : `Rs. ${group.deliveryFee}`}
                        </span>
                      </div>

                      <div className="space-y-2">
                        {group.items.map((item, idx) => (
                          <div key={item.id || idx} className="flex items-center justify-between gap-2 text-xs bg-white p-2 rounded-xl border border-slate-100">
                            <div className="flex items-center space-x-2 min-w-0 flex-1">
                              <img
                                src={item.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=100&q=80'}
                                alt={item.name}
                                className="w-9 h-9 rounded-lg object-cover shrink-0 border border-slate-100"
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-slate-800 text-xs truncate">{item.name}</p>
                                <p className="text-[10px] text-slate-400">Rs. {item.unitPrice}</p>
                              </div>
                            </div>

                            <div className="flex items-center space-x-1 bg-slate-50 px-1 py-0.5 rounded-lg border border-slate-200 shrink-0">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(group.restaurantId, idx, -1)}
                                className="w-5 h-5 rounded bg-white hover:bg-slate-200 text-slate-700 flex items-center justify-center transition-colors"
                              >
                                <Minus size={10} />
                              </button>
                              <span className="font-bold text-slate-800 text-[11px] w-4 text-center">{item.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(group.restaurantId, idx, 1)}
                                className="w-5 h-5 rounded bg-[#FF6500] hover:bg-[#e05800] text-white flex items-center justify-center transition-colors"
                              >
                                <Plus size={10} />
                              </button>
                            </div>

                            <div className="flex items-center space-x-1.5 shrink-0">
                              <span className="font-extrabold text-slate-800 text-xs w-12 text-right">
                                Rs. {item.totalPrice}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeFromCart(group.restaurantId, idx)}
                                className="text-slate-300 hover:text-rose-600 p-0.5 transition-colors"
                                title="Remove item"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}

                  {/* Summary */}
                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-500">
                      <span>Subtotal</span>
                      <span className="font-semibold text-slate-700">Rs. {cartSubtotal}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                      <span>Total Delivery Fees</span>
                      <span className="font-semibold text-slate-700">Rs. {totalDeliveryFees}</span>
                    </div>
                    <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-100">
                      <span>Total</span>
                      <span className="text-[#FF6500]">Rs. {cartTotal}</span>
                    </div>
                  </div>

                  <Link
                    to="/checkout"
                    className="w-full bg-[#FF6500] hover:bg-[#e05800] text-white font-bold py-3 rounded-xl text-xs shadow-md transition-all flex items-center justify-center space-x-2"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              )}

            </div>
          </div>

        </div>

      </div>

      {selectedItem && (
        <ItemCustomizationModal
          item={selectedItem}
          restaurant={restaurant}
          onClose={() => setSelectedItem(null)}
          onAddToCart={addToCart}
        />
      )}
    </UserLayout>
  );
}
