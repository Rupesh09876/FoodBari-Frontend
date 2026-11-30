import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { restaurantService } from '../services/restaurantService';
import { MapPin, ArrowLeft, Bike, Utensils, AlertCircle } from 'lucide-react';

export default function RestaurantDetail() {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      if (!id) return;
      setIsLoading(true);
      setError(null);
      try {
        const [restData, catData, menuData] = await Promise.all([
          restaurantService.getRestaurantBySlug(id),
          restaurantService.getRestaurantCategories(id).catch(() => ({ categories: [] })),
          restaurantService.getRestaurantMenuItems(id).catch(() => ({ menuItems: [] })),
        ]);

        if (isMounted) {
          setRestaurant(restData);
          setCategories(catData.categories || []);
          setMenuItems(menuData.menuItems || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err?.message || 'Restaurant not found');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="bg-slate-50 min-h-screen py-12">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 animate-pulse">
          <div className="h-4 w-32 bg-slate-200 rounded" />
          <div className="h-72 bg-slate-200 rounded-3xl" />
          <div className="h-40 bg-white rounded-3xl p-6" />
        </div>
      </div>
    );
  }

  if (error || !restaurant) {
    return (
      <div className="bg-slate-50 min-h-screen py-12">
        <div className="max-w-md mx-auto px-4 text-center bg-white rounded-3xl p-10 border border-slate-100 shadow-sm space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
            <AlertCircle size={28} />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Restaurant Not Found</h2>
          <p className="text-xs text-slate-500">{error || "The requested restaurant is unavailable."}</p>
          <Link to="/" className="inline-block bg-[#FF6500] text-white px-5 py-2.5 rounded-full text-xs font-bold shadow-md">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const coverImage = restaurant.coverImageUrl || restaurant.coverImage || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80';
  const deliveryFee = Number(restaurant.deliveryCharge ?? 0);

  return (
    <div className="bg-slate-50 min-h-screen py-12">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link to="/" className="inline-flex items-center space-x-2 text-slate-600 hover:text-[#FF6500] font-semibold text-sm mb-6">
          <ArrowLeft size={16} />
          <span>Back to Home</span>
        </Link>

        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="h-64 sm:h-80 w-full relative">
            <img src={coverImage} alt={restaurant.name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
            <div className="absolute bottom-6 left-6 right-6 text-white">
              <span className="bg-[#FF6500] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-2 inline-block">
                {restaurant.district || 'Restaurant'}
              </span>
              <h1 className="text-3xl sm:text-4xl font-extrabold">{restaurant.name}</h1>
              <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-slate-200">
                <span className="flex items-center"><MapPin size={16} className="mr-1 text-[#FF6500]" /> {restaurant.addressLine}, {restaurant.district}</span>
                <span className="flex items-center"><Bike size={16} className="mr-1 text-emerald-400" /> {deliveryFee === 0 ? 'Free Delivery' : `Delivery: Rs. ${deliveryFee}`}</span>
              </div>
            </div>
          </div>

          <div className="p-8 space-y-6">
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">About {restaurant.name}</h2>
              <p className="text-slate-600 text-sm leading-relaxed">
                Located at {restaurant.addressLine}, {restaurant.district}. Delivering hot, fresh meals with max delivery radius of {restaurant.maxDeliveryRadiusKm} km.
              </p>
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-4">Menu Items</h2>
              {menuItems.length === 0 ? (
                <div className="bg-slate-50 rounded-2xl p-6 text-center text-slate-500 border border-slate-200">
                  <Utensils size={24} className="mx-auto mb-2 text-slate-400" />
                  <p className="font-medium text-xs">Menu items will be available here soon.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {menuItems.map((item) => (
                    <div key={item.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 flex justify-between items-start">
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm">{item.name}</h4>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{item.description}</p>
                        <p className="text-sm font-extrabold text-[#FF6500] mt-2">Rs. {item.price}</p>
                      </div>
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 shrink-0">
                        Available
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
