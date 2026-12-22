import Restaurant from "../../models/restaurant.model";
import Dish from "../../models/dish.model";
import { RestaurantSearchInput } from "./restaurant.schema";

export const searchRestaurants = async (filters: RestaurantSearchInput) => {
  const {city,cuisine,vegOnly,minRating,maxPrice,page,limit,sortBy,sortOrder,} = filters;
  // create a  restaurant filters.
  const restaurantFilter: Record<string, unknown> = {
    city: { $regex: `^${city}$`, $options: "i" },
  };

  if (cuisine) {
    restaurantFilter.cuisine = {
      $regex: cuisine,
      $options: "i",
    };
  }
  if (minRating !== undefined) {
    restaurantFilter.rating = { $gte: minRating };
  }
  // create a dish filters when dish-level filtering is requested.
  if (vegOnly !== undefined || maxPrice !== undefined) {
    const dishFilter: Record<string, unknown> = {};
    if (vegOnly === true) {
      dishFilter.vegType = "veg";
    }
    else if (vegOnly === false) {
      dishFilter.vegType = { $in: ["nonveg", "egg"] };
    }
    if (maxPrice !== undefined) {
      dishFilter.price = { $lte: maxPrice };
    }
    const matchingRestaurantIds = await Dish.distinct("restaurantId",dishFilter);
    restaurantFilter._id = {
      $in: matchingRestaurantIds,
    };
  }
//   arrange the dishes in ascending order 
  const sortDirection = sortOrder === "asc" ? 1 : -1;
  const sortOptions: Record<string, 1 | -1> = {
    [sortBy]: sortDirection,
  };
  const skip = (page - 1) * limit;
  const [restaurants, total] = await Promise.all([
    Restaurant.find(restaurantFilter)
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)
      .lean(),

    Restaurant.countDocuments(restaurantFilter),
  ]);
  return {
    restaurants,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};
