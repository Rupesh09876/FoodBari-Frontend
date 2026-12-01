import React, { useState, useEffect, useCallback } from 'react';
import {
  ShoppingBag,
  Search,
  Filter,
  CheckCircle,
  Clock,
  ArrowRight,
  Eye,
  RefreshCw,
  Send,
  AlertTriangle,
  Truck,
} from 'lucide-react';
import AdminLayout from '../../components/admin/AdminLayout';
import { adminOrderService } from '../../services/adminOrderService';
import { adminPaymentService } from '../../services/adminPaymentService';
import SubOrderDetailModal from '../../components/admin/SubOrderDetailModal';
import ConfirmationModal from '../../components/admin/ConfirmationModal';
import { useToast } from '../../context/ToastContext';

export default function AdminOrders() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & In-flight state
  const [forwardConfirmOrder, setForwardConfirmOrder] = useState(null);
  const [isForwarding, setIsForwarding] = useState(false);
  const [selectedSubOrder, setSelectedSubOrder] = useState(null);
  const [isUpdatingSubOrder, setIsUpdatingSubOrder] = useState(false);

  const fetchOrdersData = useCallback(async () => {
    setIsLoading(true);
    try {
      // Retrieve orders from payment queue and details
      const paymentData = await adminPaymentService.getPendingPayments({ page: 1, limit: 50 });
      const rawPayments = paymentData.payments || [];

      // Map into parent orders
      const orderList = rawPayments.map((p) => ({
        id: p.parentOrderId,
        paymentId: p.id,
        totalAmount: p.baseExpectedAmount,
        outstandingAmount: p.outstandingAmount,
        verificationStatus: p.verificationStatus,
        parentOrderStatus:
          p.verificationStatus === 'VERIFIED' || p.verificationStatus === 'OVERPAID'
            ? 'PAYMENT_VERIFIED'
            : 'PAYMENT_PENDING',
        createdAt: p.createdAt,
      }));

      setOrders(orderList);
    } catch (err) {
      showToast(err.message || 'Failed to fetch orders', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchOrdersData();
  }, [fetchOrdersData]);

  const handleForwardOrder = async () => {
    if (!forwardConfirmOrder) return;
    setIsForwarding(true);
    try {
      const forwarded = await adminOrderService.forwardOrder(forwardConfirmOrder.id);
      showToast('Order successfully forwarded to restaurants! Status: IN_FULFILLMENT', 'success');
      setForwardConfirmOrder(null);
      await fetchOrdersData();
    } catch (err) {
      showToast(
        err.message || 'Cannot forward order until payment has been verified',
        'error'
      );
    } finally {
      setIsForwarding(false);
    }
  };

  const handleInspectSubOrder = async (subOrderId) => {
    try {
      const sub = await adminOrderService.getSubOrderById(subOrderId);
      setSelectedSubOrder(sub);
    } catch (err) {
      showToast(err.message || 'Failed to load sub-order details', 'error');
    }
  };

  const handleUpdateSubOrderStatus = async (subOrderId, nextStatus, reason) => {
    setIsUpdatingSubOrder(true);
    try {
      await adminOrderService.updateSubOrderStatus(subOrderId, { status: nextStatus, reason });
      showToast(`Sub-order transitioned to ${nextStatus}`, 'success');
      setSelectedSubOrder(null);
      await fetchOrdersData();
    } catch (err) {
      showToast(err.message || 'Failed to transition sub-order', 'error');
    } finally {
      setIsUpdatingSubOrder(false);
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return o.id?.toLowerCase().includes(q) || o.paymentId?.toLowerCase().includes(q);
  });

  return (
    <AdminLayout
      title="Order Management & Kitchen Dispatch"
      subtitle="Forward verified orders to restaurants and monitor multi-restaurant fulfillment."
    >
      <div className="space-y-6">
        {/* Search Bar */}
        <div className="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by Parent Order ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF6500]/20 focus:border-[#FF6500]"
            />
          </div>

          <button
            type="button"
            onClick={fetchOrdersData}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors flex items-center space-x-1.5 shadow-sm disabled:opacity-50"
          >
            <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Orders Table */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                Active Orders Dispatch Queue ({filteredOrders.length})
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Orders undergoing payment verification or kitchen fulfillment dispatch
              </p>
            </div>
          </div>

          {isLoading ? (
            <div className="py-20 text-center text-xs text-slate-400">Loading orders...</div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-20 text-center space-y-3 border-dashed rounded-2xl mx-6 my-6 border border-slate-200">
              <CheckCircle size={32} className="mx-auto text-emerald-500" />
              <h4 className="text-sm font-bold text-slate-800">No Orders in Dispatch Queue</h4>
              <p className="text-xs text-slate-400">Zero parent orders currently awaiting forwarding.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-100 text-slate-400 font-black uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-5">Parent Order ID</th>
                    <th className="py-3 px-5">Total Amount</th>
                    <th className="py-3 px-5">Payment Status</th>
                    <th className="py-3 px-5">Fulfillment State</th>
                    <th className="py-3 px-5">Created At</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.map((o) => {
                    const isPayVerified =
                      o.verificationStatus === 'VERIFIED' || o.verificationStatus === 'OVERPAID';
                    return (
                      <tr key={o.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-5 font-mono font-bold text-slate-800">
                          {o.id?.slice(0, 12)}...
                        </td>
                        <td className="py-3.5 px-5 font-bold text-slate-800">
                          Rs. {Number(o.totalAmount).toFixed(2)}
                        </td>
                        <td className="py-3.5 px-5">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                              isPayVerified
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-orange-50 text-[#FF6500] border-orange-200'
                            }`}
                          >
                            {o.verificationStatus}
                          </span>
                        </td>
                        <td className="py-3.5 px-5">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                            {o.parentOrderStatus}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-slate-500 text-[11px]">
                          {new Date(o.createdAt).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          •{' '}
                          {new Date(o.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                        <td className="py-3.5 px-5 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => setForwardConfirmOrder(o)}
                            disabled={!isPayVerified}
                            className={`px-3 py-1.5 rounded-lg text-white font-bold text-[11px] shadow-sm transition-all flex items-center space-x-1.5 inline-flex ${
                              isPayVerified
                                ? 'bg-[#FF6500] hover:bg-orange-600 shadow-orange-500/20'
                                : 'bg-slate-300 text-slate-500 cursor-not-allowed opacity-60'
                            }`}
                            title={
                              isPayVerified
                                ? 'Forward order to restaurant kitchens'
                                : 'Requires verified payment before forwarding'
                            }
                          >
                            <Send size={12} />
                            <span>Forward to Kitchens</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation Modal for Order Forwarding */}
      <ConfirmationModal
        isOpen={Boolean(forwardConfirmOrder)}
        onClose={() => setForwardConfirmOrder(null)}
        onConfirm={handleForwardOrder}
        title="Forward Order to Kitchens?"
        message={`Forwarding Parent Order ${forwardConfirmOrder?.id?.slice(
          0,
          8
        )}... will advance its state to IN_FULFILLMENT and notify all partner restaurants to begin food preparation.`}
        confirmText="Confirm & Forward"
        isLoading={isForwarding}
      />

      {/* Sub-order Detail & Status Transition Modal */}
      <SubOrderDetailModal
        isOpen={Boolean(selectedSubOrder)}
        onClose={() => setSelectedSubOrder(null)}
        subOrder={selectedSubOrder}
        onUpdateStatus={handleUpdateSubOrderStatus}
        isLoading={isUpdatingSubOrder}
      />
    </AdminLayout>
  );
}

