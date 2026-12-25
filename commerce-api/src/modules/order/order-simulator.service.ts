import Order from "../../models/order.model";
import type { OrderStatus } from "../../models/order.model";
import { publishOrderStatusUpdate } from "../../services/order-event.service";

const CHECK_INTERVAL_MS = 2_000;

const STATUS_DELAYS: Partial<Record<OrderStatus, number>> = {
  PLACED: 15_000,
  ACCEPTED: 15_000,
  PREPARING: 45_000,
  OUT_FOR_DELIVERY: 35_000,
};

const statusTransitions: Partial<Record<OrderStatus, OrderStatus>> = {
  PLACED: "ACCEPTED",
  ACCEPTED: "PREPARING",
  PREPARING: "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY: "DELIVERED",
};

const activeStatuses: OrderStatus[] = ["PLACED","ACCEPTED","PREPARING", "OUT_FOR_DELIVERY",];

let simulatorTimer: ReturnType<typeof setInterval> | null = null;
let isProcessing = false;
export const processOrderStatuses = async (): Promise<void> => {
  if (isProcessing) return;
  isProcessing = true;
  try {
    const eligibleOrders = await Order.find({
      status: {
        $in: activeStatuses,
      },
    })
      .select("_id user status statusUpdatedAt")
      .limit(100)
      .lean();

    const now = Date.now();
    for (const order of eligibleOrders) {
      const currentStatus = order.status;
      const nextStatus = statusTransitions[currentStatus];
      const delay = STATUS_DELAYS[currentStatus];
      if (!nextStatus || !delay) continue;
      const elapsedTime =  now - new Date(order.statusUpdatedAt).getTime();
      if (elapsedTime < delay) continue;
      const updatedOrder = await Order.findOneAndUpdate(
        {
          _id: order._id,
          status: currentStatus,
          statusUpdatedAt: order.statusUpdatedAt,
        },
        {
          $set: {
            status: nextStatus,
            statusUpdatedAt: new Date(),
          },
        },
        {
          new: true,
        }
      );

      if (updatedOrder) {
        console.log(`Order ${order._id}: ${currentStatus} -> ${nextStatus}` );
        publishOrderStatusUpdate(order.user.toString(), {
          orderId: order._id.toString(),
          previousStatus: currentStatus,
          status: updatedOrder.status,
          updatedAt: updatedOrder.statusUpdatedAt.toISOString(),
        });
      }
    }
  } catch (error) {
    console.error("Order status simulator error:", error);
  } finally {
    isProcessing = false;
  }
};

export const startOrderStatusSimulator = (): void => {
  if (simulatorTimer) return;
  console.log("Order status simulator started.");
  void processOrderStatuses();
  simulatorTimer = setInterval(() => {
    void processOrderStatuses();
  }, CHECK_INTERVAL_MS);
};

export const stopOrderStatusSimulator = (): void => {
  if (simulatorTimer) {
    clearInterval(simulatorTimer);
    simulatorTimer = null;
  }
  console.log("Order status simulator stopped.");
};
