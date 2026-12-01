import React, { useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  Search,
  Filter,
  CheckCircle,
  RotateCcw,
  Eye,
  RefreshCw,
  Clock,
  AlertCircle,
} from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { adminPaymentService } from '../../services/adminPaymentService';
import RecordReceiptModal from '../../components/admin/RecordReceiptModal';
import RecordReversalModal from '../../components/admin/RecordReversalModal';
import PaymentDetailModal from '../../components/admin/PaymentDetailModal';
import { useToast } from '../../context/ToastContext';

export default function AdminPayments() {
  const { showToast } = useToast();
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] = useState(null);
  const [selectedPaymentForReversal, setSelectedPaymentForReversal] = useState(null);
  const [selectedPaymentForDetail, setSelectedPaymentForDetail] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchPayments = useCallback(async (page = 1) => {
    setIsLoading(true);
    try {
      const data = await adminPaymentService.getPendingPayments({ page, limit: 10 });
      setPayments(data.payments || []);
      if (data.pagination) {
        setPagination({
          page: data.pagination.page,
          limit: data.pagination.limit,
          total: data.pagination.total,
          totalPages: data.pagination.totalPages,
        });
      }
    } catch (err) {
      showToast(err.message || 'Failed to fetch pending payments', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchPayments(pagination.page);
  }, [fetchPayments, pagination.page]);

  const handleRecordReceipt = async (formData) => {
    if (!selectedPaymentForReceipt) return;
    setIsSubmitting(true);
    try {
      await adminPaymentService.recordReceipt(selectedPaymentForReceipt.id, formData);
      showToast('Payment receipt recorded and verified successfully', 'success');
      setSelectedPaymentForReceipt(null);
      await fetchPayments(pagination.page);
    } catch (err) {
      showToast(err.message || 'Failed to record receipt', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRecordReversal = async (formData) => {
    if (!selectedPaymentForReversal) return;
    setIsSubmitting(true);
    try {
      await adminPaymentService.recordReversal(selectedPaymentForReversal.id, formData);
      showToast('Payment reversal recorded successfully in immutable ledger', 'success');
      setSelectedPaymentForReversal(null);
      await fetchPayments(pagination.page);
    } catch (err) {
      showToast(err.message || 'Failed to record reversal', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInspectDetail = async (paymentId) => {
    try {
      const fullPayment = await adminPaymentService.getPaymentById(paymentId);
      setSelectedPaymentForDetail(fullPayment);
    } catch (err) {
      showToast(err.message || 'Failed to load payment details', 'error');
    }
  };

  // Client-side search filtering across current page records
  const filteredPayments = payments.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.id?.toLowerCase().includes(q) ||
      p.parentOrderId?.toLowerCase().includes(q) ||
      String(p.baseExpectedAmount).includes(q)
    );
  });

  return (
    <AdminLayout
      title="Payment Verification & Cash Ledger"
      subtitle="Verify customer prepayments, inspect transactions, and maintain ledger integrity."
    >
      <div className="space-y-6">
        {/* Search & Actions Bar */}
        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Payment ID or Order ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF6500]/20 focus:border-[#FF6500]"
            />
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => fetchPayments(pagination.page)}
              disabled={isLoading}
              className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors flex items-center space-x-1.5 shadow-sm disabled:opacity-50"
            >
              <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
              <span>Refresh Queue</span>
            </button>
          </div>
        </div>

        {/* Payments Table Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                Pending Verification Queue ({pagination.total})
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Payments with verification status PENDING or PARTIALLY_PAID
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="py-20 text-center text-xs text-slate-400">Loading payment queue...</div>
          ) : filteredPayments.length === 0 ? (
            <div className="py-20 text-center space-y-3 border-dashed rounded-2xl mx-6 my-6 border border-slate-200">
              <CheckCircle size={32} className="mx-auto text-emerald-500" />
              <h4 className="text-sm font-bold text-slate-800">No Pending Payments Found</h4>
              <p className="text-xs text-slate-400">
                All customer orders have been verified or no records match your filter query.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-400 font-black uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-5">Payment & Order ID</th>
                    <th className="py-3 px-5">Expected</th>
                    <th className="py-3 px-5">Actual Net</th>
                    <th className="py-3 px-5">Outstanding</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5">Initiated At</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-mono font-bold text-slate-800">
                          {p.id?.slice(0, 10)}...
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          Order: {p.parentOrderId?.slice(0, 10)}...
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-bold text-slate-800">
                        Rs. {Number(p.baseExpectedAmount ?? 0).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-5 font-bold text-emerald-600">
                        Rs. {Number(p.actualNetCashReceived ?? p.totalActualReceipts ?? 0).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-5 font-extrabold text-[#FF6500]">
                        Rs. {Number(p.outstandingAmount ?? p.baseExpectedAmount ?? 0).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-5">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border bg-orange-50 text-[#FF6500] border-orange-200">
                          {p.verificationStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-slate-500 text-[11px]">
                        {new Date(p.createdAt).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                        })}{' '}
                        •{' '}
                        {new Date(p.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3.5 px-5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleInspectDetail(p.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-[11px] transition-colors"
                          title="Inspect Ledger & Transactions"
                        >
                          <Eye size={13} className="inline mr-1" />
                          <span>Ledger</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedPaymentForReceipt(p)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-sm transition-all"
                        >
                          <CheckCircle size={13} className="inline mr-1" />
                          <span>Verify</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination Footer */}
          {pagination.totalPages > 1 && (
            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-medium">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} records)
              </span>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                  disabled={pagination.page <= 1 || isLoading}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                  disabled={pagination.page >= pagination.totalPages || isLoading}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Record Receipt Modal */}
      <RecordReceiptModal
        isOpen={Boolean(selectedPaymentForReceipt)}
        onClose={() => setSelectedPaymentForReceipt(null)}
        onSubmit={handleRecordReceipt}
        payment={selectedPaymentForReceipt}
        isLoading={isSubmitting}
      />

      {/* Record Reversal Modal */}
      <RecordReversalModal
        isOpen={Boolean(selectedPaymentForReversal)}
        onClose={() => setSelectedPaymentForReversal(null)}
        onSubmit={handleRecordReversal}
        payment={selectedPaymentForReversal}
        isLoading={isSubmitting}
      />

      {/* Payment Details & Immutable Ledger Modal */}
      <PaymentDetailModal
        isOpen={Boolean(selectedPaymentForDetail)}
        onClose={() => setSelectedPaymentForDetail(null)}
        payment={selectedPaymentForDetail}
        onRecordReceipt={(p) => setSelectedPaymentForReceipt(p)}
        onRecordReversal={(p) => setSelectedPaymentForReversal(p)}
      />
    </AdminLayout>
  );
}

