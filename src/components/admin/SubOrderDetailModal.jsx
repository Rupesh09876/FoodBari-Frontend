import React, { useState } from 'react';
import { X, ShoppingBag, CheckCircle, AlertTriangle, Truck } from 'lucide-react';

export default function SubOrderDetailModal({
  isOpen,
  onClose,
  subOrder,
  onUpdateStatus,
  isLoading = false,
}) {
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelPrompt, setShowCancelPrompt] = useState(false);

  if (!isOpen || !subOrder) return null;

  const items = subOrder.orderItems || subOrder.items || [];

  const handleDeliver = () => {
    onUpdateStatus(subOrder.id, 'DELIVERED');
  };

  const handleConfirmCancel = () => {
    if (!cancelReason.trim()) return;
    onUpdateStatus(subOrder.id, 'CANCELLED', cancelReason.trim());
    setShowCancelPrompt(false);
    setCancelReason('');
  };

  const canMarkDelivered = subOrder.subOrderStatus === 'OUT_FOR_DELIVERY';
  const canCancel =
    subOrder.subOrderStatus === 'ACCEPTED' || subOrder.subOrderStatus === 'PREPARING';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 space-y-6 max-h-[90vh] overflow-y-auto animate-scaleUp">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-orange-50 text-[#FF6500] flex items-center justify-center shrink-0">
              <ShoppingBag size={22} />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-black text-slate-900">
                  {subOrder.restaurantNameSnapshot || 'Restaurant Sub-Order'}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                  {subOrder.subOrderStatus}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">ID: {subOrder.id}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Financial Overview */}
        <div className="grid grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
          <div>
            <span className="text-slate-400 block font-medium">Subtotal</span>
            <span className="font-extrabold text-slate-800 text-sm">
              Rs. {Number(subOrder.subtotalAmount ?? 0).toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Delivery Fee</span>
            <span className="font-extrabold text-slate-800 text-sm">
              Rs. {Number(subOrder.deliveryCharge ?? 0).toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Total Amount</span>
            <span className="font-extrabold text-[#FF6500] text-sm">
              Rs. {Number(subOrder.totalAmount ?? 0).toFixed(2)}
            </span>
          </div>
        </div>

        {/* Items List */}
        <div className="space-y-3">
          <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider">
            Order Items ({items.length})
          </h4>
          <div className="space-y-2">
            {items.map((item, idx) => (
              <div
                key={item.id || idx}
                className="p-3 rounded-xl border border-slate-100 bg-white flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-slate-800">{item.nameSnapshot || item.name}</span>
                  <span className="text-slate-400 block text-[11px]">
                    Quantity: {item.quantity} × Rs. {Number(item.priceSnapshot ?? item.price ?? 0).toFixed(2)}
                  </span>
                </div>
                <span className="font-extrabold text-slate-800">
                  Rs. {(item.quantity * Number(item.priceSnapshot ?? item.price ?? 0)).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Cancellation Reason Prompt */}
        {showCancelPrompt && (
          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl space-y-3 text-xs">
            <div className="flex items-center space-x-2 text-rose-700 font-bold">
              <AlertTriangle size={16} />
              <span>Emergency Admin Cancellation</span>
            </div>
            <p className="text-slate-600 leading-relaxed font-medium">
              Cancelling an accepted or preparing sub-order will automatically generate an immutable Refund Request for this restaurant portion.
            </p>
            <input
              type="text"
              placeholder="Reason for cancellation (required)"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-rose-500/20"
            />
            <div className="flex items-center justify-end space-x-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCancelPrompt(false)}
                className="px-3 py-1.5 text-slate-600 hover:bg-rose-100/50 rounded-lg font-bold"
              >
                Abort
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={!cancelReason.trim() || isLoading}
                className="px-3 py-1.5 bg-rose-600 text-white rounded-lg font-bold disabled:opacity-50"
              >
                Confirm Cancellation & Issue Refund
              </button>
            </div>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <div className="flex items-center space-x-2">
            {canCancel && !showCancelPrompt && (
              <button
                type="button"
                onClick={() => setShowCancelPrompt(true)}
                disabled={isLoading}
                className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors"
              >
                Cancel Sub-Order
              </button>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Close
            </button>
            {canMarkDelivered && (
              <button
                type="button"
                onClick={handleDeliver}
                disabled={isLoading}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition-all flex items-center space-x-1.5 disabled:opacity-50"
              >
                <Truck size={14} />
                <span>Mark Delivered</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

