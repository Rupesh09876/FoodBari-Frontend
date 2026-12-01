import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Calendar, 
  MapPin, 
  ArrowRight, 
  RotateCcw, 
  Eye, 
  Navigation, 
  XCircle, 
  Headphones, 
  ChevronRight,
  ShoppingBag,
  Store,
  RotateCw,
  CreditCard,
  AlertCircle
} from 'lucide-react';
import UserLayout from '../../components/user/UserLayout';
import { useUserApp } from '../../context/AppContext';
import { 
  isParentOrderTerminal, 
  getParentStatusDetails, 
  getPaymentStatusDetails 
} from '../../utils/orderStatusUtils';

export default function MyOrders() {
  const { 
    orders, 
    isLoadingOrders, 
    ordersError, 
    ordersPagination, 
    loadMyOrders, 
    reorder 
  } = useUserApp();
  
  const [activeTab, setActiveTab] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const navigate = useNavigate();

  // Load backend orders when page changes or on mount
  useEffect(() => {
    loadMyOrders({ page: currentPage, limit: 10 }).catch(() => {});
  }, [loadMyOrders, currentPage]);

  const handleRefresh = () => {
    loadMyOrders({ page: currentPage, limit: 10 }).catch(() => {});
  };

  // Helper to categorize orders
  const isActiveOrder = (order) => {
    const s = order.parentOrderStatus || order.status || '';
    return !isParentOrderTerminal(s) && !s.toUpperCase().includes('CANCELLED');
  };

  const isCompletedOrder = (order) => {
    const s = order.parentOrderStatus || order.status || '';
    return s === 'DELIVERED' || s === 'Delivered' || s === 'PARTIALLY_FULFILLED_CLOSED' || s === 'Completed';
  };

  const isCancelledOrder = (order) => {
    const s = order.parentOrderStatus || order.status || '';
    return s.toUpperCase().includes('CANCELLED') || s === 'Cancelled';
  };

  const activeOrdersCount = orders.filter(isActiveOrder).length;
  const completedOrdersCount = orders.filter(isCompletedOrder).length;
  const cancelledOrdersCount = orders.filter(isCancelledOrder).length;

  const filteredOrders = orders.filter((order) => {
    if (activeTab === 'active') return isActiveOrder(order);
    if (activeTab === 'completed') return isCompletedOrder(order);
    if (activeTab === 'cancelled') return isCancelledOrder(order);
    return true;
  });

  const handleReorder = (order) => {
    if (reorder) reorder(order);
    navigate('/cart');
  };

  // Helper: get all items from subOrders or restaurantOrders
  const getAllOrderItems = (order) => {
    if (order.subOrders && order.subOrders.length > 0) {
      return order.subOrders.flatMap(so => so.items || []);
    }
    if (order.restaurantOrders && order.restaurantOrders.length > 0) {
      return order.restaurantOrders.flatMap(ro => ro.items || []);
    }
    return order.items || [];
  };

  // Helper: get restaurant names string
  const getRestaurantNames = (order) => {
    if (order.subOrders && order.subOrders.length > 0) {
      return order.subOrders.map(so => so.restaurantNameSnapshot || so.restaurantName).filter(Boolean).join(', ');
    }
    if (order.restaurantOrders && order.restaurantOrders.length > 0) {
      return order.restaurantOrders.map(ro => ro.restaurantName).filter(Boolean).join(', ');
    }
    return order.restaurantName || 'FoodBari Restaurant';
  };

  return (
    <UserLayout searchPlaceholder="Search for restaurants, cuisines, or dishes...">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Main Content (8 Columns) */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Page Title & Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                My Orders
              </h1>
              <p className="text-slate-500 text-sm mt-1 font-medium">
                Track live orders, view past dining history, and reorder meals.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoadingOrders}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all shadow-2xs self-start sm:self-auto disabled:opacity-60 cursor-pointer"
            >
              <RotateCw size={14} className={isLoadingOrders ? 'animate-spin text-[#FF6500]' : 'text-slate-500'} />
              <span>{isLoadingOrders ? 'Syncing...' : 'Refresh Orders'}</span>
            </button>
          </div>

          {/* Error Banner */}
          {ordersError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start justify-between text-xs text-rose-800">
              <div className="flex items-start space-x-2">
                <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Failed to sync orders</p>
                  <p className="mt-0.5 text-rose-700">{ordersError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRefresh}
                className="font-bold underline text-rose-800 hover:text-rose-900 ml-4 shrink-0 cursor-pointer"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'all', label: `All Orders (${orders.length})` },
              { id: 'active', label: `Active (${activeOrdersCount})` },
              { id: 'completed', label: `Completed (${completedOrdersCount})` },
              { id: 'cancelled', label: `Cancelled (${cancelledOrdersCount})` },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`
                    px-5 py-2.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer
                    ${isActive 
                      ? 'bg-[#FF6500] text-white shadow-md shadow-orange-500/20' 
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-100'}
                  `}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Loading Skeleton */}
          {isLoadingOrders && orders.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm space-y-3">
              <RotateCw size={28} className="animate-spin text-[#FF6500] mx-auto" />
              <p className="text-xs font-bold text-slate-600">Syncing your orders with FoodBari...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            /* Empty State */
            <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm space-y-4">
              <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <ShoppingBag size={28} />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900">No orders found</h3>
              <p className="text-xs text-slate-500 font-medium">
                {activeTab === 'all' 
                  ? "You haven't placed any multi-restaurant orders yet." 
                  : `No orders in the "${activeTab}" category.`}
              </p>
              <Link
                to="/restaurants"
                className="inline-flex items-center space-x-2 bg-[#FF6500] text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-xs hover:bg-[#e05800] transition-colors"
              >
                <span>Browse Restaurants</span>
              </Link>
            </div>
          ) : (
            /* Order Cards List */
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const orderStatus = order.parentOrderStatus || order.status || 'SUBMITTED_WHATSAPP_PENDING';
                const parentDetails = getParentStatusDetails(orderStatus);
                const paymentDetails = getPaymentStatusDetails(order.payment?.verificationStatus);
                const allItems = getAllOrderItems(order);
                const restaurantNames = getRestaurantNames(order);
                const subOrdersCount = order.subOrders?.length || order.restaurantOrders?.length || 1;

                // Items summary text
                const itemsSummary = allItems.slice(0, 2).map(i => `${i.quantity || 1}x ${i.name || i.itemNameSnapshot}`).join(', ');
                const extraItemsCount = Math.max(0, allItems.length - 2);

                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm hover:shadow-md transition-all space-y-4"
                  >
                    {/* Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#FF6500] flex items-center justify-center border border-orange-100 shrink-0">
                          <Store size={22} />
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-black text-slate-900">
                              {subOrdersCount > 1 ? `${subOrdersCount} Restaurants` : restaurantNames}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              #{order.id.slice(0, 8)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 font-medium">
                            {subOrdersCount > 1 ? restaurantNames : (order.restaurantOrders?.[0]?.restaurantCuisine || 'FoodBari Partner')}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${parentDetails.badgeClass}`}>
                          {parentDetails.label}
                        </span>
                        <Link
                          to={`/orders/${order.id}`}
                          state={{ order }}
                          className="p-1 text-slate-400 hover:text-[#FF6500] transition-colors"
                          title="View order details"
                        >
                          <ChevronRight size={18} />
                        </Link>
                      </div>
                    </div>

                    {/* Order Details Body */}
                    <div className="space-y-2 text-xs">
                      {/* Items Preview */}
                      <div className="text-slate-600 font-medium">
                        <span className="font-bold text-slate-800">Items: </span>
                        <span>{itemsSummary || 'Standard multi-restaurant order'}</span>
                        {extraItemsCount > 0 && (
                          <span className="text-[#FF6500] font-bold"> +{extraItemsCount} more</span>
                        )}
                      </div>

                      {/* Date & Location */}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-400 text-[11px]">
                        <div className="flex items-center space-x-1">
                          <Calendar size={13} />
                          <span>
                            {order.createdAt
                              ? new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                              : order.date || 'Recent'}
                          </span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <MapPin size={13} />
                          <span className="truncate max-w-[200px]">
                            {order.deliveryAddressSnapshot?.address_line || order.location || 'Delivery Address'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Footer Row: Payment & Actions */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
                      <div className="flex items-center space-x-3">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Total</span>
                          <span className="text-base font-black text-slate-900">Rs. {order.totalAmount}</span>
                        </div>
                        <div className="h-6 w-px bg-slate-200" />
                        <div>
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Payment</span>
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${paymentDetails.badgeClass}`}>
                            {paymentDetails.label}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          onClick={() => handleReorder(order)}
                          className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center space-x-1.5 cursor-pointer"
                        >
                          <RotateCcw size={13} />
                          <span>Reorder</span>
                        </button>

                        <Link
                          to={`/orders/${order.id}`}
                          state={{ order }}
                          className="px-4 py-2 rounded-xl bg-[#FF6500] hover:bg-[#e05800] text-white text-xs font-bold transition-all shadow-xs flex items-center space-x-1.5"
                        >
                          <span>View Details</span>
                          <ArrowRight size={13} />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {ordersPagination.totalPages > 1 && (
            <div className="flex items-center justify-between bg-white rounded-2xl p-4 border border-slate-100 shadow-sm text-xs">
              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage <= 1 || isLoadingOrders}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold transition-colors disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>

              <span className="font-bold text-slate-600">
                Page {ordersPagination.page} of {ordersPagination.totalPages}
                <span className="text-slate-400 font-normal ml-1">({ordersPagination.total} orders)</span>
              </span>

              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.min(ordersPagination.totalPages, p + 1))}
                disabled={currentPage >= ordersPagination.totalPages || isLoadingOrders}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold transition-colors disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}

        </div>

        {/* Sidebar Info (4 Columns) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-gradient-to-br from-orange-500 to-[#FF6500] rounded-3xl p-6 text-white space-y-4 shadow-lg shadow-orange-500/20">
            <h3 className="font-black text-lg">Multi-Restaurant Ordering</h3>
            <p className="text-xs text-orange-100 leading-relaxed font-medium">
              FoodBari allows you to combine dishes from multiple top kitchens into a single checkout with independent sub-order processing and centralized payment verification.
            </p>
            <div className="pt-2 border-t border-white/20 flex items-center justify-between text-xs font-bold">
              <span>Fast Doorstep Delivery</span>
              <span>Central Support</span>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm space-y-3">
            <h4 className="font-extrabold text-slate-900 text-sm flex items-center space-x-2">
              <Headphones size={16} className="text-[#FF6500]" />
              <span>Need help with an order?</span>
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed font-medium">
              If you have questions about payment verification, delivery coordination, or special dietary requirements, connect with our team anytime.
            </p>
            <Link
              to="/restaurants"
              className="inline-block text-xs font-bold text-[#FF6500] hover:underline"
            >
              Order Again →
            </Link>
          </div>
        </div>

      </div>
    </UserLayout>
  );
}
