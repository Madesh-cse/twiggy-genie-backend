import { Request, Response, NextFunction } from "express";
import { restaurantSearchSchema } from "./restaurant.schema";
import { searchRestaurants } from "./restaurant.service";

export const searchRestaurantsController = async (req: Request,res: Response,next: NextFunction): Promise<void> => {
  try {
    // Validate query parameters.
    const filters = restaurantSearchSchema.parse(req.query);
    const result = await searchRestaurants(filters);
    res.status(200).json({
      success: true,
      message: "Restaurants retrieved successfully",
      data: result.restaurants,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};
