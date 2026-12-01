import React, { useState, useEffect, useCallback } from 'react';
import {
  RotateCcw,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  Search,
  Filter,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { adminRefundService } from '../../services/adminRefundService';
import ConfirmationModal from '../../components/admin/ConfirmationModal';
import { useToast } from '../../context/ToastContext';

const REFUND_METHODS = [
  { value: 'ESEWA', label: 'eSewa Digital Wallet' },
  { value: 'KHALTI', label: 'Khalti Digital Wallet' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer (ConnectIPS)' },
  { value: 'OTHER_MANUAL', label: 'Other Manual Return' },
];

export default function AdminRefunds() {
  const { showToast } = useToast();
  const [refunds, setRefunds] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [activeTab, setActiveTab] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Action Modals State
  const [processModalRefund, setProcessModalRefund] = useState(null);
  const [completeModalRefund, setCompleteModalRefund] = useState(null);
  const [failModalRefund, setFailModalRefund] = useState(null);
  const [retryModalRefund, setRetryModalRefund] = useState(null);
  const [cancelModalRefund, setCancelModalRefund] = useState(null);

  // Form states for modal inputs
  const [completeMethod, setCompleteMethod] = useState('ESEWA');
  const [completeReference, setCompleteReference] = useState('');
  const [completeNotes, setCompleteNotes] = useState('');
  const [failureReason, setFailureReason] = useState('');
  const [cancellationReason, setCancellationReason] = useState('');

  const fetchRefunds = useCallback(
    async (page = 1, status = activeTab) => {
      setIsLoading(true);
      try {
        const queryParams = { page, limit: 10 };
        if (status !== 'ALL') {
          queryParams.status = status;
        }

        const data = await adminRefundService.listRefunds(queryParams);
        setRefunds(data.refunds || []);
        if (data.pagination) {
          setPagination({
            page: data.pagination.page,
            limit: data.pagination.limit,
            total: data.pagination.total,
            totalPages: data.pagination.totalPages,
          });
        }
      } catch (err) {
        showToast(err.message || 'Failed to fetch refunds', 'error');
      } finally {
        setIsLoading(false);
      }
    },
    [activeTab, showToast]
  );

  useEffect(() => {
    fetchRefunds(pagination.page, activeTab);
  }, [fetchRefunds, pagination.page, activeTab]);

  const handleTabChange = (status) => {
    setActiveTab(status);
    setPagination((p) => ({ ...p, page: 1 }));
  };

  // 1. Process Refund (PENDING -> PROCESSING)
  const handleProcessRefund = async () => {
    if (!processModalRefund) return;
    setIsSubmitting(true);
    try {
      await adminRefundService.processRefund(processModalRefund.id);
      showToast('Refund request transitioned to PROCESSING', 'success');
      setProcessModalRefund(null);
      await fetchRefunds(pagination.page);
    } catch (err) {
      showToast(err.message || 'Failed to process refund', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 2. Complete Refund (PROCESSING -> COMPLETED)
  const handleCompleteRefund = async () => {
    if (!completeModalRefund) return;
    if (!completeReference.trim()) {
      showToast('Refund transaction reference is required', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await adminRefundService.completeRefund(completeModalRefund.id, {
        refundMethod: completeMethod,
        refundReference: completeReference.trim(),
        notes: completeNotes.trim() || null,
      });
      showToast('Refund completed and recorded in ledger successfully', 'success');
      setCompleteModalRefund(null);
      setCompleteReference('');
      setCompleteNotes('');
      await fetchRefunds(pagination.page);
    } catch (err) {
      showToast(err.message || 'Failed to complete refund', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3. Fail Refund (PROCESSING -> FAILED)
  const handleFailRefund = async () => {
    if (!failModalRefund) return;
    if (!failureReason.trim()) {
      showToast('Failure reason is required', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await adminRefundService.failRefund(failModalRefund.id, {
        failureReason: failureReason.trim(),
      });
      showToast('Refund marked as FAILED and commitments released', 'info');
      setFailModalRefund(null);
      setFailureReason('');
      await fetchRefunds(pagination.page);
    } catch (err) {
      showToast(err.message || 'Failed to record failure', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 4. Retry Refund (FAILED -> PROCESSING)
  const handleRetryRefund = async () => {
    if (!retryModalRefund) return;
    setIsSubmitting(true);
    try {
      await adminRefundService.retryRefund(retryModalRefund.id);
      showToast('Refund retry initiated into PROCESSING status', 'success');
      setRetryModalRefund(null);
      await fetchRefunds(pagination.page);
    } catch (err) {
      showToast(err.message || 'Failed to retry refund', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // 5. Cancel Refund (FAILED -> Archived cancellation)
  const handleCancelRefund = async () => {
    if (!cancelModalRefund) return;
    if (!cancellationReason.trim()) {
      showToast('Cancellation reason is required', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await adminRefundService.cancelRefund(cancelModalRefund.id, {
        cancellationReason: cancellationReason.trim(),
      });
      showToast('Refund request permanently cancelled and archived', 'info');
      setCancelModalRefund(null);
      setCancellationReason('');
      await fetchRefunds(pagination.page);
    } catch (err) {
      showToast(err.message || 'Failed to cancel refund', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'PROCESSING':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'PENDING':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'FAILED':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <AdminLayout
      title="Refunds & Returns Management"
      subtitle="Review sub-order cancellation claims, process disbursements, and track settlements."
    >
      <div className="space-y-6">
        {/* Status Filter Tabs */}
        <div className="bg-white rounded-3xl p-3 border border-slate-200/80 shadow-sm flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center space-x-1.5 flex-wrap">
            {['ALL', 'PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => handleTabChange(tab)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === tab
                    ? 'bg-[#FF6500] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab === 'ALL' ? 'All Claims' : tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fetchRefunds(pagination.page)}
            disabled={isLoading}
            className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors flex items-center space-x-1.5 shadow-sm disabled:opacity-50"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Refunds Table */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                Refund Requests Queue ({pagination.total})
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Claims generated from rejected or cancelled restaurant sub-orders
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="py-20 text-center text-xs text-slate-400">Loading refund claims...</div>
          ) : refunds.length === 0 ? (
            <div className="py-20 text-center space-y-3 border-dashed rounded-2xl mx-6 my-6 border border-slate-200">
              <CheckCircle size={32} className="mx-auto text-emerald-500" />
              <h4 className="text-sm font-bold text-slate-800">No Refund Requests Found</h4>
              <p className="text-xs text-slate-400">
                There are no refund records matching status: {activeTab}.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-400 font-black uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-5">Refund & Order ID</th>
                    <th className="py-3 px-5">Refund Amount</th>
                    <th className="py-3 px-5">Reason</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5">Disbursement Details</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {refunds.map((rf) => (
                    <tr key={rf.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5 font-mono">
                        <div className="font-bold text-slate-800">{rf.id?.slice(0, 10)}...</div>
                        <div className="text-[11px] text-slate-400">
                          Order: {rf.parentOrderId?.slice(0, 10)}...
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-extrabold text-slate-900">
                        Rs. {Number(rf.amount).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-5 text-slate-600 max-w-[200px] truncate" title={rf.reason}>
                        {rf.reason}
                      </td>
                      <td className="py-3.5 px-5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${getStatusBadge(
                            rf.status
                          )}`}
                        >
                          {rf.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-slate-500 text-[11px]">
                        {rf.refundReference ? (
                          <span>
                            {rf.refundMethod} • Ref: {rf.refundReference}
                          </span>
                        ) : rf.failureReason ? (
                          <span className="text-rose-600 font-medium">Failed: {rf.failureReason}</span>
                        ) : (
                          <span className="text-slate-400 italic">Not disbursed yet</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right space-x-1.5">
                        {rf.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => setProcessModalRefund(rf)}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] shadow-sm transition-all"
                          >
                            Process Claim
                          </button>
                        )}

                        {rf.status === 'PROCESSING' && (
                          <>
                            <button
                              type="button"
                              onClick={() => setCompleteModalRefund(rf)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-sm transition-all"
                            >
                              Complete
                            </button>
                            <button
                              type="button"
                              onClick={() => setFailModalRefund(rf)}
                              className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-[11px] transition-colors"
                            >
                              Mark Failed
                            </button>
                          </>
                        )}

                        {rf.status === 'FAILED' && (
                          <>
                            <button
                              type="button"
                              onClick={() => setRetryModalRefund(rf)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] shadow-sm transition-all"
                            >
                              Retry
                            </button>
                            <button
                              type="button"
                              onClick={() => setCancelModalRefund(rf)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-[11px] transition-colors"
                            >
                              Archive
                            </button>
                          </>
                        )}

                        {rf.status === 'COMPLETED' && (
                          <span className="text-emerald-600 font-bold text-[11px]">Settled</span>
                        )}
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
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} claims)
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

      {/* Confirmation: Process Refund */}
      <ConfirmationModal
        isOpen={Boolean(processModalRefund)}
        onClose={() => setProcessModalRefund(null)}
        onConfirm={handleProcessRefund}
        title="Start Processing Refund?"
        message={`Transition refund ${processModalRefund?.id?.slice(
          0,
          8
        )}... for Rs. ${Number(processModalRefund?.amount ?? 0).toFixed(
          2
        )} to PROCESSING. This reserves funds and commits you as processor.`}
        confirmText="Start Processing"
        isLoading={isSubmitting}
      />

      {/* Complete Refund Modal */}
      {completeModalRefund && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-5 animate-scaleUp">
            <h3 className="text-lg font-black text-slate-900">Complete Refund Disbursement</h3>
            <p className="text-xs text-slate-500 font-medium">
              Record customer disbursement of Rs.{' '}
              <strong>{Number(completeModalRefund.amount).toFixed(2)}</strong>.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Disbursement Channel *</label>
                <select
                  value={completeMethod}
                  onChange={(e) => setCompleteMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-medium"
                >
                  {REFUND_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Disbursement Transaction Reference *
                </label>
                <input
                  type="text"
                  placeholder="e.g. REFUND-TXN-112233"
                  value={completeReference}
                  onChange={(e) => setCompleteReference(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Notes (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Sent via eSewa to customer mobile"
                  value={completeNotes}
                  onChange={(e) => setCompleteNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 font-medium"
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setCompleteModalRefund(null)}
                className="px-3 py-2 rounded-xl text-slate-600 font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCompleteRefund}
                disabled={isSubmitting || !completeReference.trim()}
                className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs disabled:opacity-50"
              >
                {isSubmitting ? 'Recording...' : 'Disburse & Complete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fail Refund Modal */}
      {failModalRefund && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4 animate-scaleUp">
            <h3 className="text-lg font-black text-rose-600">Mark Refund as Failed</h3>
            <p className="text-xs text-slate-500 font-medium">
              Record the failure reason. Refundable funds commitment will be safely released.
            </p>
            <input
              type="text"
              placeholder="e.g. Customer eSewa wallet number invalid / unreachable"
              value={failureReason}
              onChange={(e) => setFailureReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-rose-200 text-xs font-medium"
            />
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setFailModalRefund(null)}
                className="px-3 py-2 rounded-xl text-slate-600 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleFailRefund}
                disabled={isSubmitting || !failureReason.trim()}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs disabled:opacity-50"
              >
                {isSubmitting ? 'Recording...' : 'Mark Failed'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation: Retry Refund */}
      <ConfirmationModal
        isOpen={Boolean(retryModalRefund)}
        onClose={() => setRetryModalRefund(null)}
        onConfirm={handleRetryRefund}
        title="Retry Failed Refund?"
        message={`Retry failed refund ${retryModalRefund?.id?.slice(
          0,
          8
        )}... and re-reserve available funds.`}
        confirmText="Confirm Retry"
        isLoading={isSubmitting}
      />

      {/* Cancel Refund Modal */}
      {cancelModalRefund && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4 animate-scaleUp">
            <h3 className="text-lg font-black text-slate-900">Archive & Cancel Claim</h3>
            <p className="text-xs text-slate-500 font-medium">
              Specify the permanent cancellation reason for archival audit records.
            </p>
            <input
              type="text"
              placeholder="e.g. Customer agreed to store credit or food replacement"
              value={cancellationReason}
              onChange={(e) => setCancellationReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium"
            />
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setCancelModalRefund(null)}
                className="px-3 py-2 rounded-xl text-slate-600 font-bold text-xs"
              >
                Abort
              </button>
              <button
                type="button"
                onClick={handleCancelRefund}
                disabled={isSubmitting || !cancellationReason.trim()}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs disabled:opacity-50"
              >
                {isSubmitting ? 'Archiving...' : 'Archive Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

