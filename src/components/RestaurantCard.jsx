import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight, Utensils, Bike } from 'lucide-react';

export default function RestaurantCard({ restaurant }) {
  const slugOrId = restaurant.slug || restaurant.id;
  const locationText = restaurant.district 
    ? `${restaurant.addressLine || ''}, ${restaurant.district}`
    : restaurant.location || restaurant.addressLine || 'Nepal';

  const deliveryFee = Number(restaurant.deliveryCharge ?? restaurant.deliveryFee ?? 0);
  const coverImage = restaurant.coverImageUrl || restaurant.coverImage || restaurant.image || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80';
  const logoImage = restaurant.logoUrl || restaurant.logo || null;

  return (
    <div className="bg-white rounded-2xl shadow-xs hover:shadow-md transition-shadow duration-300 border border-slate-100 flex flex-col h-full overflow-hidden group">
      {/* Cover Image Container */}
      <div className="relative h-44 w-full bg-slate-200 overflow-hidden">
        <img
          src={coverImage}
          alt={restaurant.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          onError={(e) => {
            e.currentTarget.src = 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80';
          }}
        />
        {/* Delivery Charge Pill */}
        <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-full text-[11px] font-bold text-slate-800 shadow-sm flex items-center gap-1">
          <Bike size={12} className="text-[#FF6500]" />
          <span>{deliveryFee === 0 ? 'Free Delivery' : `Rs. ${deliveryFee}`}</span>
        </div>

        {/* Overlapping Logo Badge */}
        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 z-10">
          <div className="w-14 h-14 rounded-full bg-white border-2 border-[#FF6500] flex items-center justify-center shadow-md text-center p-0.5 overflow-hidden">
            {logoImage ? (
              <img
                src={logoImage}
                alt={restaurant.name}
                className="w-full h-full object-cover rounded-full"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <Utensils size={18} className="text-[#FF6500]" />
            )}
          </div>
        </div>
      </div>

      {/* Card Content */}
      <div className="pt-8 pb-6 px-5 flex flex-col flex-grow text-center">
        <h3 className="text-lg font-bold text-slate-900 mb-1 line-clamp-1">
          {restaurant.name}
        </h3>

        <div className="flex items-center justify-center text-xs text-slate-500 font-medium mb-3 space-x-1 line-clamp-1">
          <MapPin size={13} className="text-[#FF6500] shrink-0" />
          <span>{locationText}</span>
        </div>

        <p className="text-xs text-slate-500 mb-5 flex-grow leading-relaxed line-clamp-2">
          {restaurant.description || `Fresh meals and authentic flavors from ${restaurant.name}.`}
        </p>

        <Link
          to={`/restaurants/${slugOrId}`}
          className="w-full bg-[#FF6500] hover:bg-[#e05800] text-white font-semibold py-2.5 rounded-full flex items-center justify-center space-x-2 text-xs transition-all duration-200 shadow hover:shadow-md active:scale-95 cursor-pointer"
        >
          <span>View Menu</span>
          <ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
