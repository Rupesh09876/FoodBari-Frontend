import React, { useState, useEffect } from 'react';
import { X, RotateCcw, AlertTriangle } from 'lucide-react';

export default function RecordReversalModal({
  isOpen,
  onClose,
  onSubmit,
  payment = null,
  isLoading = false,
}) {
  const [targetTransactionId, setTargetTransactionId] = useState('');
  const [amount, setAmount] = useState('');
  const [reversalReference, setReversalReference] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);

  const receiptTransactions = (payment?.transactions || []).filter(
    (t) => t.type === 'RECEIPT'
  );

  useEffect(() => {
    if (receiptTransactions.length > 0) {
      setTargetTransactionId(receiptTransactions[0].id);
      setAmount(Number(receiptTransactions[0].amount).toFixed(2));
    } else {
      setTargetTransactionId('');
      setAmount('');
    }
    setReversalReference('');
    setReason('');
    setError(null);
  }, [payment, isOpen]);

  if (!isOpen || !payment) return null;

  const handleSelectTransaction = (txnId) => {
    setTargetTransactionId(txnId);
    const selected = receiptTransactions.find((t) => t.id === txnId);
    if (selected) {
      setAmount(Number(selected.amount).toFixed(2));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    if (!targetTransactionId) {
      setError('Please select a target receipt transaction to reverse');
      return;
    }

    const parsedAmt = parseFloat(amount);
    if (isNaN(parsedAmt) || parsedAmt <= 0) {
      setError('Amount must be a valid number greater than 0');
      return;
    }

    if (!reversalReference.trim()) {
      setError('Reversal reference is required');
      return;
    }

    if (!reason.trim()) {
      setError('Reversal reason is required');
      return;
    }

    onSubmit({
      targetTransactionId,
      amount: parsedAmt,
      reversalReference: reversalReference.trim(),
      reason: reason.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-scaleUp">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <RotateCcw size={22} />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Record Payment Reversal</h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Append Reversal to Immutable Cash Ledger
              </p>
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
        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-2xl flex items-start space-x-2.5">
          <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed font-medium">
            Recording a reversal decreases net cash received and may restore payment verification to PENDING or PARTIALLY_PAID.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

        {/* Reversal Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Select Target Receipt Transaction <span className="text-rose-500">*</span>
            </label>
            {receiptTransactions.length === 0 ? (
              <p className="text-xs text-rose-600 italic">No receipt transactions found to reverse.</p>
            ) : (
              <select
                value={targetTransactionId}
                onChange={(e) => handleSelectTransaction(e.target.value)}
                disabled={isLoading}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 bg-white"
              >
                {receiptTransactions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.paymentMethod} — Rs. {Number(t.amount).toFixed(2)} (Ref: {t.transactionReference})
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Reversal Amount (NPR) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={isLoading}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Reversal Reference Code <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. REV-2026-001 or Chargeback Ref"
              value={reversalReference}
              onChange={(e) => setReversalReference(e.target.value)}
              disabled={isLoading}
              required
              maxLength={100}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Reason for Reversal <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Fraudulent transaction / Disputed bank transfer"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={isLoading}
              required
              maxLength={500}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-3">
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
              disabled={isLoading || receiptTransactions.length === 0}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-lg shadow-rose-600/20 transition-all flex items-center space-x-2 disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <RotateCcw size={15} />
              )}
              <span>Record Reversal</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

