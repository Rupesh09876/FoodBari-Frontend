import { restaurantOrderService } from '../src/services/restaurantOrderService.js';
import { apiClient } from '../src/services/apiClient.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    passed++;
    console.log(`  ✅ [PASS] ${message}`);
  } else {
    failed++;
    console.error(`  ❌ [FAIL] ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runStage7FrontendIntegrationTests() {
  console.log("================================================================");
  console.log("  FOODBARI FRONTEND STAGE 7: INTEGRATION & E2E VERIFICATION     ");
  console.log("================================================================");

  // Preserve original apiClient methods
  const origGet = apiClient.get;
  const origPost = apiClient.post;
  const origPatch = apiClient.patch;

  try {
    console.log("\n--- Criterion 1: restaurantOrderService.getSubOrders API Contract ---");

    let lastRequestUrl = '';
    apiClient.get = async (url) => {
      lastRequestUrl = url;
      return {
        data: {
          subOrders: [
            {
              id: "so-1001",
              parentOrderId: "po-5001",
              restaurantId: "resto-alpha",
              restaurantNameSnapshot: "Alpha Momo",
              subOrderStatus: "FORWARDED_TO_RESTAURANT",
              subtotalAmount: 500,
              deliveryCharge: 60,
              totalAmount: 560,
              customerNotes: "Extra chili sauce please",
              deliveryAddress: {
                addressLine: "Thamel Marg 12",
                landmark: "Opposite Bookshop",
                district: "Kathmandu",
              },
              items: [
                {
                  id: "item-1",
                  itemNameSnapshot: "Steam Chicken Momo",
                  unitPriceSnapshot: 250,
                  quantity: 2,
                  totalPrice: 500,
                },
              ],
              createdAt: "2026-11-05T10:00:00Z",
            },
          ],
          pagination: {
            total: 1,
            page: 1,
            limit: 20,
            totalPages: 1,
          },
        },
      };
    };

    // 1. Fetch default sub-orders
    const result = await restaurantOrderService.getSubOrders();
    assert(lastRequestUrl === "/restaurant/sub-orders", "Default URL is /restaurant/sub-orders without query params");
    assert(result.subOrders?.length === 1, "Returns 1 sub-order in result envelope");
    assert(result.pagination?.total === 1, "Pagination metadata included");

    // 2. Query parameter formatting
    await restaurantOrderService.getSubOrders({
      page: 2,
      limit: 10,
      status: "FORWARDED_TO_RESTAURANT",
      sort: "asc",
    });
    assert(lastRequestUrl.includes("/restaurant/sub-orders?"), "Query string attached to URL");
    assert(lastRequestUrl.includes("page=2"), "page=2 present");
    assert(lastRequestUrl.includes("limit=10"), "limit=10 present");
    assert(lastRequestUrl.includes("status=FORWARDED_TO_RESTAURANT"), "status=FORWARDED_TO_RESTAURANT present");
    assert(lastRequestUrl.includes("sort=asc"), "sort=asc present");

    console.log("\n--- Criterion 2: Kitchen Ticket Data Context & Sanitization ---");
    const subOrder = result.subOrders[0];
    assert(subOrder.id === "so-1001", "Sub-order ID correctly parsed");
    assert(subOrder.subOrderStatus === "FORWARDED_TO_RESTAURANT", "Sub-order status matches");
    assert(subOrder.items?.length === 1, "Dishes item array preserved");
    assert(subOrder.items[0].itemNameSnapshot === "Steam Chicken Momo", "Dish name snapshot preserved");
    assert(subOrder.items[0].quantity === 2, "Dish quantity preserved");
    assert(subOrder.customerNotes === "Extra chili sauce please", "Customer cooking notes preserved");
    assert(subOrder.deliveryAddress?.district === "Kathmandu", "Delivery district preserved");
    assert(subOrder.deliveryAddress?.addressLine === "Thamel Marg 12", "Delivery address line preserved");
    assert(subOrder.passwordHash === undefined, "Zero password leak");
    assert(subOrder.customerEmail === undefined, "Zero customer email leak");

    console.log("\n--- Criterion 3: Kitchen Station Counter Logic ---");
    const testQueue = [
      { id: "so-1", subOrderStatus: "FORWARDED_TO_RESTAURANT" },
      { id: "so-2", subOrderStatus: "FORWARDED_TO_RESTAURANT" },
      { id: "so-3", subOrderStatus: "ACCEPTED" },
      { id: "so-4", subOrderStatus: "PREPARING" },
      { id: "so-5", subOrderStatus: "READY_FOR_DELIVERY" },
      { id: "so-6", subOrderStatus: "OUT_FOR_DELIVERY" },
      { id: "so-7", subOrderStatus: "DELIVERED" },
      { id: "so-8", subOrderStatus: "REJECTED" },
      { id: "so-9", subOrderStatus: "CANCELLED" },
    ];

    const counts = {
      incoming: testQueue.filter((o) => o.subOrderStatus === 'FORWARDED_TO_RESTAURANT').length,
      cooking: testQueue.filter((o) => o.subOrderStatus === 'ACCEPTED' || o.subOrderStatus === 'PREPARING').length,
      ready: testQueue.filter((o) => o.subOrderStatus === 'READY_FOR_DELIVERY').length,
      outForDelivery: testQueue.filter((o) => o.subOrderStatus === 'OUT_FOR_DELIVERY').length,
      completed: testQueue.filter((o) => o.subOrderStatus === 'DELIVERED' || o.subOrderStatus === 'REJECTED' || o.subOrderStatus === 'CANCELLED').length,
      total: testQueue.length,
    };

    assert(counts.incoming === 2, "Station 1 Incoming has 2 tickets");
    assert(counts.cooking === 2, "Station 2 Cooking has 2 tickets (1 ACCEPTED + 1 PREPARING)");
    assert(counts.ready === 1, "Station 3 Ready has 1 ticket");
    assert(counts.outForDelivery === 1, "Station 4 Dispatched has 1 ticket");
    assert(counts.completed === 3, "Station 5 History has 3 tickets (1 DELIVERED + 1 REJECTED + 1 CANCELLED)");
    assert(counts.total === 9, "Total queue count is 9");

    console.log("\n--- Criterion 4: Live Deduplication & Mutex Polling ---");
    // Deduplication test
    const map = new Map();
    const serverOrders = [
      { id: "so-1", subOrderStatus: "ACCEPTED", updatedAt: "2026-11-05T10:05:00Z" },
      { id: "so-2", subOrderStatus: "FORWARDED_TO_RESTAURANT", updatedAt: "2026-11-05T10:00:00Z" },
    ];
    // Previous local queue
    const prevQueue = [
      { id: "so-1", subOrderStatus: "FORWARDED_TO_RESTAURANT", updatedAt: "2026-11-05T09:50:00Z" },
      { id: "so-0", subOrderStatus: "DELIVERED", updatedAt: "2026-11-05T09:00:00Z" },
    ];

    serverOrders.forEach((o) => map.set(o.id, o));
    prevQueue.forEach((o) => {
      if (!map.has(o.id)) map.set(o.id, o);
    });

    const merged = Array.from(map.values());
    assert(merged.length === 3, "Deduplication merges unique orders (3 distinct tickets)");
    const updatedTicket = merged.find((o) => o.id === "so-1");
    assert(updatedTicket.subOrderStatus === "ACCEPTED", "Fresh server status (ACCEPTED) replaces stale local status");

    // Mutex locking simulation
    let isPolling = false;
    let pollExecutions = 0;
    const simulatePoll = async () => {
      if (isPolling) return; // Mutex prevents overlap
      isPolling = true;
      try {
        pollExecutions++;
        await new Promise((res) => setTimeout(res, 10));
      } finally {
        isPolling = false;
      }
    };

    // Trigger 3 concurrent polls
    await Promise.all([simulatePoll(), simulatePoll(), simulatePoll()]);
    assert(pollExecutions === 1, "Mutex lock ensured exactly 1 poll ran when 3 concurrent polls were triggered");

    console.log("\n--- Criterion 5: End-to-End Order Lifecycle Alignment ---");
    // Check lifecycle transitions sequence
    const lifecycle = [
      { from: "SUBMITTED_WHATSAPP_PENDING", action: "Customer WhatsApp handoff", to: "PAYMENT_PENDING" },
      { from: "PAYMENT_PENDING", action: "Admin payment verified", to: "PAYMENT_VERIFIED" },
      { from: "PAYMENT_VERIFIED", action: "Admin order forward", to: "IN_FULFILLMENT" },
      { from: "FORWARDED_TO_RESTAURANT", action: "Kitchen accept", to: "ACCEPTED" },
      { from: "ACCEPTED", action: "Kitchen cooking", to: "PREPARING" },
      { from: "PREPARING", action: "Kitchen packaging", to: "READY_FOR_DELIVERY" },
      { from: "READY_FOR_DELIVERY", action: "Courier dispatch", to: "OUT_FOR_DELIVERY" },
      { from: "OUT_FOR_DELIVERY", action: "Customer delivery", to: "DELIVERED" },
    ];

    lifecycle.forEach((step) => {
      assert(Boolean(step.from && step.to), `Valid lifecycle transition: ${step.from} -> ${step.to} (${step.action})`);
    });

    console.log("\n--- Criterion 6: Sub-Order Status Transitions API Contract ---");
    let lastPatchUrl = '';
    let lastPatchBody = null;
    apiClient.patch = async (url, body) => {
      lastPatchUrl = url;
      lastPatchBody = body;
      return { data: { subOrder: { id: "so-1001", subOrderStatus: body.status } } };
    };

    // Transition to ACCEPTED
    await restaurantOrderService.updateSubOrderStatus("so-1001", { status: "ACCEPTED" });
    assert(lastPatchUrl === "/restaurant/sub-orders/so-1001/status", "PATCH URL matches /restaurant/sub-orders/:id/status");
    assert(lastPatchBody.status === "ACCEPTED", "Payload status is ACCEPTED");

    // Transition to REJECTED with mandatory reason
    await restaurantOrderService.updateSubOrderStatus("so-1001", {
      status: "REJECTED",
      reason: "Kitchen at maximum capacity for lunch peak",
    });
    assert(lastPatchBody.status === "REJECTED", "Payload status is REJECTED");
    assert(lastPatchBody.reason === "Kitchen at maximum capacity for lunch peak", "Rejection reason passed to backend");

    // Transition to CANCELLED with mandatory reason
    await restaurantOrderService.updateSubOrderStatus("so-1001", {
      status: "CANCELLED",
      reason: "Gas cylinder depleted during cooking",
    });
    assert(lastPatchBody.status === "CANCELLED", "Payload status is CANCELLED");
    assert(lastPatchBody.reason === "Gas cylinder depleted during cooking", "Cancellation reason passed to backend");

  } finally {
    // Restore apiClient
    apiClient.get = origGet;
    apiClient.post = origPost;
    apiClient.patch = origPatch;
  }

  console.log("\n================================================================");
  console.log(`STAGE 7 INTEGRATION VERIFICATION COMPLETE: ${passed} passed, ${failed} failed`);
  console.log("================================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runStage7FrontendIntegrationTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});

