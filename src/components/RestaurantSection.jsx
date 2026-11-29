import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, UtensilsCrossed } from 'lucide-react';
import { restaurantService } from '../services/restaurantService';
import RestaurantCard from './RestaurantCard';

export default function RestaurantSection() {
  const [restaurants, setRestaurants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchFeatured() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await restaurantService.getRestaurants({ limit: 4 });
        if (isMounted) {
          setRestaurants(data.restaurants || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err?.message || 'Failed to load popular restaurants');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchFeatured();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="bg-slate-50/70 py-16 sm:py-20 border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF6500] mb-1 block">
              FEATURED RESTAURANTS
            </span>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 tracking-tight">
              Popular Restaurants
            </h2>
          </div>

          <Link
            to="/restaurants"
            className="mt-4 sm:mt-0 text-sm font-semibold text-[#FF6500] hover:text-[#e05800] flex items-center space-x-1 transition-colors group self-start sm:self-auto"
          >
            <span>View All Restaurants</span>
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* Loading Skeletons */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-2xl h-80 border border-slate-100 p-4 space-y-4 animate-pulse">
                <div className="h-40 bg-slate-200 rounded-xl" />
                <div className="h-4 bg-slate-200 rounded w-2/3 mx-auto" />
                <div className="h-3 bg-slate-100 rounded w-1/2 mx-auto" />
                <div className="h-8 bg-slate-100 rounded-full w-full" />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!isLoading && error && (
          <div className="text-center py-12 bg-white rounded-3xl border border-slate-100 shadow-xs">
            <p className="text-xs text-rose-600 font-semibold mb-2">{error}</p>
            <p className="text-xs text-slate-400">Please check back soon.</p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && restaurants.length === 0 && (
          <div className="text-center py-14 bg-white rounded-3xl border border-slate-100 shadow-xs space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#FF6500] mx-auto flex items-center justify-center">
              <UtensilsCrossed size={22} />
            </div>
            <h3 className="text-base font-extrabold text-slate-800">
              New Restaurants Coming Soon
            </h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Our partner kitchens are currently setting up their menus. Check back soon for hot, fresh meals!
            </p>
          </div>
        )}

        {/* Restaurant Grid */}
        {!isLoading && !error && restaurants.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {restaurants.map((restaurant) => (
              <RestaurantCard key={restaurant.id} restaurant={restaurant} />
            ))}
          </div>
        )}

      </div>
    </section>
  );
}
