import "dotenv/config";
import "../dns.js";
import mongoose from "mongoose";
import { connectDatabase } from "../config/database";
import Restaurant from "../models/restaurant.model";
import Dish from "../models/dish.model";
import restaurantsData from "../../../../dataset/restaurants.json";
import dishesData from "../../../../dataset/dishes.json";
import {getRestaurantImage,getDishImage,} from "../data/image-catalog";

type ImageData = {
  image_url?: string;
};

const seedRestaurants = async (): Promise<void> => {
  console.log("Starting restaurant seeding...");

  const restaurantOperations = restaurantsData.map((restaurant) => {
    const imageUrl =
      (restaurant as typeof restaurant & ImageData).image_url ||
      getRestaurantImage(restaurant.cuisine,restaurant.id);

    return {
      updateOne: {
        filter: { externalId: restaurant.id },
        update: {
          $set: {
            externalId: restaurant.id,
            name: restaurant.name,
            city: restaurant.city,
            cuisine: restaurant.cuisine,
            description: restaurant.description,
            imageUrl,
            lat: restaurant.lat,
            lng: restaurant.lng,
            rating: restaurant.rating,
            openHours: restaurant.open_hours,
            isOpen: restaurant.is_open,
            priceBand: restaurant.price_band,
            location: {
              type: "Point" as const,
              coordinates: [restaurant.lng, restaurant.lat],
            },
          },
        },
        upsert: true,
      },
    };
  });

  const result = await Restaurant.bulkWrite(restaurantOperations);

  console.log(`Restaurants processed: ${restaurantOperations.length}`);
  console.log(`Inserted: ${result.upsertedCount}`);
  console.log(`Modified: ${result.modifiedCount}`);
};

const seedDishes = async (): Promise<void> => {
  console.log("Starting dish seeding...");

  const restaurantRecords = await Restaurant.find()
    .select("_id externalId")
    .lean();

  const restaurantMap = new Map(
    restaurantRecords.map((restaurant) => [
      restaurant.externalId,
      restaurant._id,
    ])
  );

  const dishOperations = dishesData.map((dish) => {
    const restaurantId = restaurantMap.get(dish.restaurant_id);

    if (!restaurantId) {
      throw new Error(
        `Restaurant not found for dish: ${dish.id}, restaurant: ${dish.restaurant_id}`
      );
    }

    const imageUrl =
      (dish as typeof dish & ImageData).image_url ||
      getDishImage(dish.name,dish.id);

    return {
      updateOne: {
        filter: { externalId: dish.id },
        update: {
          $set: {
            externalId: dish.id,
            restaurantId,
            name: dish.name,
            imageUrl,
            vegType: dish.veg_type,
            jainFriendly: dish.jain_friendly,
            spiceLevel: dish.spice_level,
            allergens: dish.allergens,
            price: dish.price,
            prepMinutes: dish.prep_minutes,
            rating: dish.rating,
          },
        },
        upsert: true,
      },
    };
  });

  const result = await Dish.bulkWrite(dishOperations);

  console.log(`Dishes processed: ${dishOperations.length}`);
  console.log(`Inserted: ${result.upsertedCount}`);
  console.log(`Modified: ${result.modifiedCount}`);
};

const verifySeedData = async (): Promise<void> => {
  console.log("\nVerifying database records...");

  const restaurantCount = await Restaurant.countDocuments();
  const dishCount = await Dish.countDocuments();

  const restaurantIds = (await Restaurant.distinct(
    "_id"
  )) as mongoose.Types.ObjectId[];

  const invalidDishReferences = await Dish.countDocuments({
    restaurantId: { $nin: restaurantIds },
  });

  const restaurantsWithoutImages = await Restaurant.countDocuments({
    imageUrl: { $in: ["", null] },
  });

  const dishesWithoutImages = await Dish.countDocuments({
    imageUrl: { $in: ["", null] },
  });

  console.log(`Restaurants: ${restaurantCount}`);
  console.log(`Dishes: ${dishCount}`);
  console.log(`Invalid dish references: ${invalidDishReferences}`);
  console.log(`Restaurants without images: ${restaurantsWithoutImages}`);
  console.log(`Dishes without images: ${dishesWithoutImages}`);

  if (
    restaurantCount !== 120 ||
    dishCount !== 3000 ||
    invalidDishReferences !== 0 ||
    restaurantsWithoutImages !== 0 ||
    dishesWithoutImages !== 0
  ) {
    throw new Error("Database verification failed!");
  }

  console.log("All database checks passed!");
};

const runSeed = async (): Promise<void> => {
  try {
    await connectDatabase();
    await seedRestaurants();
    await seedDishes();
    await verifySeedData();

    console.log("Database seeding completed successfully.");
  } catch (error) {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

void runSeed();
