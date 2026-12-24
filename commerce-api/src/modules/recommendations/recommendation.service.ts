import { Types } from "mongoose";
import User from "../../models/user.model";
import Restaurant from "../../models/restaurant.model";
import Dish from "../../models/dish.model";
import AppError from "../../utils/app-error";
import { getCurrentWeather, WeatherContext } from "./weather.service";
import { getTimeContext } from "./time-context.service";

const ALLERGEN_ALIASES: Record<string, string> = {
  peanuts: "peanut",
  milk: "dairy",
  eggs: "egg",
  tree_nuts: "tree_nut",
};

const MEAL_KEYWORDS: Record<string, string[]> = {
  breakfast: ["idli", "dosa", "poha", "upma", "pancake", "omelette", "paratha"],
  brunch: ["sandwich", "wrap", "salad", "dosa", "pasta"],
  lunch: ["thali", "rice", "biryani", "meal", "curry", "roti"],
  evening_snacks: ["samosa", "pakora", "puff", "chaat", "roll", "fries", "snack"],
  dinner: ["biryani", "paneer", "curry", "roti", "noodles", "rice", "soup"],
  late_night: ["sandwich", "noodles", "wrap", "soup", "roll"],
};

const WEATHER_KEYWORDS: Record<string, string[]> = {
  rainy: ["soup", "pakora", "pav", "chai", "tea", "hot"],
  stormy: ["soup", "pakora", "chai", "tea", "hot"],
  snowy: ["soup", "tea", "coffee", "hot"],
  cool: ["soup", "tea", "coffee", "hot", "noodles"],
  hot: ["juice", "salad", "lassi", "smoothie", "ice", "cool"],
  clear: ["grill", "salad", "light", "fresh"],
  cloudy: ["snack", "soup", "sandwich"],
  foggy: ["soup", "tea", "coffee", "hot"],
};

function normalizeAllergen(value: string): string {
  const normalized = value.trim().toLowerCase();
  return ALLERGEN_ALIASES[normalized] ?? normalized;
}

function isDietCompatible(diet: string, vegType: string, jainFriendly: boolean): boolean {
  switch (diet) {
    case "veg":
      return vegType === "veg";

    case "jain":
      return vegType === "veg" && jainFriendly;

    case "eggetarian":
      return vegType === "veg" || vegType === "egg";

    case "nonveg":
      return true;

    default:
      return false;
  }
}

function containsAllergen(dishAllergens: string[],userAllergens: string[]): boolean {
  const dishSet = new Set(dishAllergens.map(normalizeAllergen));
  return userAllergens.some((allergen) =>
    dishSet.has(normalizeAllergen(allergen))
  );
}

function calculateScore(
  dish: {
    name: string;
    rating: number;
    prepMinutes: number;
  },
  mealPeriod: string,
  weatherCategory: string | null
): number {
  const name = dish.name.toLowerCase();
  const mealMatches = MEAL_KEYWORDS[mealPeriod] ?? [];
  const weatherMatches = weatherCategory? WEATHER_KEYWORDS[weatherCategory] ?? []: [];
  const mealScore = mealMatches.some((keyword) =>name.includes(keyword) ) ? 30 : 0;
  const weatherScore = weatherMatches.some((keyword) =>name.includes(keyword) )  ? 20  : 0;
  const ratingScore = (dish.rating / 5) * 30;
  const preparationScore = Math.max( 0, 20 - dish.prepMinutes / 2);
  return mealScore + weatherScore + ratingScore + preparationScore;
}

export async function getContextualRecommendations( userId: string, requestedLimit = 10) {
  if (!Types.ObjectId.isValid(userId)) {
    throw new AppError("Invalid user ID.", 400);
  }

  const user = await User.findById(userId);

  if (!user) {
    throw new AppError("User not found.", 404);
  }

  const profile = user.profile;
  const timeContext = getTimeContext();
  let weather: WeatherContext | null = null;
  let weatherUnavailable = false;

  try {
    weather = await getCurrentWeather(profile.city);
  } catch {
    weatherUnavailable = true;
  }

  const restaurants = await Restaurant.find({
    city: new RegExp(
      `^${profile.city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
      "i"
    ),
    isOpen: true,
  }).select(
    "name externalId city cuisine rating imageUrl openHours isOpen"
  );

  if (restaurants.length === 0) {
    return {
      context: {
        time: timeContext,
        weather,
        weatherUnavailable,
      },
      total: 0,
      recommendations: [],
    };
  }

  const restaurantMap = new Map(
    restaurants.map((restaurant) => [
      restaurant._id.toString(),
      restaurant,
    ])
  );

  const dietFilter: Record<string, unknown> = {};

  if (profile.diet === "veg" || profile.diet === "jain") {
    dietFilter.vegType = "veg";
  } else if (profile.diet === "eggetarian") {
    dietFilter.vegType = { $in: ["veg", "egg"] };
  }

  if (profile.diet === "jain") {
    dietFilter.jainFriendly = true;
  }

  const dishes = await Dish.find({
    restaurantId: { $in: restaurants.map((restaurant) => restaurant._id) },
    price: { $lte: profile.budget },
    ...dietFilter,
  }).limit(1000);

  const userAllergens = profile.allergens ?? [];
  const eligibleDishes = dishes.filter((dish) => {
    return (
      isDietCompatible(
        profile.diet,
        dish.vegType,
        dish.jainFriendly
      ) &&
      !containsAllergen(dish.allergens, userAllergens)
    );
  });

  const weatherCategory = weather?.category ?? null;
  const ranked = eligibleDishes
    .map((dish) => {
      const restaurant = restaurantMap.get(
        dish.restaurantId.toString()
      );

      if (!restaurant) return null;

      const score = calculateScore(
        {
          name: dish.name,
          rating: dish.rating,
          prepMinutes: dish.prepMinutes,
        },
        timeContext.mealPeriod,
        weatherCategory
      );

      return {
        dish: {
          id: dish._id,
          externalId: dish.externalId,
          name: dish.name,
          imageUrl: dish.imageUrl,
          price: dish.price,
          rating: dish.rating,
          vegType: dish.vegType,
          jainFriendly: dish.jainFriendly,
          spiceLevel: dish.spiceLevel,
          prepMinutes: dish.prepMinutes,
        },
        restaurant: {
          id: restaurant._id,
          externalId: restaurant.externalId,
          name: restaurant.name,
          city: restaurant.city,
          cuisine: restaurant.cuisine,
          rating: restaurant.rating,
          imageUrl: restaurant.imageUrl,
          openHours: restaurant.openHours,
          isOpen: restaurant.isOpen,
        },
        score: Math.round(score * 100) / 100,
      };
    })
    .filter((item) => item !== null)
    .sort((a, b) => b.score - a.score);

  const limit = Math.min(Math.max(requestedLimit, 1), 20);

  return {
    context: {
      time: timeContext,
      weather,
      weatherUnavailable,
    },
    total: ranked.length,
    recommendations: ranked.slice(0, limit),
  };
}
