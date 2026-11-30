import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { restaurantService } from '../services/restaurantService';
import RestaurantCard from '../components/RestaurantCard';
import { Search, UtensilsCrossed } from 'lucide-react';

export default function Restaurants() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('search') || '';

  const [restaurants, setRestaurants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchList() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await restaurantService.getRestaurants({
          search: query.trim() || undefined,
          limit: 50,
        });
        if (isMounted) {
          setRestaurants(data.restaurants || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err?.message || 'Failed to load restaurants');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchList();
    return () => {
      isMounted = false;
    };
  }, [query]);

  return (
    <div className="bg-slate-50 min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Banner Header */}
        <div className="bg-white rounded-3xl p-8 mb-10 shadow-xs border border-slate-100">
          <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Explore Restaurants</h1>
          <p className="text-slate-500 text-sm">
            Discover active restaurants, cuisines, and menus ready for direct doorstep delivery.
          </p>
          {query && (
            <div className="mt-4 flex items-center space-x-2 text-sm text-[#FF6500] font-semibold">
              <Search size={16} />
              <span>Showing search results for "{query}"</span>
            </div>
          )}
        </div>

        {/* Loading Skeletons */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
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
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-100">
            <h3 className="text-xl font-bold text-slate-800 mb-2">Failed to load restaurants</h3>
            <p className="text-slate-500 mb-6">{error}</p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && restaurants.length === 0 && (
          <div className="text-center py-20 bg-white rounded-3xl border border-slate-100 space-y-4">
            <div className="w-16 h-16 rounded-full bg-orange-50 text-[#FF6500] flex items-center justify-center mx-auto">
              <UtensilsCrossed size={28} />
            </div>
            <h3 className="text-xl font-bold text-slate-800">No restaurants found</h3>
            <p className="text-slate-500 max-w-sm mx-auto text-xs">
              {query ? `We couldn't find any restaurant matching "${query}".` : "No restaurants are currently active."}
            </p>
            {query && (
              <Link to="/restaurants" className="inline-block bg-[#FF6500] text-white px-6 py-2.5 rounded-full font-semibold text-xs shadow-md">
                View All Restaurants
              </Link>
            )}
          </div>
        )}

        {/* Grid of Real Restaurants */}
        {!isLoading && !error && restaurants.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {restaurants.map((restaurant) => (
              <RestaurantCard key={restaurant.id} restaurant={restaurant} />
            ))}
          </div>
        )}

      </div>
    </div>
  );
}
