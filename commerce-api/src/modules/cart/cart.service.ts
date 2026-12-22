import mongoose from "mongoose";
import Cart from "../../models/cart.model";
import User from "../../models/user.model";
import Dish from "../../models/dish.model";
import Restaurant from "../../models/restaurant.model";
import AppError from "../../utils/app-error";
import { AddToCartInput,UpdateCartItemInput } from "./cart.schema";

// Normalize different allergen spellings.
const normalizeAllergen = (value: string): string => {
  const aliases: Record<string, string> = {
    peanuts: "peanut",
    milk: "dairy",
    eggs: "egg",
    tree_nuts: "tree_nut",
  };

  const normalized = value.trim().toLowerCase();
  return aliases[normalized] ?? normalized;
};

// Validate the user's dietary restrictions.
const validateDiet = (diet: string,vegType: string,jainFriendly: boolean): void => {
  if (diet === "veg" && vegType !== "veg") {
    throw new AppError(
      "This dish does not match your vegetarian preference",
      403
    );
  }
  if (diet === "eggetarian" && vegType === "nonveg") {
    throw new AppError(
      "Non-vegetarian dishes are not allowed for your diet",
      403
    );
  }
  if (diet === "jain" && (vegType !== "veg" || !jainFriendly)) {
    throw new AppError(
      "This dish is not suitable for your Jain preference",
      403
    );
  }
};

// Validate allergens in the selected dish.
const validateAllergens = (userAllergens: string[],dishAllergens: string[]): void => {
  const restrictedAllergens = new Set(userAllergens.map(normalizeAllergen));
  const matchingAllergens = dishAllergens.map(normalizeAllergen).filter((allergen) => restrictedAllergens.has(allergen));
  if (matchingAllergens.length > 0) {
    throw new AppError(
      `Dish contains your restricted allergens: ${matchingAllergens.join(", ")}`,
      403
    );
  }
};

// Add a dish to the authenticated user's cart.
export const addToCart = async (userId: string,input: AddToCartInput) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError("Invalid user ID", 400);
  }
  //Find authenticated user and preferences.
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError("User not found", 404);
  }
  if (!mongoose.isValidObjectId(input.dishId)) {
    throw new AppError("Invalid dish ID", 400);
  }
  const dish = await Dish.findById(input.dishId);
  if (!dish) {
    throw new AppError("Dish not found", 404);
  }

  // Find the restaurant.
  const restaurant = await Restaurant.findById(dish.restaurantId);
  if (!restaurant) {
    throw new AppError("Restaurant not found", 404);
  }
  if (!restaurant.isOpen) {
    throw new AppError(
      "This restaurant is currently closed",
      409
    );
  }
  validateDiet(user.profile.diet,dish.vegType,dish.jainFriendly);
  validateAllergens(user.profile.allergens,dish.allergens);
  //Find existing user cart.
  let cart = await Cart.findOne({ user: user._id });
  // Prevent multiple restaurants in one cart.
  if (cart &&cart.restaurant.toString() !== restaurant._id.toString()) {
    throw new AppError(
      "Your cart already contains items from another restaurant. Clear your cart before switching restaurants.",
      409
    );
  }

  //Create a cart if one doesn't exist.
  if (!cart) {
    cart = new Cart({
      user: user._id,
      restaurant: restaurant._id,
      items: [],
      subtotal: 0,
    });
  }

  //Add or update the dish quantity.
  const existingItem = cart.items.find(
    (item) => item.dish.toString() === dish._id.toString()
  );

  if (existingItem) {
    const newQuantity =
      existingItem.quantity + input.quantity;

    if (newQuantity > 20) {
      throw new AppError(
        "Maximum quantity per dish is 20",
        400
      );
    }

    existingItem.quantity = newQuantity;
  } else {
    cart.items.push({
      dish: dish._id,
      name: dish.name,
      price: dish.price,
      quantity: input.quantity,
    });
  }

  //Calculate subtotal using database prices.
  cart.subtotal = cart.items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  await cart.save();
  return cart;
};


export const getCart = async (userId: string) => {
  // Validate authenticated user ID.
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError("Invalid user ID", 400);
  }

  // Retrieve only this user's cart.
  const cart = await Cart.findOne({user: userId,})
    .populate({
      path: "restaurant",
      select: "name city cuisine rating isOpen",
    })
    .populate({
      path: "items.dish",
      select: "name vegType jainFriendly allergens price rating",
    })
    .lean();
  if (!cart) {
    return {
      restaurant: null,
      items: [],
      subtotal: 0,
      totalItems: 0,
    };
  }

  const totalItems = cart.items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return {...cart,totalItems,};
};



export const updateCartItem = async (userId: string,dishId: string,quantity: number) => {
  if (!mongoose.isValidObjectId(userId) ||!mongoose.isValidObjectId(dishId)) {
    throw new AppError("Invalid user or dish ID", 400);
  }
  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    throw new AppError("Cart not found", 404);
  }

  // Find the selected cart item.
  const item = cart.items.find((item) => item.dish.toString() === dishId);
  if (!item) {
    throw new AppError("Dish not found in cart", 404);
  }
  const dish = await Dish.findById(dishId);
  if (!dish) {
    throw new AppError("Dish no longer exists", 404);
  }
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError("User not found", 404);
  }
  validateDiet(
    user.profile.diet,
    dish.vegType,
    dish.jainFriendly
  );
  validateAllergens(
    user.profile.allergens,
    dish.allergens
  );

  //Update quantity and current price.
  item.quantity = quantity;
  item.price = dish.price;
  item.name = dish.name;
  // Recalculate subtotal.
  cart.subtotal = cart.items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  await cart.save();
  return cart;
};


export const removeCartItem = async (userId: string,dishId: string) => {
  if (!mongoose.isValidObjectId(userId) ||!mongoose.isValidObjectId(dishId)) {
    throw new AppError("Invalid user or dish ID", 400);
  }
  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    throw new AppError("Cart not found", 404);
  }

  // Check whether the item exists.
  const itemExists = cart.items.some((item) => item.dish.toString() === dishId);
  if (!itemExists) {
    throw new AppError("Dish not found in cart", 404);
  }

  //Remove selected item.
  cart.items = cart.items.filter(
    (item) => item.dish.toString() !== dishId
  ) as typeof cart.items;

  // Recalculate subtotal.
  cart.subtotal = cart.items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  // Clear restaurant reference when cart is empty.
  if (cart.items.length === 0) {
    await Cart.deleteOne({ _id: cart._id });

    return {
      message: "Cart is now empty",
      items: [],
      subtotal: 0,
    };
  }

  await cart.save();

  return cart;
};
