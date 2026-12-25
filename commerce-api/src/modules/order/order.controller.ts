import { Request, Response, NextFunction } from "express";
import {previewOrder,placeOrder,getOrderHistory,getOrderById,trackOrder,cancelOrder} from "./order.service";
import {orderPreviewSchema,placeOrderSchema,orderHistorySchema,cancelOrderSchema} from "./order.schema";
import {subscribeToOrderEvents,type OrderStatusEvent,publishOrderStatusUpdate} from "../../services/order-event.service";

export const previewOrderController = async (req: Request,res: Response,next: NextFunction): Promise<void> => {
  try {
    const input = orderPreviewSchema.parse(req.body);
    const preview = await previewOrder(req.user!.id, input);
    res.status(200).json({
      success: true,
      message: "Order preview generated successfully",
      data: preview,
    });
  } catch (error) {
    next(error);
  }
};

export const placeOrderController = async (req: Request,res: Response,next: NextFunction): Promise<void> => {
  try {
    const input = placeOrderSchema.parse(req.body);
    const order = await placeOrder(req.user!.id, input);
    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

export const getOrderHistoryController = async (req: Request,res: Response,next: NextFunction): Promise<void> => {
  try {
    const input = orderHistorySchema.parse(req.query);
    const result = await getOrderHistory(req.user!.id, input);
    res.status(200).json({
      success: true,
      message: "Order history retrieved successfully",
      data: result.orders,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};


export const getOrderByIdController = async ( req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const order = await getOrderById( req.user!.id,req.params.orderId as string);
    res.status(200).json({
      success: true,
      message: "Order details retrieved successfully",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};


export const trackOrderController = async ( req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const tracking = await trackOrder( req.user!.id, req.params.orderId as string);
    res.status(200).json({
      success: true,
      message: "Order tracking retrieved successfully",
      data: tracking,
    });
  } catch (error) {
    next(error);
  }
};



export const cancelOrderController = async ( req: Request, res: Response, next: NextFunction,): Promise<void> => {
  try {
    const input = cancelOrderSchema.parse(req.body);
    const userId = req.user!.id;
    const result = await cancelOrder(
      userId,
      req.params.orderId as string,
      input.reason,
    );

    // Publish only after the database update succeeds.
    publishOrderStatusUpdate(userId, {
      orderId: result.order._id.toString(),
      previousStatus: result.previousStatus,
      status: result.order.status,
      updatedAt: result.order.statusUpdatedAt.toISOString(),
    });

    res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      data: result.order,
    });
  } catch (error) {
    next(error);
  }
};




export const orderEventsController = async ( req: Request,res: Response,next: NextFunction): Promise<void> => {
  const userId = req.user!.id;
  const orderId = req.params.orderId as string;
  let unsubscribe: (() => void) | undefined;
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let isClosed = false;
  let snapshotSent = false;
  const pendingEvents: OrderStatusEvent[] = [];
  const sendEvent = (event: string, data: unknown): void => {
    if (res.writableEnded || isClosed) return;
    res.write(`event: ${event}\n`);
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  try {
    // Verify order ownership before establishing the stream.
    await getOrderById(userId, orderId);
    // Prevent missing updates while fetching the latest snapshot.
    unsubscribe = subscribeToOrderEvents(userId, (event) => {
      if (event.orderId !== orderId) return;
      if (!snapshotSent) {
        pendingEvents.push(event);
        return;
      }
      sendEvent("order_status", event);
    });

    res.status(200);
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();
    // Send the latest order snapshot.
    const order = await getOrderById(userId, orderId);
    sendEvent("order_snapshot", order);
    snapshotSent = true;
    // Deliver any updates received while fetching the snapshot.
    for (const event of pendingEvents) {
      sendEvent("order_status", event);
    }

    pendingEvents.length = 0;
    // Keep the SSE connection alive.
    heartbeat = setInterval(() => {
      if (!res.writableEnded) {
        res.write(": heartbeat\n\n");
      }
    }, 20_000);
    // Clean up when the client disconnects.
    res.on("close", () => {
      isClosed = true;

      if (heartbeat) {
        clearInterval(heartbeat);
      }
      unsubscribe?.();
    });
  } catch (error) {
    unsubscribe?.();

    if (heartbeat) {
      clearInterval(heartbeat);
    }

    if (res.headersSent) {
      res.end();
      return;
    }

    next(error);
  }
};

