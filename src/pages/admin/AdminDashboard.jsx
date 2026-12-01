import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CreditCard,
  ShoppingBag,
  RotateCcw,
  Store,
  ArrowRight,
  RefreshCw,
  CheckCircle,
  AlertTriangle,
  Clock,
  TrendingUp,
} from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { adminPaymentService } from '../../services/adminPaymentService';
import { adminRefundService } from '../../services/adminRefundService';
import { adminRestaurantService } from '../../services/adminRestaurantService';
import RecordReceiptModal from '../../components/admin/RecordReceiptModal';
import PaymentDetailModal from '../../components/admin/PaymentDetailModal';
import { useToast } from '../../context/ToastContext';

export default function AdminDashboard() {
  const { showToast } = useToast();
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Real-time backend metrics
  const [pendingPayments, setPendingPayments] = useState([]);
  const [pendingPaymentsTotal, setPendingPaymentsTotal] = useState(0);
  const [pendingRefunds, setPendingRefunds] = useState([]);
  const [pendingRefundsTotal, setPendingRefundsTotal] = useState(0);
  const [restaurantsCount, setRestaurantsCount] = useState(0);
  const [totalOutstanding, setTotalOutstanding] = useState(0);

  // Modals state
  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] = useState(null);
  const [selectedPaymentForDetail, setSelectedPaymentForDetail] = useState(null);
  const [isSubmittingReceipt, setIsSubmittingReceipt] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    try {
      const [paymentsData, refundsData, restaurantsData] = await Promise.all([
        adminPaymentService.getPendingPayments({ page: 1, limit: 10 }).catch(() => ({
          payments: [],
          pagination: { total: 0 },
        })),
        adminRefundService.listRefunds({ page: 1, limit: 10, status: 'PENDING' }).catch(() => ({
          refunds: [],
          pagination: { total: 0 },
        })),
        adminRestaurantService.getRestaurants().catch(() => []),
      ]);

      const pList = paymentsData.payments || [];
      setPendingPayments(pList);
      setPendingPaymentsTotal(paymentsData.pagination?.total ?? pList.length);

      const rList = refundsData.refunds || [];
      setPendingRefunds(rList);
      setPendingRefundsTotal(refundsData.pagination?.total ?? rList.length);

      setRestaurantsCount(restaurantsData.length);

      // Compute total outstanding from pending payments
      const outstandingSum = pList.reduce(
        (sum, p) => sum + (Number(p.outstandingAmount ?? p.baseExpectedAmount ?? 0)),
        0
      );
      setTotalOutstanding(outstandingSum);
    } catch (err) {
      console.warn('Dashboard fetch error:', err.message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await fetchDashboardData();
    showToast('Dashboard data refreshed', 'success');
  };

  const handleRecordReceiptSubmit = async (formData) => {
    if (!selectedPaymentForReceipt) return;
    setIsSubmittingReceipt(true);
    try {
      await adminPaymentService.recordReceipt(selectedPaymentForReceipt.id, formData);
      showToast('Payment receipt recorded and verified successfully', 'success');
      setSelectedPaymentForReceipt(null);
      await fetchDashboardData();
    } catch (err) {
      showToast(err.message || 'Failed to record receipt', 'error');
    } finally {
      setIsSubmittingReceipt(false);
    }
  };

  return (
    <AdminLayout
      title="Platform Operations Overview"
      subtitle="Centralized management of orders, cash verification, refunds, and partner kitchens."
    >
      <div className="space-y-6">
        {/* Top Control Bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-slate-500">Live Operating Status:</span>
            <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>All Systems Operational</span>
            </span>
          </div>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={isRefreshing}
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all flex items-center space-x-1.5 shadow-sm disabled:opacity-50"
          >
            <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Real-time Metric Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Pending Verifications */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3 relative overflow-hidden group hover:border-[#FF6500]/40 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Payment Queue
              </span>
              <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#FF6500] flex items-center justify-center">
                <CreditCard size={18} />
              </div>
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tracking-tight">
                {isLoading ? '...' : pendingPaymentsTotal}
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Awaiting manual receipt check
              </p>
            </div>
            <Link
              to="/admin/payments"
              className="pt-2 border-t border-slate-100 text-xs font-bold text-[#FF6500] flex items-center justify-between hover:underline"
            >
              <span>Verify Queue</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {/* Card 2: Outstanding Balance */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3 relative overflow-hidden group hover:border-emerald-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Pending Volume
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <TrendingUp size={18} />
              </div>
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tracking-tight">
                Rs. {isLoading ? '...' : totalOutstanding.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Unverified cash commitments
              </p>
            </div>
            <Link
              to="/admin/payments"
              className="pt-2 border-t border-slate-100 text-xs font-bold text-emerald-600 flex items-center justify-between hover:underline"
            >
              <span>Ledger Details</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {/* Card 3: Pending Refunds */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3 relative overflow-hidden group hover:border-amber-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Active Refunds
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <RotateCcw size={18} />
              </div>
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tracking-tight">
                {isLoading ? '...' : pendingRefundsTotal}
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Claims requiring disbursement
              </p>
            </div>
            <Link
              to="/admin/refunds"
              className="pt-2 border-t border-slate-100 text-xs font-bold text-amber-600 flex items-center justify-between hover:underline"
            >
              <span>Review Claims</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          {/* Card 4: Partner Restaurants */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-sm space-y-3 relative overflow-hidden group hover:border-indigo-300 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Kitchen Network
              </span>
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Store size={18} />
              </div>
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tracking-tight">
                {isLoading ? '...' : restaurantsCount}
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Active merchant locations
              </p>
            </div>
            <Link
              to="/admin/restaurants"
              className="pt-2 border-t border-slate-100 text-xs font-bold text-indigo-600 flex items-center justify-between hover:underline"
            >
              <span>Manage Kitchens</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {/* Action Queues Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Pending Payments Verification Queue (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 flex items-center space-x-2">
                  <CreditCard size={18} className="text-[#FF6500]" />
                  <span>Pending Payment Verifications</span>
                </h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Confirm customer transfers to advance orders to fulfillment
                </p>
              </div>
              <Link
                to="/admin/payments"
                className="text-xs font-bold text-[#FF6500] hover:underline"
              >
                View All ({pendingPaymentsTotal})
              </Link>
            </div>

            {isLoading ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Loading verification queue...
              </div>
            ) : pendingPayments.length === 0 ? (
              <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl">
                <CheckCircle size={28} className="mx-auto text-emerald-500" />
                <p className="text-xs font-bold text-slate-700">Verification Queue is Clear</p>
                <p className="text-[11px] text-slate-400">
                  Zero customer payments awaiting manual receipt review.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 overflow-hidden">
                {pendingPayments.slice(0, 5).map((p) => (
                  <div
                    key={p.id}
                    className="py-3.5 flex items-center justify-between text-xs hover:bg-slate-50/70 px-2 rounded-xl transition-colors"
                  >
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-800">
                          Order: {p.parentOrderId?.slice(0, 8)}...
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-50 text-[#FF6500] border border-orange-200">
                          {p.verificationStatus}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 block mt-0.5 font-mono">
                        Payment: {p.id?.slice(0, 8)}... •{' '}
                        {new Date(p.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div className="flex items-center space-x-3">
                      <div className="text-right">
                        <span className="font-extrabold text-slate-900 block">
                          Rs. {Number(p.outstandingAmount ?? p.baseExpectedAmount ?? 0).toFixed(2)}
                        </span>
                        <span className="text-[10px] text-slate-400">Outstanding</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedPaymentForReceipt(p)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-sm transition-all"
                      >
                        Verify
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Pending Refunds & Operations (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Pending Refunds Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 flex items-center space-x-2">
                    <RotateCcw size={18} className="text-amber-500" />
                    <span>Refund Requests</span>
                  </h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Sub-order rejections or cancellations
                  </p>
                </div>
                <Link
                  to="/admin/refunds"
                  className="text-xs font-bold text-amber-600 hover:underline"
                >
                  View All
                </Link>
              </div>

              {isLoading ? (
                <div className="py-8 text-center text-xs text-slate-400">Loading refunds...</div>
              ) : pendingRefunds.length === 0 ? (
                <div className="py-8 text-center space-y-1.5 border border-dashed border-slate-200 rounded-2xl">
                  <CheckCircle size={24} className="mx-auto text-emerald-500" />
                  <p className="text-xs font-bold text-slate-700">No Pending Refunds</p>
                  <p className="text-[11px] text-slate-400">All customer claims settled.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {pendingRefunds.slice(0, 3).map((r) => (
                    <div
                      key={r.id}
                      className="p-3 rounded-2xl border border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-800 block">
                          Rs. {Number(r.amount).toFixed(2)}
                        </span>
                        <span className="text-[11px] text-slate-400 truncate max-w-[180px] block">
                          Reason: {r.reason}
                        </span>
                      </div>
                      <Link
                        to="/admin/refunds"
                        className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 font-bold text-[10px] hover:bg-amber-200 transition-colors"
                      >
                        Process
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Operational Guidelines Card */}
            <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-6 text-white space-y-3 shadow-lg shadow-slate-900/10">
              <div className="flex items-center space-x-2">
                <Clock size={16} className="text-orange-400" />
                <h4 className="font-extrabold text-sm">V2.5 Protocol Guidelines</h4>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                Orders remain in <strong>PAYMENT_PENDING</strong> until admin verifies the receipt. Once verified, click <strong>Forward to Restaurants</strong> in Order Management to release kitchen preparation.
              </p>
              <div className="pt-2 border-t border-slate-700/60 flex items-center justify-between text-xs font-bold text-orange-400">
                <Link to="/admin/orders" className="hover:underline flex items-center space-x-1">
                  <span>Go to Orders</span>
                  <ArrowRight size={13} />
                </Link>
                <Link to="/admin/payments" className="hover:underline flex items-center space-x-1">
                  <span>Go to Payments</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Record Receipt Modal */}
      <RecordReceiptModal
        isOpen={Boolean(selectedPaymentForReceipt)}
        onClose={() => setSelectedPaymentForReceipt(null)}
        onSubmit={handleRecordReceiptSubmit}
        payment={selectedPaymentForReceipt}
        isLoading={isSubmittingReceipt}
      />

      {/* Payment Details Modal */}
      <PaymentDetailModal
        isOpen={Boolean(selectedPaymentForDetail)}
        onClose={() => setSelectedPaymentForDetail(null)}
        payment={selectedPaymentForDetail}
        onRecordReceipt={(p) => setSelectedPaymentForReceipt(p)}
      />
    </AdminLayout>
  );
}

