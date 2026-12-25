import type { OrderStatus } from "../models/order.model";

export interface OrderStatusEvent {
  orderId: string;
  previousStatus: OrderStatus;
  status: OrderStatus;
  updatedAt: string;
}

type OrderEventListener = (event: OrderStatusEvent) => void;
const subscribers = new Map<string, Set<OrderEventListener>>();

//  Subscribe a user to their order status events.
export const subscribeToOrderEvents = ( userId: string, listener: OrderEventListener): (() => void) => {
  let userSubscribers = subscribers.get(userId);
  if (!userSubscribers) {
    userSubscribers = new Set<OrderEventListener>();
    subscribers.set(userId, userSubscribers);
  }
  userSubscribers.add(listener);
  console.log( `Order event subscriber connected. User: ${userId}` );
  return () => {
    const currentSubscribers = subscribers.get(userId);
    if (!currentSubscribers) return;
    currentSubscribers.delete(listener);
    if (currentSubscribers.size === 0) {
      subscribers.delete(userId);
    }
    console.log(
      `Order event subscriber disconnected. User: ${userId}`
    );
  };
};

/**
 * Publish an order status update to all active
 * connections belonging to the order owner.
 */
export const publishOrderStatusUpdate = (userId: string, event: OrderStatusEvent): void => {
  const userSubscribers = subscribers.get(userId);
  if (!userSubscribers || userSubscribers.size === 0) {
    return;
  }
  for (const listener of userSubscribers) {
    try {
      listener(event);
    } catch (error) {
      console.error("Order event delivery error:", error);
    }
  }
};


//  Get the number of active connections for a user.
export const getOrderSubscriberCount = ( userId: string): number => {
  return subscribers.get(userId)?.size ?? 0;
};
