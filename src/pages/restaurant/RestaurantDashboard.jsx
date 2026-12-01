import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChefHat,
  ShoppingBag,
  Clock,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Search,
  Plus,
  UtensilsCrossed,
  Tags,
  Store,
  RefreshCw,
} from 'lucide-react';
import RestaurantLayout from '../../components/restaurant/RestaurantLayout';
import { useRestaurant } from '../../context/RestaurantContext';
import { useToast } from '../../context/ToastContext';

export default function RestaurantDashboard() {
  const {
    restaurantProfile,
    kitchenOrders,
    fetchSubOrder,
    transitionSubOrderStatus,
    loadKitchenOrders,
    isLoadingOrders,
    menuItems,
    categories,
  } = useRestaurant();
  const { showToast } = useToast();

  const [searchId, setSearchId] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  // Group orders by status
  const incomingOrders = kitchenOrders.filter((o) => o.subOrderStatus === 'FORWARDED_TO_RESTAURANT');
  const preppingOrders = kitchenOrders.filter(
    (o) => o.subOrderStatus === 'ACCEPTED' || o.subOrderStatus === 'PREPARING'
  );
  const readyOrders = kitchenOrders.filter((o) => o.subOrderStatus === 'READY_FOR_DELIVERY');
  const deliveringOrders = kitchenOrders.filter((o) => o.subOrderStatus === 'OUT_FOR_DELIVERY');
  const completedOrders = kitchenOrders.filter((o) => o.subOrderStatus === 'DELIVERED');

  const handleLookupSubmit = async (e) => {
    e.preventDefault();
    if (!searchId.trim()) return;
    setIsSearching(true);
    try {
      const order = await fetchSubOrder(searchId.trim());
      showToast(`Sub-Order ${order.id?.slice(0, 8)}... found and loaded in kitchen queue`, 'success');
      setSearchId('');
    } catch (err) {
      showToast(err.message || 'Sub-order not found or unauthorized for this kitchen', 'error');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <RestaurantLayout
      title="Kitchen Operations Overview"
      subtitle={`Live station metrics and dispatch tracking for ${restaurantProfile?.name || 'your kitchen'}.`}
    >
      <div className="space-y-6">
        {/* Fast Sub-Order Lookup Bar */}
        <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <form onSubmit={handleLookupSubmit} className="flex-1 flex items-center space-x-2 w-full">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Lookup Sub-Order by UUID to load into kitchen..."
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                disabled={isSearching}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching || !searchId.trim()}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center space-x-1.5 disabled:opacity-50 shrink-0"
            >
              {isSearching ? <RefreshCw size={13} className="animate-spin" /> : <Plus size={14} />}
              <span>Load Order</span>
            </button>
          </form>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={() => loadKitchenOrders()}
              disabled={isLoadingOrders}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs shadow-sm transition-all flex items-center space-x-1.5 disabled:opacity-50"
              title="Sync kitchen orders from backend"
            >
              <RefreshCw size={13} className={isLoadingOrders ? 'animate-spin text-emerald-600' : ''} />
              <span>Sync</span>
            </button>

            <Link
              to="/restaurant/orders"
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition-all flex items-center space-x-1.5"
            >
              <span>Live Kitchen Kanban</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {/* Real-Time Kitchen Metrics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Card 1: Incoming */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-2 relative overflow-hidden group hover:border-amber-400 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Incoming
              </span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                <Clock size={16} />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 tracking-tight">
              {incomingOrders.length}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">Forwarded to kitchen</p>
          </div>

          {/* Card 2: In Preparation */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-2 relative overflow-hidden group hover:border-orange-400 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                In Preparation
              </span>
              <div className="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold">
                <ChefHat size={16} />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 tracking-tight">
              {preppingOrders.length}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">Currently cooking</p>
          </div>

          {/* Card 3: Ready for Delivery */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-2 relative overflow-hidden group hover:border-indigo-400 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Packaged & Ready
              </span>
              <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                <ShoppingBag size={16} />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 tracking-tight">
              {readyOrders.length}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">Awaiting rider pickup</p>
          </div>

          {/* Card 4: Out for Delivery */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-2 relative overflow-hidden group hover:border-cyan-400 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Out for Delivery
              </span>
              <div className="w-8 h-8 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center font-bold">
                <ShoppingBag size={16} />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 tracking-tight">
              {deliveringOrders.length}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">En route to customer</p>
          </div>

          {/* Card 5: Completed */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-2 relative overflow-hidden group hover:border-emerald-400 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Delivered
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                <CheckCircle size={16} />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 tracking-tight">
              {completedOrders.length}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">Fulfilled successfully</p>
          </div>
        </div>

        {/* Quick Operational Sections */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Active Orders List (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 flex items-center space-x-2">
                  <ChefHat size={18} className="text-emerald-600" />
                  <span>Active Station Queue ({kitchenOrders.length})</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Sub-orders loaded into your kitchen station
                </p>
              </div>
              <Link to="/restaurant/orders" className="text-xs font-bold text-emerald-600 hover:underline">
                View Full Kanban
              </Link>
            </div>

            {kitchenOrders.length === 0 ? (
              <div className="py-14 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl">
                <CheckCircle size={32} className="mx-auto text-slate-400" />
                <h4 className="text-sm font-bold text-slate-800">Station Queue is Clean</h4>
                <p className="text-xs text-slate-400">
                  Use the lookup bar above to load forwarded sub-orders as they arrive from Admin dispatch.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {kitchenOrders.slice(0, 5).map((order) => (
                  <div
                    key={order.id}
                    className="py-3.5 flex items-center justify-between text-xs hover:bg-slate-50/70 px-2 rounded-xl transition-colors"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-slate-800">
                          {order.id?.slice(0, 8)}...
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                          {order.subOrderStatus}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 block mt-0.5">
                        Items: {(order.orderItems || order.items || []).length} dishes • Rs.{' '}
                        {Number(order.totalAmount).toFixed(2)}
                      </span>
                    </div>

                    <Link
                      to="/restaurant/orders"
                      className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-[11px] transition-colors"
                    >
                      Manage
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quick Menu & Profile Cards (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Menu Overview Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 flex items-center space-x-2">
                    <UtensilsCrossed size={18} className="text-[#FF6500]" />
                    <span>Menu Catalog</span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {categories.length} categories • {menuItems.length} active dishes
                  </p>
                </div>
                <Link to="/restaurant/menu" className="text-xs font-bold text-[#FF6500] hover:underline">
                  Manage Menu
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  <span className="text-slate-400 block font-medium">Categories</span>
                  <span className="text-lg font-black text-slate-800">{categories.length}</span>
                </div>
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                  <span className="text-slate-400 block font-medium">Dishes</span>
                  <span className="text-lg font-black text-slate-800">{menuItems.length}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
                <Link to="/restaurant/categories" className="text-slate-600 hover:text-slate-900 flex items-center space-x-1">
                  <Tags size={13} />
                  <span>Categories</span>
                </Link>
                <Link to="/restaurant/menu" className="text-[#FF6500] hover:underline flex items-center space-x-1">
                  <span>Add New Dish</span>
                  <Plus size={13} />
                </Link>
              </div>
            </div>

            {/* Restaurant Profile Brief Card */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 text-white space-y-3 shadow-lg shadow-slate-900/10">
              <div className="flex items-center space-x-2">
                <Store size={18} className="text-emerald-400" />
                <h4 className="font-extrabold text-sm">{restaurantProfile?.name || 'Restaurant Tenant'}</h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                {restaurantProfile?.addressLine || 'Address not configured'} • District:{' '}
                {restaurantProfile?.district || 'Kathmandu'}
              </p>
              <div className="pt-2 border-t border-slate-700/60 flex items-center justify-between text-xs font-bold text-emerald-400">
                <span>Max Radius: {restaurantProfile?.maxDeliveryRadiusKm || 10} km</span>
                <Link to="/restaurant/profile" className="hover:underline flex items-center space-x-1">
                  <span>View Details</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </RestaurantLayout>
  );
}

