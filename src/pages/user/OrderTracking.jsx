import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  CheckCircle2, 
  Clock, 
  MapPin, 
  CreditCard, 
  ArrowLeft, 
  RotateCcw, 
  XCircle, 
  Headphones, 
  ChefHat, 
  Bike, 
  PackageCheck,
  Store,
  AlertCircle,
  FileText,
  RotateCw,
  MessageCircle,
  ExternalLink,
  ShieldCheck,
  Check,
  RefreshCw
} from 'lucide-react';
import UserLayout from '../../components/user/UserLayout';
import WhatsAppHandoffModal from '../../components/user/WhatsAppHandoffModal';
import { useUserApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { orderService } from '../../services/orderService';
import { 
  isParentOrderTerminal, 
  getParentStatusDetails, 
  getSubOrderStatusDetails, 
  getPaymentStatusDetails,
  SUB_ORDER_PROGRESSION_STEPS
} from '../../utils/orderStatusUtils';

export default function OrderTracking() {
  const { orderId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { 
    orders, 
    cancelOrder, 
    reorder, 
    initiateOrderWhatsApp, 
    updateOrderInState 
  } = useUserApp();
  const { showToast } = useToast();

  // Local state for authoritative order loaded from backend
  const [liveOrder, setLiveOrder] = useState(location.state?.order || null);
  const [isLoading, setIsLoading] = useState(!liveOrder);
  const [loadError, setLoadError] = useState(null);

  // Manual refresh & polling states
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState(new Date());

  // WhatsApp Prepayment Initiation states
  const [isInitiatingWhatsApp, setIsInitiatingWhatsApp] = useState(false);
  const [whatsAppError, setWhatsAppError] = useState(null);
  const [showFallbackModal, setShowFallbackModal] = useState(false);

  // Polling Sequence and In-Flight Guard Refs (Stale-response and overlap protection)
  const pollSequenceRef = useRef(0);
  const latestCompletedSeqRef = useRef(0);
  const isPollingInFlightRef = useRef(false);

  // Initial Fetch: Load authoritative parent order by UUID
  useEffect(() => {
    let isMounted = true;

    async function fetchInitialOrder() {
      if (!orderId) return;

      const contextMatch = orders.find((o) => o.id === orderId);
      if (contextMatch && !liveOrder) {
        setLiveOrder(contextMatch);
      }

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId);
      if (isUuid) {
        try {
          const authoritative = await orderService.getOrder(orderId);
          if (isMounted && authoritative) {
            setLiveOrder(authoritative);
            if (updateOrderInState) updateOrderInState(authoritative);
            setLastRefreshedAt(new Date());
          }
        } catch (err) {
          console.warn('[OrderTracking] Initial fetch notice:', err.message);
          if (!contextMatch && !location.state?.order) {
            setLoadError(err.message || 'Unable to load order from backend');
          }
        } finally {
          if (isMounted) setIsLoading(false);
        }
      } else {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchInitialOrder();

    return () => {
      isMounted = false;
    };
  }, [orderId]);

  // Stage 4B: Visibility-Aware Automatic Polling (Bounded 12-15s interval)
  useEffect(() => {
    const currentStatus = liveOrder?.parentOrderStatus || liveOrder?.status;
    
    // Stop polling immediately if terminal status reached or invalid ID
    if (!orderId || isParentOrderTerminal(currentStatus)) {
      return;
    }

    let intervalId = null;

    const executePoll = async () => {
      // 1. Pause when tab is hidden or another poll request is in-flight
      if (document.visibilityState !== 'visible' || isPollingInFlightRef.current) {
        return;
      }

      // 2. Halt if active status became terminal in the meantime
      const activeStatus = liveOrder?.parentOrderStatus || liveOrder?.status;
      if (isParentOrderTerminal(activeStatus)) {
        if (intervalId) clearInterval(intervalId);
        return;
      }

      isPollingInFlightRef.current = true;
      const currentSeq = ++pollSequenceRef.current;

      try {
        const fresh = await orderService.getOrder(orderId);
        // Stale response protection: drop earlier requests completing out of order
        if (fresh && currentSeq > latestCompletedSeqRef.current) {
          latestCompletedSeqRef.current = currentSeq;
          setLiveOrder(fresh);
          if (updateOrderInState) updateOrderInState(fresh);
          setLastRefreshedAt(new Date());

          // Stop timer if backend transitioned to terminal status
          if (isParentOrderTerminal(fresh.parentOrderStatus || fresh.status)) {
            if (intervalId) clearInterval(intervalId);
          }
        }
      } catch (err) {
        // Silent background failure: do not disrupt customer UI or spam notifications
        console.debug('[OrderTracking] Background poll skipped/failed:', err?.message);
      } finally {
        isPollingInFlightRef.current = false;
      }
    };

    // 12-second polling interval
    intervalId = setInterval(executePoll, 12000);

    // Visibility-aware event listener
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        executePoll();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (intervalId) clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [orderId, liveOrder?.parentOrderStatus, liveOrder?.status, updateOrderInState]);

  // Stage 4B: Manual Status Refresh Handler
  const handleManualRefresh = async () => {
    if (!orderId || isManualRefreshing) return;
    setIsManualRefreshing(true);
    try {
      const fresh = await orderService.getOrder(orderId);
      if (fresh) {
        setLiveOrder(fresh);
        if (updateOrderInState) updateOrderInState(fresh);
        setLastRefreshedAt(new Date());
        showToast('Order status updated', 'success');
      }
    } catch (err) {
      console.warn('[OrderTracking] Manual refresh error:', err?.message);
      showToast(err?.message || 'Failed to refresh order status', 'error');
    } finally {
      setIsManualRefreshing(false);
    }
  };

  const order = liveOrder || orders.find((o) => o.id === orderId) || null;

  if (isLoading) {
    return (
      <UserLayout searchPlaceholder="Search for food, restaurants, or cuisines...">
        <div className="max-w-md mx-auto text-center py-24 space-y-3">
          <RotateCw size={32} className="animate-spin text-[#FF6500] mx-auto" />
          <h2 className="text-base font-bold text-slate-800">Loading Order Details...</h2>
        </div>
      </UserLayout>
    );
  }

  if (!order) {
    return (
      <UserLayout searchPlaceholder="Search for food, restaurants, or cuisines...">
        <div className="max-w-md mx-auto text-center py-16 space-y-4">
          <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
            <AlertCircle size={32} />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900">Order Not Found</h2>
          <p className="text-xs text-slate-500">
            {loadError || 'The requested order could not be located.'}
          </p>
          <Link
            to="/orders"
            className="inline-block bg-[#FF6500] text-white text-xs font-bold px-6 py-2.5 rounded-xl shadow-md"
          >
            Back to My Orders
          </Link>
        </div>
      </UserLayout>
    );
  }

  // Derive authoritative statuses using verified backend enums
  const orderStatus = order.parentOrderStatus || order.status || 'SUBMITTED_WHATSAPP_PENDING';
  const parentDetails = getParentStatusDetails(orderStatus);
  const paymentDetails = getPaymentStatusDetails(order.payment?.verificationStatus);
  const isTerminal = isParentOrderTerminal(orderStatus);

  // Address Snapshot Details
  const snapshot = order.deliveryAddressSnapshot || {};
  const fullAddress = snapshot.address_line
    ? `${snapshot.address_line}${snapshot.district ? `, ${snapshot.district}` : ''}`
    : order.deliveryAddress || order.location || 'Delivery Address';
  const landmark = snapshot.landmark || null;
  const customerNotes = snapshot.customer_notes || null;

  // Sub-orders breakdown
  const subOrders = order.subOrders || order.restaurantOrders || [];
  const expectedAmount = Number(order.payment?.baseExpectedAmount ?? order.totalAmount ?? 0);

  // WhatsApp Prepayment Initiation Handler (Stage 4A preserved)
  const handleInitiateWhatsApp = async () => {
    if (!order?.id || isInitiatingWhatsApp) return;
    setWhatsAppError(null);
    setIsInitiatingWhatsApp(true);

    let popupWindow = null;
    try {
      popupWindow = window.open('about:blank', '_blank');
    } catch {
      popupWindow = null;
    }

    try {
      const result = await initiateOrderWhatsApp(order.id);
      const url = result?.whatsappUrl || order.whatsappUrl;

      if (!url) {
        if (popupWindow) popupWindow.close();
        throw new Error('Backend did not return a valid WhatsApp coordination URL');
      }

      if (result?.order) {
        setLiveOrder(result.order);
      }

      if (popupWindow && !popupWindow.closed) {
        popupWindow.location.href = url;
      } else {
        setShowFallbackModal(true);
      }
    } catch (err) {
      if (popupWindow) popupWindow.close();
      setWhatsAppError(err.message || 'Failed to initiate WhatsApp coordination. Please try again.');
    } finally {
      setIsInitiatingWhatsApp(false);
    }
  };

  const handleOpenWhatsAppChat = () => {
    const url = order.whatsappUrl;
    if (url) {
      const win = window.open(url, '_blank', 'noopener,noreferrer');
      if (!win || win.closed || typeof win.closed === 'undefined') {
        setShowFallbackModal(true);
      }
    } else {
      handleInitiateWhatsApp();
    }
  };

  const handleReorder = () => {
    if (reorder) reorder(order);
    navigate('/cart');
  };

  return (
    <UserLayout searchPlaceholder="Search for food, restaurants, or cuisines...">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Navigation & Controls Header */}
        <div className="flex items-center justify-between">
          <Link 
            to="/orders" 
            className="inline-flex items-center space-x-2 text-xs font-bold text-slate-500 hover:text-[#FF6500] transition-colors"
          >
            <ArrowLeft size={16} />
            <span>Back to My Orders</span>
          </Link>

          {/* Manual Refresh Button & Live Polling Indicator */}
          <div className="flex items-center space-x-3">
            <div className="hidden sm:flex items-center space-x-1.5 text-[11px] text-slate-400 font-medium">
              <span className={`w-2 h-2 rounded-full ${isTerminal ? 'bg-slate-300' : 'bg-emerald-500 animate-pulse'}`} />
              <span>
                {isTerminal
                  ? 'Fulfillment Complete'
                  : `Auto-refreshing • ${lastRefreshedAt ? lastRefreshedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Live'}`}
              </span>
            </div>

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isManualRefreshing}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center space-x-1.5 disabled:opacity-60 cursor-pointer shadow-2xs"
              title="Fetch latest order status from backend"
            >
              <RotateCw size={13} className={isManualRefreshing ? 'animate-spin text-[#FF6500]' : 'text-slate-500'} />
              <span>{isManualRefreshing ? 'Refreshing...' : 'Refresh Status'}</span>
            </button>
          </div>
        </div>

        {/* Status Header Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-extrabold text-[#FF6500] tracking-wider uppercase">
                  Order #{order.id ? order.id.slice(0, 8) : '------'}
                </span>
                <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase border ${parentDetails.badgeClass}`}>
                  {parentDetails.label}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
                {parentDetails.title}
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-1">
                {parentDetails.description}
              </p>
              <p className="text-[11px] text-slate-400 font-medium mt-1">
                {order.createdAt
                  ? `Placed on ${new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} at ${new Date(order.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
                  : `Placed on ${order.date || 'Today'} ${order.time ? `at ${order.time}` : ''}`}
              </p>
            </div>

            <div className="flex items-center space-x-3">
              {(orderStatus === 'Preparing' || orderStatus === 'PENDING_FORWARD') && cancelOrder && (
                <button
                  onClick={() => cancelOrder(order.id)}
                  className="px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold transition-colors flex items-center space-x-1.5 cursor-pointer"
                >
                  <XCircle size={14} />
                  <span>Cancel Order</span>
                </button>
              )}

              {(isTerminal || orderStatus === 'DELIVERED') && (
                <button
                  onClick={handleReorder}
                  className="px-5 py-2.5 rounded-xl bg-[#FF6500] hover:bg-[#e05800] text-white text-xs font-bold shadow-md transition-all flex items-center space-x-2 cursor-pointer"
                >
                  <RotateCcw size={14} />
                  <span>Reorder</span>
                </button>
              )}
            </div>
          </div>

          {/* Visual Timeline Bar */}
          {parentDetails.step === -1 ? (
            <div className="p-4 rounded-2xl bg-rose-50/80 border border-rose-200 flex items-start space-x-3 text-xs text-rose-800">
              <XCircle size={18} className="text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">{parentDetails.label}</span>
                <p className="mt-0.5 text-rose-700">{parentDetails.description}</p>
              </div>
            </div>
          ) : (
            <div className="py-4">
              <div className="relative flex items-center justify-between">
                
                {/* Progress Line */}
                <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 bg-slate-100 z-0">
                  <div 
                    className="h-full bg-[#FF6500] transition-all duration-500" 
                    style={{ 
                      width: parentDetails.step === 1 ? '25%' : parentDetails.step === 2 ? '55%' : parentDetails.step === 3 ? '85%' : '100%' 
                    }}
                  />
                </div>

                {/* Step 1: Prepayment & Verification */}
                <div className="relative z-10 flex flex-col items-center space-y-2">
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center shadow-md transition-all ${
                    parentDetails.step >= 1 ? 'bg-[#FF6500] text-white' : 'bg-slate-100 text-slate-400'
                  }`}>
                    <CreditCard size={18} />
                  </div>
                  <span className="text-[11px] font-bold text-slate-900 text-center">Payment Verification</span>
                </div>

                {/* Step 2: Kitchen Fulfillment */}
                <div className="relative z-10 flex flex-col items-center space-y-2">
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center shadow-md transition-all ${
                    parentDetails.step >= 2 ? 'bg-[#FF6500] text-white' : 'bg-slate-100 text-slate-400'
                  }`}>
                    <ChefHat size={18} />
                  </div>
                  <span className={`text-[11px] font-bold text-center ${parentDetails.step >= 2 ? 'text-slate-900' : 'text-slate-400'}`}>
                    Kitchen Fulfillment
                  </span>
                </div>

                {/* Step 3: Out for Delivery */}
                <div className="relative z-10 flex flex-col items-center space-y-2">
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center shadow-md transition-all ${
                    parentDetails.step >= 3 ? 'bg-[#FF6500] text-white' : 'bg-slate-100 text-slate-400'
                  }`}>
                    <Bike size={18} />
                  </div>
                  <span className={`text-[11px] font-bold text-center ${parentDetails.step >= 3 ? 'text-slate-900' : 'text-slate-400'}`}>
                    Out for Delivery
                  </span>
                </div>

                {/* Step 4: Delivered */}
                <div className="relative z-10 flex flex-col items-center space-y-2">
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center shadow-md transition-all ${
                    parentDetails.step >= 4 ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'
                  }`}>
                    <PackageCheck size={18} />
                  </div>
                  <span className={`text-[11px] font-bold text-center ${parentDetails.step >= 4 ? 'text-emerald-600' : 'text-slate-400'}`}>
                    Delivered
                  </span>
                </div>

              </div>
            </div>
          )}

        </div>

        {/* WhatsApp Prepayment Initiation Card (SUBMITTED_WHATSAPP_PENDING) */}
        {orderStatus === 'SUBMITTED_WHATSAPP_PENDING' && (
          <div className="bg-gradient-to-br from-emerald-50 via-teal-50/40 to-white border-2 border-emerald-500/30 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                  <MessageCircle size={14} className="text-emerald-700" />
                  <span>Prepayment Coordination Required</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Confirm & Pay via WhatsApp
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-xl leading-relaxed">
                  FoodBari validates each restaurant order through WhatsApp coordination. Tap below to connect directly with FoodBari Official Support to receive digital payment details and submit your payment slip.
                </p>
              </div>

              <div className="bg-white p-4 rounded-2xl border border-emerald-100 shadow-sm shrink-0 md:text-right">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Expected Total
                </span>
                <span className="text-2xl font-black text-emerald-700">
                  NPR {expectedAmount}
                </span>
                <span className="text-[10px] text-slate-500 block mt-0.5">
                  Includes all items & delivery charges
                </span>
              </div>
            </div>

            {/* Accepted Digital Payment Methods */}
            <div className="space-y-2 pt-2 border-t border-emerald-100/80">
              <span className="text-xs font-bold text-slate-700 block">
                Accepted Payment Methods via Support:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-white border border-emerald-200 text-slate-800 text-xs font-bold shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  <span>eSewa</span>
                </span>
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-white border border-purple-200 text-slate-800 text-xs font-bold shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                  <span>Khalti</span>
                </span>
                <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-white border border-blue-200 text-slate-800 text-xs font-bold shadow-2xs">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  <span>Mobile Banking / Fonepay</span>
                </span>
              </div>
            </div>

            {/* Error Banner */}
            {whatsAppError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start space-x-2">
                <AlertCircle size={16} className="text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-bold">Coordination Error</p>
                  <p className="mt-0.5">{whatsAppError}</p>
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={handleInitiateWhatsApp}
                  disabled={isInitiatingWhatsApp}
                  className="bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-60 text-white font-extrabold px-6 py-3.5 rounded-2xl shadow-lg shadow-emerald-600/20 flex items-center justify-center space-x-2 text-sm transition-all cursor-pointer"
                >
                  {isInitiatingWhatsApp ? (
                    <>
                      <RotateCw size={18} className="animate-spin" />
                      <span>Connecting to WhatsApp...</span>
                    </>
                  ) : (
                    <>
                      <MessageCircle size={18} />
                      <span>Pay & Confirm via WhatsApp</span>
                      <ExternalLink size={14} className="opacity-70" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowFallbackModal(true)}
                  className="px-4 py-3 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer text-center"
                >
                  View Prepayment Instructions
                </button>
              </div>

              <p className="text-[11px] text-slate-500">
                Popup blocked or browser didn't redirect? Tap "View Prepayment Instructions" to copy order information or connect directly.
              </p>
            </div>
          </div>
        )}

        {/* Payment Verification Pending State (PAYMENT_PENDING) */}
        {orderStatus === 'PAYMENT_PENDING' && (
          <div className="bg-gradient-to-br from-amber-50 to-orange-50/40 border-2 border-amber-300/80 rounded-3xl p-6 sm:p-7 space-y-4 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center space-x-1.5 px-3 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold uppercase">
                  <Clock size={13} className="text-amber-700" />
                  <span>Payment Verification Pending</span>
                </div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  Reviewing Your Payment Slip
                </h2>
                <p className="text-xs text-slate-600 max-w-xl leading-relaxed">
                  FoodBari central support is reviewing your submitted payment slip. Once verified against our bank records, the parent order will unlock and restaurant orders will be forwarded for kitchen fulfillment.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleOpenWhatsAppChat}
                  disabled={isInitiatingWhatsApp}
                  className="bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:opacity-60 text-white font-bold px-4 py-2.5 rounded-xl shadow-md flex items-center justify-center space-x-1.5 text-xs transition-all cursor-pointer"
                >
                  {isInitiatingWhatsApp ? (
                    <>
                      <RotateCw size={14} className="animate-spin" />
                      <span>Connecting...</span>
                    </>
                  ) : (
                    <>
                      <MessageCircle size={15} />
                      <span>Re-open WhatsApp Chat</span>
                      <ExternalLink size={13} className="opacity-70" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowFallbackModal(true)}
                  className="bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold px-3.5 py-2.5 rounded-xl text-xs transition-colors cursor-pointer text-center"
                >
                  Slip Instructions
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Order Details & Summary Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* Left: Multi-Restaurant Sub-Orders with Independent Progress (7 Columns) */}
          <div className="md:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-base">
                Restaurant Sub-Orders ({subOrders.length})
              </h3>
              <span className="text-[11px] font-bold text-slate-400">
                Independent Kitchen Fulfillment
              </span>
            </div>

            {subOrders.length === 0 ? (
              <div className="bg-white p-6 rounded-3xl border border-slate-100 text-xs text-slate-400 text-center">
                No restaurant sub-orders recorded.
              </div>
            ) : (
              subOrders.map((so, idx) => {
                const restName = so.restaurantNameSnapshot || so.restaurantName || `Restaurant #${idx + 1}`;
                const items = so.items || so.orderItems || [];
                const subtotal = Number(so.subtotalAmount ?? so.subtotal ?? 0);
                const delivery = Number(so.deliveryCharge ?? so.deliveryFee ?? 0);
                const subTotalAmount = Number(so.totalAmount ?? (subtotal + delivery));
                const soStatus = so.subOrderStatus || so.status || 'PENDING_FORWARD';
                const soDetails = getSubOrderStatusDetails(soStatus);

                return (
                  <div key={so.id || idx} className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                    {/* Sub-Order Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div className="flex items-center space-x-2.5">
                        <div className="w-8 h-8 rounded-xl bg-orange-50 text-[#FF6500] flex items-center justify-center">
                          <Store size={16} />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-sm">{restName}</h4>
                          <p className="text-[10px] text-slate-400 font-medium">Sub-Order #{so.id ? so.id.slice(0, 8) : idx + 1}</p>
                        </div>
                      </div>
                      <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${soDetails.badgeClass}`}>
                        {soDetails.label}
                      </span>
                    </div>

                    {/* Sub-Order Independent Progress Section */}
                    {soDetails.isNegative ? (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-start space-x-2 text-xs text-rose-800">
                        <XCircle size={15} className="text-rose-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">{soDetails.label}</span>
                          <p className="mt-0.5 text-[11px] text-rose-700">{soDetails.description}</p>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-slate-50/80 p-3 rounded-2xl border border-slate-100/80 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                          <span>Kitchen Status:</span>
                          <span className="text-[#FF6500]">{soDetails.label}</span>
                        </div>
                        {/* Independent Stepper Bar */}
                        <div className="relative flex items-center justify-between pt-1 pb-1">
                          <div className="absolute left-2 right-2 top-1/2 -translate-y-1/2 h-1 bg-slate-200 z-0">
                            <div 
                              className="h-full bg-emerald-500 transition-all duration-300"
                              style={{ 
                                width: `${Math.min(100, Math.max(0, (soDetails.stepIndex / 6) * 100))}%` 
                              }}
                            />
                          </div>
                          {SUB_ORDER_PROGRESSION_STEPS.map((step, sIdx) => {
                            const isPassed = soDetails.stepIndex > sIdx;
                            const isCurrent = soDetails.stepIndex === sIdx;
                            return (
                              <div key={step.key} className="relative z-10 flex flex-col items-center group" title={step.label}>
                                <div className={`w-3.5 h-3.5 rounded-full flex items-center justify-center transition-all ${
                                  isPassed 
                                    ? 'bg-emerald-500 text-white' 
                                    : isCurrent 
                                    ? 'bg-[#FF6500] ring-4 ring-orange-100' 
                                    : 'bg-slate-300'
                                }`}>
                                  {isPassed && <Check size={8} />}
                                </div>
                                <span className={`text-[9px] mt-1 hidden sm:block ${isCurrent ? 'font-black text-[#FF6500]' : 'text-slate-400'}`}>
                                  {step.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                        <p className="text-[10px] text-slate-500 leading-tight pt-0.5">
                          {soDetails.description}
                        </p>
                      </div>
                    )}

                    {/* Items List */}
                    <div className="space-y-2 pt-1">
                      {items.map((item, itemIdx) => {
                        const itName = item.itemNameSnapshot || item.name;
                        const itQty = item.quantity || 1;
                        const itPrice = Number(item.totalPrice ?? ((item.unitPriceSnapshot ?? item.unitPrice ?? 0) * itQty));

                        return (
                          <div key={item.id || itemIdx} className="flex items-center justify-between text-xs font-semibold pl-1">
                            <div className="flex items-center space-x-2">
                              <span className="font-bold text-[#FF6500]">{itQty}x</span>
                              <span className="text-slate-800">{itName}</span>
                            </div>
                            <span className="font-bold text-slate-900">Rs. {itPrice}</span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Sub-order subtotal & delivery fee */}
                    <div className="pt-2 border-t border-slate-100 text-[11px] font-semibold text-slate-500 space-y-1">
                      <div className="flex justify-between">
                        <span>Items Subtotal</span>
                        <span className="text-slate-800 font-bold">Rs. {subtotal}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Restaurant Delivery Fee</span>
                        <span className="text-emerald-600 font-bold">
                          {delivery === 0 ? 'FREE' : `Rs. ${delivery}`}
                        </span>
                      </div>
                      <div className="flex justify-between font-extrabold text-slate-900 pt-1 border-t border-slate-50">
                        <span>Sub-Order Total</span>
                        <span className="text-[#FF6500]">Rs. {subTotalAmount}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {/* Overall Order Summary */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Grand Total</h4>
              <div className="flex justify-between items-center text-lg font-extrabold text-slate-900">
                <span>Total Amount Payable</span>
                <span className="text-2xl font-black text-[#FF6500]">Rs. {order.totalAmount}</span>
              </div>
            </div>
          </div>

          {/* Right: Delivery Snapshot & Payment Verification (5 Columns) */}
          <div className="md:col-span-5 space-y-4">
            
            {/* Delivery Snapshot */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-3">
              <h3 className="font-extrabold text-slate-900 text-sm border-b border-slate-100 pb-2 flex items-center space-x-2">
                <MapPin size={16} className="text-[#FF6500]" />
                <span>Delivery Address Snapshot</span>
              </h3>

              <div className="space-y-2 text-xs font-medium text-slate-600">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Address</span>
                  <span className="text-slate-800 font-semibold">{fullAddress}</span>
                </div>

                {landmark && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Landmark</span>
                    <span className="text-slate-700">{landmark}</span>
                  </div>
                )}

                {customerNotes && (
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Customer Notes</span>
                    <span className="text-slate-700 italic bg-amber-50/60 p-2 rounded-xl block border border-amber-100">
                      "{customerNotes}"
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Payment Verification Status */}
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-3">
              <h3 className="font-extrabold text-slate-900 text-sm border-b border-slate-100 pb-2 flex items-center space-x-2">
                <CreditCard size={16} className="text-[#FF6500]" />
                <span>Payment Verification</span>
              </h3>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Expected Total:</span>
                  <span className="font-bold text-slate-900">
                    NPR {expectedAmount}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-slate-500 font-medium">Verification State:</span>
                  <span className={`font-extrabold px-2.5 py-0.5 rounded-full text-[10px] border ${paymentDetails.badgeClass}`}>
                    {paymentDetails.label}
                  </span>
                </div>

                {order.whatsappUrl && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">WhatsApp Coordination:</span>
                    <button
                      type="button"
                      onClick={handleOpenWhatsAppChat}
                      className="text-emerald-700 hover:text-emerald-800 font-bold inline-flex items-center space-x-1 text-xs cursor-pointer"
                    >
                      <span>Open Chat</span>
                      <ExternalLink size={12} />
                    </button>
                  </div>
                )}

                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600 leading-relaxed">
                  {paymentDetails.description}
                </div>
              </div>
            </div>

            {/* Support Card */}
            <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center">
                  <Headphones size={18} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-xs">Need help?</h4>
                  <p className="text-[11px] text-slate-400">Order reference: {order.id ? order.id.slice(0, 8) : '------'}...</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setShowFallbackModal(true)}
                className="text-xs font-bold text-[#FF6500] hover:underline shrink-0 cursor-pointer"
              >
                Coordination Details
              </button>
            </div>

          </div>

        </div>

        {/* WhatsApp Handoff Fallback Modal */}
        <WhatsAppHandoffModal
          isOpen={showFallbackModal}
          onClose={() => setShowFallbackModal(false)}
          order={order}
          whatsappUrl={order?.whatsappUrl}
        />

      </div>
    </UserLayout>
  );
}
