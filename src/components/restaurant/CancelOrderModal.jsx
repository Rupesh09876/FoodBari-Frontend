import React, { useState } from 'react';
import { X, AlertTriangle } from 'lucide-react';

export default function CancelOrderModal({
  isOpen,
  onClose,
  onConfirm,
  subOrder = null,
  isLoading = false,
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);

  if (!isOpen || !subOrder) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('A cancellation reason is required');
      return;
    }
    onConfirm(subOrder.id, reason.trim());
    setReason('');
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-scaleUp">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <AlertTriangle size={22} />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Emergency Kitchen Cancellation</h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">V2.5 Cancellation Policy</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-2xl leading-relaxed font-medium">
          Cancelling an active sub-order in <strong>{subOrder.subOrderStatus}</strong> will release customer funds and record an automatic refund commitment for <strong>Rs. {Number(subOrder.totalAmount).toFixed(2)}</strong>.
        </div>

        {error && (
          <div className="p-3 bg-rose-100 text-rose-700 text-xs rounded-xl font-bold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Reason for Cancellation <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              placeholder="e.g. Kitchen equipment malfunction / Power outage"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={isLoading}
              maxLength={500}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !reason.trim()}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 shadow-md shadow-amber-600/20 transition-all flex items-center space-x-2 disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : null}
              <span>Cancel Order & Refund</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

