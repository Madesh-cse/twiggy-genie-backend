import { Request, Response, NextFunction } from "express";
import {addToCart,getCart,updateCartItem,removeCartItem,clearCart,} from "./cart.service";
import {addToCartSchema,updateCartItemSchema,} from "./cart.schema";

export const addToCartController = async (req: Request,res: Response,next: NextFunction): Promise<void> => {
  try {
    const cart = await addToCart(req.user!.id,addToCartSchema.parse(req.body));
    res.status(200).json({
      success: true,
      message: "Item added to cart successfully",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

export const getCartController = async ( req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const cart = await getCart(req.user!.id);
    res.status(200).json({
      success: true,
      message: "Cart retrieved successfully",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCartItemController = async (req: Request,res: Response,next: NextFunction): Promise<void> => {
  try {
    const dishId = req.params.dishId as string;
    const { quantity } = updateCartItemSchema.parse(req.body);
    const cart = await updateCartItem(req.user!.id,dishId,quantity);
    res.status(200).json({
      success: true,
      message: "Cart item updated successfully",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

export const removeCartItemController = async (req: Request,res: Response,next: NextFunction): Promise<void> => {
  try {
    const dishId = req.params.dishId as string;
    const cart = await removeCartItem(req.user!.id,dishId);
    res.status(200).json({
      success: true,
      message: "Cart item removed successfully",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};

export const clearCartController = async (req: Request, res: Response,next: NextFunction): Promise<void> => {
  try {
    const cart = await clearCart(req.user!.id);
    res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      data: cart,
    });
  } catch (error) {
    next(error);
  }
};
