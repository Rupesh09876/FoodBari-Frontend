import React, { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';

export default function RejectOrderModal({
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
      setError('A rejection reason is strictly required by the backend');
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
            <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <AlertCircle size={22} />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Reject Incoming Order</h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Kitchen Rejection Workflow</p>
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

        {/* Warning Banner */}
        <div className="p-3 bg-rose-50 border border-rose-100 text-rose-800 text-xs rounded-2xl leading-relaxed font-medium">
          Rejecting Sub-Order <strong>{subOrder.id?.slice(0, 8)}...</strong> will automatically trigger an immutable customer refund request for <strong>Rs. {Number(subOrder.totalAmount).toFixed(2)}</strong>.
        </div>

        {error && (
          <div className="p-3 bg-rose-100 text-rose-700 text-xs rounded-xl font-bold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Rejection Reason <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              required
              placeholder="e.g. Kitchen ingredients exhausted / Overloaded during rush hour"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={isLoading}
              maxLength={500}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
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
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/20 transition-all flex items-center space-x-2 disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : null}
              <span>Confirm Rejection & Refund</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

