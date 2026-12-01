import React, { useState, useEffect } from 'react';
import { X, CheckCircle, ShieldCheck } from 'lucide-react';

const PAYMENT_METHODS = [
  { value: 'ESEWA', label: 'eSewa Digital Wallet' },
  { value: 'KHALTI', label: 'Khalti Digital Wallet' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer (IPS/ConnectIPS)' },
  { value: 'OTHER_MANUAL', label: 'Other Manual / Cash Collection' },
];

export default function RecordReceiptModal({
  isOpen,
  onClose,
  onSubmit,
  payment = null,
  isLoading = false,
}) {
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('ESEWA');
  const [transactionReference, setTransactionReference] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (payment) {
      // Default amount to outstanding amount or base expected amount
      const defaultAmt = payment.outstandingAmount ?? payment.baseExpectedAmount ?? 0;
      setAmount(Number(defaultAmt).toFixed(2));
      setTransactionReference('');
      setNotes('');
      setError(null);
    }
  }, [payment, isOpen]);

  if (!isOpen || !payment) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    const parsedAmt = parseFloat(amount);
    if (isNaN(parsedAmt) || parsedAmt <= 0) {
      setError('Amount must be a valid number greater than 0');
      return;
    }

    if (!transactionReference.trim()) {
      setError('Transaction reference (e.g. eSewa Txn ID, Bank Ref) is required');
      return;
    }

    onSubmit({
      amount: parsedAmt,
      paymentMethod,
      transactionReference: transactionReference.trim(),
      notes: notes.trim() || null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-scaleUp">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Record Verified Receipt</h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Append to Immutable Cash Ledger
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

        {/* Financial Context Banner */}
        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Payment ID:</span>
            <span className="font-mono text-slate-700 font-bold">{payment.id?.slice(0, 8)}...</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Expected Order Total:</span>
            <span className="font-bold text-slate-800">
              Rs. {Number(payment.baseExpectedAmount ?? 0).toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Outstanding Balance:</span>
            <span className="font-extrabold text-[#FF6500]">
              Rs. {Number(payment.outstandingAmount ?? payment.baseExpectedAmount ?? 0).toFixed(2)}
            </span>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs rounded-xl font-medium">
            {error}
          </div>
        )}

        {/* Verification Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Receipt Amount (NPR) <span className="text-rose-500">*</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={isLoading}
              required
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF6500]/20 focus:border-[#FF6500]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Payment Method <span className="text-rose-500">*</span>
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              disabled={isLoading}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF6500]/20 focus:border-[#FF6500] bg-white"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Transaction / Slip Reference <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. TXN-99881122 or Bank Ref Code"
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
              disabled={isLoading}
              required
              maxLength={100}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF6500]/20 focus:border-[#FF6500]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Admin Audit Notes (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Verified against WhatsApp screenshot on +977-9800000000"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={isLoading}
              maxLength={500}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF6500]/20 focus:border-[#FF6500]"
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
              disabled={isLoading}
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-600/20 transition-all flex items-center space-x-2 disabled:opacity-50"
            >
              {isLoading ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <CheckCircle size={15} />
              )}
              <span>Approve & Record Receipt</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

