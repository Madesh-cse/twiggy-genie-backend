import { Request, Response, NextFunction } from "express";
import {previewOrder,placeOrder,getOrderHistory,getOrderById,trackOrder,cancelOrder} from "./order.service";
import {orderPreviewSchema,placeOrderSchema,orderHistorySchema,cancelOrderSchema} from "./order.schema";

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


export const cancelOrderController = async ( req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const input = cancelOrderSchema.parse(req.body);
    const order = await cancelOrder(
      req.user!.id,
      req.params.orderId as string,
      input.reason
    );
    res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

