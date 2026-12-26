import Restaurant from "../../models/restaurant.model";
import Dish from "../../models/dish.model";
import { MenuSearchInput } from "./menu.schema";

export const getRestaurantMenu = async ( restaurantExternalId: string, filters: MenuSearchInput,) => {
  const restaurant = await Restaurant.findOne({
    externalId: restaurantExternalId,
  }).lean();

  if (!restaurant) {
    return null;
  }

  // Build dish filters.
  const dishFilter: Record<string, unknown> = {
    restaurantId: restaurant._id,
  };

  if (filters.vegType) {
    dishFilter.vegType = filters.vegType;
  }

  if (filters.jainFriendly !== undefined) {
    dishFilter.jainFriendly = filters.jainFriendly;
  }

  if (filters.maxPrice !== undefined) {
    dishFilter.price = {
      $lte: filters.maxPrice,
    };
  }

  if (filters.maxSpiceLevel !== undefined) {
    dishFilter.spiceLevel = {
      $lte: filters.maxSpiceLevel,
    };
  }

  if (filters.excludeAllergens.length > 0) {
    dishFilter.allergens = {
      $nin: filters.excludeAllergens,
    };
  }

  // Configure sorting.
  const sortDirection = filters.sortOrder === "asc" ? 1 : -1;

  const sortOptions: Record<string, 1 | -1> = {
    [filters.sortBy]: sortDirection,
  };

  const skip = (filters.page - 1) * filters.limit;

  // Fetch only fields required by the AI ordering workflow.
  const [dishes, total] = await Promise.all([
    Dish.find(dishFilter)
      .select(
        "externalId name imageUrl vegType jainFriendly spiceLevel allergens price prepMinutes rating",
      )
      .sort(sortOptions)
      .skip(skip)
      .limit(filters.limit)
      .lean(),

    Dish.countDocuments(dishFilter),
  ]);

  return {
    restaurant: {
      id: restaurant.externalId,
      name: restaurant.name,
      city: restaurant.city,
      cuisine: restaurant.cuisine,
      rating: restaurant.rating,
      isOpen: restaurant.isOpen,
    },

    dishes: dishes.map((dish) => ({
      id: dish._id.toString(),
      externalId: dish.externalId,
      name: dish.name,
      imageUrl: dish.imageUrl,
      vegType: dish.vegType,
      jainFriendly: dish.jainFriendly,
      spiceLevel: dish.spiceLevel,
      allergens: dish.allergens,
      price: dish.price,
      prepMinutes: dish.prepMinutes,
      rating: dish.rating,
    })),

    pagination: {
      total,
      page: filters.page,
      limit: filters.limit,
      totalPages: Math.ceil(total / filters.limit),
      hasNextPage: filters.page * filters.limit < total,
      hasPreviousPage: filters.page > 1,
    },
  };
};
