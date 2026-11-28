/**
 * Authoritative Order, Sub-Order, and Payment Status Mappings
 * Strictly aligns with FoodBari V2.5 Backend Prisma Enums & State Matrix:
 * - ParentOrderStatus: Backend/prisma/schema.prisma lines 19-32
 * - SubOrderStatus: Backend/prisma/schema.prisma lines 34-46
 * - PaymentVerificationStatus: Backend/prisma/schema.prisma lines 48-58
 */

/**
 * Terminal Parent Order Statuses
 * Polling MUST stop only when parent order reaches one of these verified terminal states.
 */
export const TERMINAL_PARENT_STATUSES = new Set([
  'DELIVERED',
  'PARTIALLY_FULFILLED_CLOSED',
  'CANCELLED_NO_PAYMENT',
  'CANCELLED_REFUNDED',
  'CANCELLED', // legacy/backward compatibility fallback
]);

/**
 * Check whether a parent order status is terminal.
 * @param {string} status
 * @returns {boolean}
 */
export function isParentOrderTerminal(status) {
  if (!status) return false;
  return TERMINAL_PARENT_STATUSES.has(status);
}

/**
 * Maps authoritative ParentOrderStatus enum to customer-friendly labels & explanations.
 * @param {string} status
 * @returns {{ title: string, label: string, badgeClass: string, description: string, step: number }}
 */
export function getParentStatusDetails(status) {
  switch (status) {
    case 'SUBMITTED_WHATSAPP_PENDING':
      return {
        title: 'Order Placed — Prepayment Coordination Needed',
        label: 'Awaiting WhatsApp Handoff',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        description: 'Your multi-restaurant order is registered. Please tap "Pay & Confirm via WhatsApp" to connect with support and confirm your payment.',
        step: 1,
      };

    case 'PAYMENT_PENDING':
      return {
        title: 'Payment Verification In Progress',
        label: 'Payment Pending',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
        description: 'FoodBari central support is reviewing your submitted payment slip. Orders will be forwarded for kitchen fulfillment once verified.',
        step: 1,
      };

    case 'PAYMENT_VERIFIED':
      return {
        title: 'Payment Confirmed & Queued',
        label: 'Payment Verified',
        badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
        description: 'Your digital payment has been verified. Orders are being queued for restaurant dispatch.',
        step: 1,
      };

    case 'IN_FULFILLMENT':
      return {
        title: 'In Kitchen Fulfillment',
        label: 'In Fulfillment',
        badgeClass: 'bg-orange-100 text-[#FF6500] border-orange-200',
        description: 'Your orders have been forwarded to the restaurants and food preparation is currently underway.',
        step: 2,
      };

    case 'PARTIALLY_DELIVERED':
      return {
        title: 'Partially Delivered',
        label: 'Partially Delivered',
        badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        description: 'Some of your restaurant items have been delivered! Remaining orders are still on the way.',
        step: 3,
      };

    case 'DELIVERED':
      return {
        title: 'Order Delivered! 🎉',
        label: 'Delivered',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        description: 'All restaurant orders have been successfully delivered to your address. Enjoy your meal!',
        step: 4,
      };

    case 'PARTIALLY_FULFILLED_CLOSED':
      return {
        title: 'Partially Fulfilled & Closed',
        label: 'Fulfilled & Closed',
        badgeClass: 'bg-slate-100 text-slate-800 border-slate-200',
        description: 'Available items were successfully delivered. Any unavailable or rejected items have been settled or refunded.',
        step: 4,
      };

    case 'CANCELLED_NO_PAYMENT':
      return {
        title: 'Order Cancelled',
        label: 'Cancelled (Unpaid)',
        badgeClass: 'bg-rose-100 text-rose-700 border-rose-200',
        description: 'This order was cancelled before payment receipt was confirmed. No charge was deducted.',
        step: -1,
      };

    case 'CANCELLED_REFUND_PENDING':
      return {
        title: 'Order Cancelled — Refund In Progress',
        label: 'Refund Processing',
        badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
        description: 'This order was cancelled. Our finance administration is actively processing your refund reversal.',
        step: -1,
      };

    case 'CANCELLED_REFUNDED':
      return {
        title: 'Order Cancelled & Refunded',
        label: 'Cancelled & Refunded',
        badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
        description: 'This order was cancelled and your full payment has been refunded to your original payment method.',
        step: -1,
      };

    case 'CANCELLED': // backward compatibility
    case 'Cancelled':
      return {
        title: 'Order Cancelled',
        label: 'Cancelled',
        badgeClass: 'bg-rose-100 text-rose-700 border-rose-200',
        description: 'This order was cancelled.',
        step: -1,
      };

    default:
      return {
        title: `Order Status: ${status || 'Processing'}`,
        label: status || 'Processing',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        description: 'Your order is currently processing with FoodBari.',
        step: 1,
      };
  }
}

/**
 * Terminal Sub-Order Statuses
 */
export const TERMINAL_SUB_ORDER_STATUSES = new Set([
  'DELIVERED',
  'REJECTED',
  'CANCELLED',
]);

/**
 * Check whether a sub-order status is terminal.
 * @param {string} status
 * @returns {boolean}
 */
export function isSubOrderTerminal(status) {
  if (!status) return false;
  return TERMINAL_SUB_ORDER_STATUSES.has(status);
}

/**
 * Standard progression steps for a restaurant sub-order.
 */
export const SUB_ORDER_PROGRESSION_STEPS = [
  { key: 'PENDING_FORWARD', label: 'Queued' },
  { key: 'FORWARDED_TO_RESTAURANT', label: 'Forwarded' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'PREPARING', label: 'Preparing' },
  { key: 'READY_FOR_DELIVERY', label: 'Ready' },
  { key: 'OUT_FOR_DELIVERY', label: 'On the Way' },
  { key: 'DELIVERED', label: 'Delivered' },
];

/**
 * Maps authoritative SubOrderStatus enum to customer-friendly details.
 * @param {string} status
 * @returns {{ label: string, badgeClass: string, description: string, stepIndex: number, isTerminal: boolean, isNegative: boolean }}
 */
export function getSubOrderStatusDetails(status) {
  switch (status) {
    case 'PENDING_FORWARD':
      return {
        label: 'Awaiting Kitchen Dispatch',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        description: 'Queued for dispatch to restaurant kitchen upon payment confirmation.',
        stepIndex: 0,
        isTerminal: false,
        isNegative: false,
      };

    case 'FORWARDED_TO_RESTAURANT':
      return {
        label: 'Forwarded to Restaurant',
        badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
        description: 'Sent to restaurant kitchen. Waiting for restaurant acceptance.',
        stepIndex: 1,
        isTerminal: false,
        isNegative: false,
      };

    case 'ACCEPTED':
      return {
        label: 'Accepted by Kitchen',
        badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
        description: 'The restaurant has confirmed your order and will start cooking soon.',
        stepIndex: 2,
        isTerminal: false,
        isNegative: false,
      };

    case 'PREPARING':
      return {
        label: 'Kitchen Cooking',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
        description: 'Chef is actively cooking and preparing your meal.',
        stepIndex: 3,
        isTerminal: false,
        isNegative: false,
      };

    case 'READY_FOR_DELIVERY':
      return {
        label: 'Food Packaged & Ready',
        badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
        description: 'Food is packaged and awaiting delivery rider pickup.',
        stepIndex: 4,
        isTerminal: false,
        isNegative: false,
      };

    case 'OUT_FOR_DELIVERY':
      return {
        label: 'Out for Delivery',
        badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        description: 'Rider is on the way to your delivery address.',
        stepIndex: 5,
        isTerminal: false,
        isNegative: false,
      };

    case 'DELIVERED':
      return {
        label: 'Delivered',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        description: 'Items from this restaurant were successfully delivered.',
        stepIndex: 6,
        isTerminal: true,
        isNegative: false,
      };

    case 'REJECTED':
      return {
        label: 'Rejected by Restaurant',
        badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
        description: 'Restaurant was unable to accept this order (e.g. out of ingredients or closed).',
        stepIndex: -1,
        isTerminal: true,
        isNegative: true,
      };

    case 'CANCELLED':
      return {
        label: 'Sub-Order Cancelled',
        badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
        description: 'This restaurant sub-order was cancelled.',
        stepIndex: -1,
        isTerminal: true,
        isNegative: true,
      };

    default:
      return {
        label: status || 'Processing',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        description: 'Order status in progress.',
        stepIndex: 0,
        isTerminal: false,
        isNegative: false,
      };
  }
}

/**
 * Maps authoritative PaymentVerificationStatus enum to customer-friendly details.
 * @param {string} status
 * @returns {{ label: string, badgeClass: string, description: string, isVerified: boolean }}
 */
export function getPaymentStatusDetails(status) {
  switch (status) {
    case 'PENDING':
      return {
        label: 'Verification Pending',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
        description: 'Awaiting payment confirmation from FoodBari central support.',
        isVerified: false,
      };

    case 'PARTIALLY_PAID':
      return {
        label: 'Partially Paid',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
        description: 'Payment received is less than total amount. Support will coordinate for remaining balance.',
        isVerified: false,
      };

    case 'VERIFIED':
      return {
        label: 'Payment Verified',
        badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        description: 'Your digital payment transfer has been verified against bank records.',
        isVerified: true,
      };

    case 'OVERPAID':
      return {
        label: 'Overpayment Detected',
        badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
        description: 'Amount received exceeded expected total. Overpayment will be credited or adjusted.',
        isVerified: true,
      };

    case 'PARTIALLY_REFUNDED':
      return {
        label: 'Partially Refunded',
        badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
        description: 'A partial refund has been issued to your original payment account.',
        isVerified: false,
      };

    case 'REFUNDED':
      return {
        label: 'Fully Refunded',
        badgeClass: 'bg-purple-100 text-purple-800 border-purple-200',
        description: 'Your payment has been refunded in full.',
        isVerified: false,
      };

    case 'FAILED':
      return {
        label: 'Verification Failed',
        badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
        description: 'Payment slip verification failed. Please contact support via WhatsApp.',
        isVerified: false,
      };

    default:
      return {
        label: status || 'Pending',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        description: 'Financial ledger verification status.',
        isVerified: false,
      };
  }
}

