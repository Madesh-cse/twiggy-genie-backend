import { Request, Response, NextFunction } from "express";
import { menuSearchSchema } from "./menu.schema";
import { getRestaurantMenu } from "./menu.service";

export const getRestaurantMenuController = async (req: Request,res: Response,next: NextFunction): Promise<void> => {
  try {
    const restaurantId = Array.isArray(req.params.restaurantId)? req.params.restaurantId[0] ?? "": req.params.restaurantId;
    const filters = menuSearchSchema.parse(req.query);
    // Retrieve restaurant menu.
    const result = await getRestaurantMenu(restaurantId,filters);
    if (!result) {
      res.status(404).json({
        success: false,
        message: "Restaurant not found",
      });
      return;
    }
    res.status(200).json({
      success: true,
      message: "Restaurant menu retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
