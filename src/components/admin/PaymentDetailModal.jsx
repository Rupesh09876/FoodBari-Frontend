import React from 'react';
import { X, CreditCard, CheckCircle, Clock, RotateCcw, AlertCircle } from 'lucide-react';

export default function PaymentDetailModal({
  isOpen,
  onClose,
  payment,
  onRecordReceipt,
  onRecordReversal,
}) {
  if (!isOpen || !payment) return null;

  const transactions = payment.transactions || [];
  const adjustments = payment.adjustments || [];
  const refundRequests = payment.refundRequests || [];

  const getStatusBadge = (status) => {
    switch (status) {
      case 'VERIFIED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'OVERPAID':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'PARTIALLY_PAID':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'PENDING':
        return 'bg-orange-50 text-[#FF6500] border-orange-200';
      case 'FAILED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'REFUNDED':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
      <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 space-y-6 max-h-[90vh] overflow-y-auto animate-scaleUp">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-orange-50 text-[#FF6500] flex items-center justify-center shrink-0">
              <CreditCard size={22} />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-black text-slate-900">Payment Ledger & Details</h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${getStatusBadge(
                    payment.verificationStatus
                  )}`}
                >
                  {payment.verificationStatus}
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-0.5">ID: {payment.id}</p>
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

        {/* 11 Dimensions Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs">
          <div>
            <span className="text-slate-400 block font-medium">Expected Amount</span>
            <span className="font-extrabold text-slate-800 text-sm">
              Rs. {Number(payment.baseExpectedAmount ?? 0).toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Net Cash Received</span>
            <span className="font-extrabold text-emerald-600 text-sm">
              Rs. {Number(payment.actualNetCashReceived ?? payment.totalActualReceipts ?? 0).toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Outstanding</span>
            <span className="font-extrabold text-[#FF6500] text-sm">
              Rs. {Number(payment.outstandingAmount ?? 0).toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block font-medium">Overpayment</span>
            <span className="font-extrabold text-purple-600 text-sm">
              Rs. {Number(payment.overpaymentAmount ?? 0).toFixed(2)}
            </span>
          </div>
        </div>

        {/* Related Parent Order Info */}
        {payment.parentOrder && (
          <div className="p-3.5 bg-orange-50/50 rounded-2xl border border-orange-100 text-xs flex items-center justify-between">
            <div>
              <span className="text-slate-500 font-medium">Associated Parent Order: </span>
              <span className="font-mono font-bold text-slate-800">
                {payment.parentOrder.id?.slice(0, 8)}...
              </span>
            </div>
            <span className="px-2 py-0.5 rounded-md font-bold text-[10px] bg-white text-orange-600 border border-orange-200">
              {payment.parentOrder.parentOrderStatus}
            </span>
          </div>
        )}

        {/* Immutable Transaction Ledger */}
        <div className="space-y-3">
          <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider">
            Immutable Transaction Ledger ({transactions.length})
          </h4>
          {transactions.length === 0 ? (
            <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
              No transactions recorded yet in this payment ledger.
            </div>
          ) : (
            <div className="space-y-2">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3 rounded-xl border border-slate-100 hover:border-slate-200 bg-white flex items-center justify-between text-xs"
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        tx.type === 'RECEIPT'
                          ? 'bg-emerald-50 text-emerald-600'
                          : tx.type === 'REVERSAL'
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-purple-50 text-purple-600'
                      }`}
                    >
                      {tx.type === 'RECEIPT' ? (
                        <CheckCircle size={14} />
                      ) : (
                        <RotateCcw size={14} />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-800">{tx.type}</span>
                        <span className="text-[10px] px-1.5 py-0.2 bg-slate-100 rounded text-slate-600 font-medium">
                          {tx.paymentMethod}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">
                        Ref: {tx.transactionReference}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`font-extrabold block ${
                        tx.type === 'RECEIPT' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {tx.type === 'RECEIPT' ? '+' : '-'} Rs. {Number(tx.amount).toFixed(2)}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(tx.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Adjustments & Refund Requests if present */}
        {refundRequests.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider">
              Linked Refund Requests ({refundRequests.length})
            </h4>
            <div className="space-y-1.5">
              {refundRequests.map((rf) => (
                <div
                  key={rf.id}
                  className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs flex items-center justify-between"
                >
                  <span className="font-medium text-slate-700">Refund: Rs. {Number(rf.amount).toFixed(2)}</span>
                  <span className="font-bold text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                    {rf.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Modal Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <div className="flex items-center space-x-2">
            {transactions.some((t) => t.type === 'RECEIPT') && onRecordReversal && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRecordReversal(payment);
                }}
                className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors"
              >
                Record Reversal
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
            {payment.verificationStatus !== 'VERIFIED' && onRecordReceipt && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRecordReceipt(payment);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/20 transition-all flex items-center space-x-1.5"
              >
                <CheckCircle size={14} />
                <span>Verify Payment</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

