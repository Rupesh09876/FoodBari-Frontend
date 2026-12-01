import React, { useState } from 'react';
import {
  ShoppingBag,
  ChefHat,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Search,
  Plus,
  RefreshCw,
  Truck,
  Eye,
  ArrowRight,
} from 'lucide-react';
import RestaurantLayout from '../../components/restaurant/RestaurantLayout';
import { useRestaurant } from '../../context/RestaurantContext';
import RejectOrderModal from '../../components/restaurant/RejectOrderModal';
import CancelOrderModal from '../../components/restaurant/CancelOrderModal';
import { useToast } from '../../context/ToastContext';

export default function KitchenOrders() {
  const {
    kitchenOrders,
    fetchSubOrder,
    transitionSubOrderStatus,
    loadKitchenOrders,
    isLoadingOrders,
    ordersPagination,
    stationCounts,
  } = useRestaurant();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('ALL');
  const [searchId, setSearchId] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isMutatingId, setIsMutatingId] = useState(null);

  // Modals
  const [rejectingOrder, setRejectingOrder] = useState(null);
  const [cancellingOrder, setCancellingOrder] = useState(null);

  const handleLookupSubmit = async (e) => {
    e.preventDefault();
    if (!searchId.trim()) return;
    setIsSearching(true);
    try {
      const order = await fetchSubOrder(searchId.trim());
      showToast(`Sub-Order ${order.id?.slice(0, 8)}... added to kitchen station`, 'success');
      setSearchId('');
    } catch (err) {
      showToast(err.message || 'Sub-order not found', 'error');
    } finally {
      setIsSearching(false);
    }
  };

  // State transitions
  const handleTransition = async (orderId, nextStatus, reason = null) => {
    setIsMutatingId(orderId);
    try {
      await transitionSubOrderStatus(orderId, nextStatus, reason);
    } catch (err) {
      // Error toast already displayed in context
    } finally {
      setIsMutatingId(null);
    }
  };

  const handleRejectConfirm = async (orderId, reason) => {
    setIsMutatingId(orderId);
    try {
      await transitionSubOrderStatus(orderId, 'REJECTED', reason);
      setRejectingOrder(null);
    } finally {
      setIsMutatingId(null);
    }
  };

  const handleCancelConfirm = async (orderId, reason) => {
    setIsMutatingId(orderId);
    try {
      await transitionSubOrderStatus(orderId, 'CANCELLED', reason);
      setCancellingOrder(null);
    } finally {
      setIsMutatingId(null);
    }
  };

  // Filter orders by active workflow tab
  const filteredOrders = kitchenOrders.filter((order) => {
    if (activeTab === 'INCOMING') return order.subOrderStatus === 'FORWARDED_TO_RESTAURANT';
    if (activeTab === 'PREP') {
      return order.subOrderStatus === 'ACCEPTED' || order.subOrderStatus === 'PREPARING';
    }
    if (activeTab === 'READY') return order.subOrderStatus === 'READY_FOR_DELIVERY';
    if (activeTab === 'OUT_FOR_DELIVERY') return order.subOrderStatus === 'OUT_FOR_DELIVERY';
    if (activeTab === 'COMPLETED') {
      return (
        order.subOrderStatus === 'DELIVERED' ||
        order.subOrderStatus === 'REJECTED' ||
        order.subOrderStatus === 'CANCELLED'
      );
    }
    return true;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'FORWARDED_TO_RESTAURANT':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'ACCEPTED':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'PREPARING':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'READY_FOR_DELIVERY':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'OUT_FOR_DELIVERY':
        return 'bg-cyan-50 text-cyan-700 border-cyan-200';
      case 'DELIVERED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'REJECTED':
      case 'CANCELLED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <RestaurantLayout
      title="Live Kitchen Order Station"
      subtitle="Accept incoming forwardings, advance preparation states, and coordinate dispatch."
    >
      <div className="space-y-6">
        {/* Top Control Bar: Fast Lookup & Filters */}
        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2 w-full md:w-auto">
            <form onSubmit={handleLookupSubmit} className="flex items-center space-x-2 w-full md:w-80">
              <div className="relative flex-1">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Load Sub-Order by UUID..."
                  value={searchId}
                  onChange={(e) => setSearchId(e.target.value)}
                  disabled={isSearching}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching || !searchId.trim()}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition-all flex items-center space-x-1 shrink-0 disabled:opacity-50"
              >
                <Plus size={14} />
                <span>Load</span>
              </button>
            </form>

            <button
              type="button"
              onClick={() => loadKitchenOrders()}
              disabled={isLoadingOrders}
              className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-all flex items-center space-x-1.5 text-xs font-bold shrink-0"
              title="Refresh queue from server"
            >
              <RefreshCw size={13} className={isLoadingOrders ? 'animate-spin text-emerald-600' : ''} />
              <span className="hidden sm:inline">Sync</span>
            </button>
          </div>

          {/* Workflow Tabs with dynamic count pills */}
          <div className="flex items-center space-x-1.5 flex-wrap">
            {[
              { id: 'ALL', label: 'All Orders', count: stationCounts?.total ?? 0 },
              { id: 'INCOMING', label: '1. Incoming', count: stationCounts?.incoming ?? 0 },
              { id: 'PREP', label: '2. Cooking', count: stationCounts?.cooking ?? 0 },
              { id: 'READY', label: '3. Ready', count: stationCounts?.ready ?? 0 },
              { id: 'OUT_FOR_DELIVERY', label: '4. Dispatched', count: stationCounts?.outForDelivery ?? 0 },
              { id: 'COMPLETED', label: '5. History', count: stationCounts?.completed ?? 0 },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                  activeTab === tab.id
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                    activeTab === tab.id
                      ? 'bg-emerald-800/50 text-white'
                      : 'bg-slate-200/80 text-slate-700'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Kitchen Orders Kanban / Grid */}
        {filteredOrders.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-16 text-center space-y-3">
            <ChefHat size={40} className="mx-auto text-slate-300" />
            <h4 className="text-sm font-bold text-slate-800">No Orders in this Station</h4>
            <p className="text-xs text-slate-400">
              There are currently no sub-orders matching filter: {activeTab}.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredOrders.map((order) => {
              const isMutating = isMutatingId === order.id;
              const items = order.orderItems || order.items || [];
              const status = order.subOrderStatus;

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm space-y-4 flex flex-col justify-between hover:border-emerald-400/50 transition-all"
                >
                  <div className="space-y-3">
                    {/* Card Header */}
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <span className="font-mono font-black text-sm text-slate-900">
                            #{order.id?.slice(0, 8)}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          Parent: {order.parentOrderId?.slice(0, 8)}...
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${getStatusBadge(
                          status
                        )}`}
                      >
                        {status}
                      </span>
                    </div>

                    {/* Dishes Itemized List */}
                    <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100 space-y-2">
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">
                        Kitchen Ticket ({items.length} dishes)
                      </span>
                      <div className="space-y-1.5 max-h-40 overflow-y-auto">
                        {items.map((item, idx) => (
                          <div key={item.id || idx} className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                              <span className="w-5 h-5 rounded-md bg-white border border-slate-200 text-slate-700 flex items-center justify-center font-extrabold text-[10px]">
                                {item.quantity}×
                              </span>
                              <span>{item.itemNameSnapshot || item.nameSnapshot || item.name}</span>
                            </span>
                            <span className="text-slate-500 font-medium">
                              Rs. {(Number(item.totalPrice ?? (item.quantity * Number(item.unitPriceSnapshot ?? item.priceSnapshot ?? item.price ?? 0)))).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Customer Cooking Notes if any */}
                    {order.customerNotes && (
                      <div className="bg-amber-50/90 border border-amber-200/90 rounded-2xl p-2.5 text-xs text-amber-900 space-y-0.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 flex items-center space-x-1">
                          <AlertTriangle size={11} className="text-amber-600" />
                          <span>Customer Cooking Note</span>
                        </span>
                        <p className="font-medium text-[11px] leading-relaxed italic text-amber-900/90">
                          "{order.customerNotes}"
                        </p>
                      </div>
                    )}

                    {/* Delivery Destination Snapshot */}
                    {order.deliveryAddress && (
                      <div className="flex items-center space-x-1.5 text-[11px] text-slate-500 px-1">
                        <Truck size={12} className="shrink-0 text-slate-400" />
                        <span className="truncate">
                          Deliver to: <strong className="text-slate-700">{order.deliveryAddress.district}</strong> ({order.deliveryAddress.addressLine})
                        </span>
                      </div>
                    )}

                    {/* Financial Summary */}
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-slate-500 font-medium">Subtotal + Delivery</span>
                      <span className="font-extrabold text-slate-900">
                        Rs. {Number(order.totalAmount).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Contextual Action Buttons based on validateSubOrderTransition */}
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    {/* Stage 1: FORWARDED_TO_RESTAURANT -> ACCEPT or REJECT */}
                    {status === 'FORWARDED_TO_RESTAURANT' && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setRejectingOrder(order)}
                          disabled={isMutating}
                          className="px-3 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-xs transition-colors disabled:opacity-50"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTransition(order.id, 'ACCEPTED')}
                          disabled={isMutating}
                          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
                        >
                          {isMutating ? 'Updating...' : 'Accept Order'}
                        </button>
                      </div>
                    )}

                    {/* Stage 2A: ACCEPTED -> Start PREPARING */}
                    {status === 'ACCEPTED' && (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => handleTransition(order.id, 'PREPARING')}
                          disabled={isMutating}
                          className="w-full px-3 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs shadow-md shadow-orange-500/20 transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50"
                        >
                          <ChefHat size={14} />
                          <span>Start Cooking</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCancellingOrder(order)}
                          disabled={isMutating}
                          className="w-full py-1 text-[11px] font-bold text-rose-500 hover:underline"
                        >
                          Emergency Cancel
                        </button>
                      </div>
                    )}

                    {/* Stage 2B: PREPARING -> READY_FOR_DELIVERY */}
                    {status === 'PREPARING' && (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => handleTransition(order.id, 'READY_FOR_DELIVERY')}
                          disabled={isMutating}
                          className="w-full px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50"
                        >
                          <CheckCircle size={14} />
                          <span>Food Packaged & Ready</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCancellingOrder(order)}
                          disabled={isMutating}
                          className="w-full py-1 text-[11px] font-bold text-rose-500 hover:underline"
                        >
                          Emergency Cancel
                        </button>
                      </div>
                    )}

                    {/* Stage 3: READY_FOR_DELIVERY -> OUT_FOR_DELIVERY */}
                    {status === 'READY_FOR_DELIVERY' && (
                      <button
                        type="button"
                        onClick={() => handleTransition(order.id, 'OUT_FOR_DELIVERY')}
                        disabled={isMutating}
                        className="w-full px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs shadow-md shadow-cyan-600/20 transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50"
                      >
                        <Truck size={14} />
                        <span>Rider Departs (Out for Delivery)</span>
                      </button>
                    )}

                    {/* Stage 4: OUT_FOR_DELIVERY -> DELIVERED */}
                    {status === 'OUT_FOR_DELIVERY' && (
                      <button
                        type="button"
                        onClick={() => handleTransition(order.id, 'DELIVERED')}
                        disabled={isMutating}
                        className="w-full px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center space-x-1.5 disabled:opacity-50"
                      >
                        <CheckCircle size={14} />
                        <span>Confirm Delivered to Customer</span>
                      </button>
                    )}

                    {/* Terminal States */}
                    {(status === 'DELIVERED' || status === 'REJECTED' || status === 'CANCELLED') && (
                      <div className="py-1 text-center text-[11px] font-bold text-slate-400">
                        Order in Terminal State ({status})
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reject Order Modal */}
      <RejectOrderModal
        isOpen={Boolean(rejectingOrder)}
        onClose={() => setRejectingOrder(null)}
        onConfirm={handleRejectConfirm}
        subOrder={rejectingOrder}
        isLoading={Boolean(isMutatingId)}
      />

      {/* Cancel Order Modal */}
      <CancelOrderModal
        isOpen={Boolean(cancellingOrder)}
        onClose={() => setCancellingOrder(null)}
        onConfirm={handleCancelConfirm}
        subOrder={cancellingOrder}
        isLoading={Boolean(isMutatingId)}
      />
    </RestaurantLayout>
  );
}

