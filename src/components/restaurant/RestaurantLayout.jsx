import React, { useState } from 'react';
import { NavLink, useNavigate, Link } from 'react-router-dom';
import {
  ChefHat,
  ShoppingBag,
  UtensilsCrossed,
  Tags,
  Store,
  MapPin,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Shield,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useRestaurant } from '../../context/RestaurantContext';

export default function RestaurantLayout({ children, title = 'Kitchen Portal', subtitle = '' }) {
  const { currentUser, logout } = useAuth();
  const { restaurantProfile } = useRestaurant();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      showToast('Logged out of Kitchen Portal successfully', 'success');
      navigate('/login');
    } catch (err) {
      showToast(err.message || 'Logout failed', 'error');
    }
  };

  const navItems = [
    {
      to: '/restaurant',
      end: true,
      label: 'Kitchen Dashboard',
      icon: ChefHat,
    },
    {
      to: '/restaurant/orders',
      label: 'Live Kitchen Orders',
      icon: ShoppingBag,
      badge: 'Live',
    },
    {
      to: '/restaurant/menu',
      label: 'Menu & Dishes',
      icon: UtensilsCrossed,
    },
    {
      to: '/restaurant/categories',
      label: 'Dish Categories',
      icon: Tags,
    },
    {
      to: '/restaurant/profile',
      label: 'Restaurant Profile',
      icon: Store,
    },
    {
      to: '/restaurant/location',
      label: 'Restaurant Location',
      icon: MapPin,
    },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row font-sans text-slate-800">
      
      {/* Mobile Top Header */}
      <div className="lg:hidden bg-white px-4 py-3.5 flex items-center justify-between border-b border-slate-100 sticky top-0 z-40 shadow-2xs">
        <div className="flex items-center space-x-3">
          <Link to="/restaurant" className="flex items-center space-x-2">
            <img src="/logo.png" alt="FoodBari" className="h-8 w-auto object-contain" />
          </Link>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
            Kitchen
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar (Desktop + Mobile Drawer) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[260px] bg-white border-r border-slate-100 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:h-screen ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Header */}
        <div className="p-6 pb-4 border-b border-slate-100/80">
          <div className="flex items-center justify-between">
            <Link to="/restaurant" className="flex items-center space-x-2">
              <img src="/logo.png" alt="FoodBari Logo" className="h-9 w-auto object-contain" />
            </Link>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            >
              <X size={20} />
            </button>
          </div>
          <div className="mt-3 flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800">
              Kitchen Portal
            </span>
            <span className="text-[11px] text-slate-400 font-semibold truncate max-w-[130px]">
              {restaurantProfile?.name || 'Restaurant'}
            </span>
          </div>
        </div>

        {/* Navigation Items */}
        <div className="px-4 py-4 flex-grow space-y-1.5 overflow-y-auto">
          <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400">
            Kitchen Operations
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all duration-200 group ${
                    isActive
                      ? 'bg-[#FFF4ED] text-[#FF6500] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="flex items-center space-x-3">
                      <Icon size={17} className={isActive ? 'text-[#FF6500]' : 'text-slate-400 group-hover:text-slate-600'} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-orange-100 text-[#FF6500] border border-orange-200">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>

        {/* User Card & Logout */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/60">
          <div className="flex items-center space-x-3 mb-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 border border-emerald-200 flex items-center justify-center font-bold text-sm shrink-0">
              <ChefHat size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-extrabold text-xs text-slate-900 truncate">
                {restaurantProfile?.name || currentUser?.email || 'Restaurant Partner'}
              </p>
              <div className="flex items-center space-x-1.5 text-[10px] text-emerald-600 font-bold mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Kitchen Staff</span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Link
              to="/dashboard"
              className="flex-1 py-2 px-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-bold border border-slate-200 transition-colors flex items-center justify-center space-x-1.5"
              title="Switch to customer dashboard"
            >
              <ExternalLink size={13} />
              <span>Customer View</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-[11px] font-bold transition-colors flex items-center justify-center"
              title="Log out of Kitchen session"
            >
              <LogOut size={13} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:h-screen lg:overflow-y-auto">
        {/* Sticky Desktop Top Bar */}
        <header className="bg-white/90 backdrop-blur-md border-b border-slate-100 px-6 py-4 sticky top-0 z-30 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">{title}</h1>
            {subtitle && (
              <p className="text-xs text-slate-500 font-medium mt-0.5">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center space-x-3">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Kitchen Live</span>
            </span>
          </div>
        </header>

        {/* Content Body */}
        <main className="p-4 sm:p-6 lg:p-8 flex-grow max-w-[1600px] w-full mx-auto">{children}</main>
      </div>

    </div>
  );
}
