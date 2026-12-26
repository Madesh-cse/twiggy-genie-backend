import Restaurant from "../../models/restaurant.model";
import Dish from "../../models/dish.model";
import { RestaurantSearchInput } from "./restaurant.schema";

export const searchRestaurants = async (filters: RestaurantSearchInput,) => {
  const { city, cuisine, vegOnly, minRating, maxPrice, page, limit, sortBy, sortOrder, } = filters;

  // Build restaurant filters.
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

  // Apply dish-level filters when requested.
  if (vegOnly !== undefined || maxPrice !== undefined) {
    const dishFilter: Record<string, unknown> = {};
    if (vegOnly === true) {
      dishFilter.vegType = "veg";
    } else if (vegOnly === false) {
      dishFilter.vegType = { $in: ["nonveg", "egg"] };
    }
    if (maxPrice !== undefined) {
      dishFilter.price = { $lte: maxPrice };
    }
    const matchingRestaurantIds = await Dish.distinct( "restaurantId", dishFilter,);
    restaurantFilter._id = {
      $in: matchingRestaurantIds,
    };
  }

  // Configure sorting.
  const sortDirection = sortOrder === "asc" ? 1 : -1;
  const sortOptions: Record<string, 1 | -1> = {
    [sortBy]: sortDirection,
  };

  const skip = (page - 1) * limit;
  // Fetch only restaurant fields needed by the AI agent.
  const [restaurants, total] = await Promise.all([
    Restaurant.find(restaurantFilter)
      .select(
        "externalId name city cuisine imageUrl rating isOpen priceBand",
      )
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)
      .lean(),

    Restaurant.countDocuments(restaurantFilter),
  ]);

  return {
    restaurants: restaurants.map((restaurant) => ({
      id: restaurant.externalId,
      name: restaurant.name,
      city: restaurant.city,
      cuisine: restaurant.cuisine,
      imageUrl: restaurant.imageUrl,
      rating: restaurant.rating,
      isOpen: restaurant.isOpen,
      priceBand: restaurant.priceBand,
    })),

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
