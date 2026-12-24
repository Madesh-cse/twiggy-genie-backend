
import mongoose from "mongoose";
import Cart from "../../models/cart.model";
import User from "../../models/user.model";
import Dish from "../../models/dish.model";
import Restaurant from "../../models/restaurant.model";
import AppError from "../../utils/app-error";
import type { AddToCartInput } from "./cart.schema";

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

const validateAllergens = (userAllergens: string[],dishAllergens: string[]): void => {
  const restricted = new Set(userAllergens.map(normalizeAllergen));
  const matches = dishAllergens
    .map(normalizeAllergen)
    .filter((allergen) => restricted.has(allergen));

  if (matches.length > 0) {
    throw new AppError(
      `Dish contains your restricted allergens: ${matches.join(", ")}`,
      403
    );
  }
};

const validateDishForUser = (
  user: {
    profile: {
      diet: string;
      allergens: string[];
      budget: number;
    };
  },
  dish: {
    name: string;
    price: number;
    vegType: string;
    jainFriendly: boolean;
    allergens: string[];
  }
): void => {
  if (dish.price > user.profile.budget) {
    throw new AppError(
      `This dish exceeds your individual dish budget of ₹${user.profile.budget}`,
      400
    );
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
};

const calculateSubtotal = (
  items: { price: number; quantity: number }[]
): number =>
  items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

const emptyCartResponse = {
  restaurant: null,
  items: [],
  subtotal: 0,
  totalItems: 0,
};

const getAuthenticatedUser = async (userId: string) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError("Invalid user ID", 400);
  }
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError("User not found", 404);
  }
  return user;
};

// Add a dish to the authenticated user's cart.
export const addToCart = async (userId: string,input: AddToCartInput) => {
  const user = await getAuthenticatedUser(userId);

  if (!mongoose.isValidObjectId(input.dishId)) {
    throw new AppError("Invalid dish ID", 400);
  }

  const dish = await Dish.findById(input.dishId);
  if (!dish) {
    throw new AppError("Dish not found", 404);
  }

  const restaurant = await Restaurant.findById(dish.restaurantId);
  if (!restaurant) {
    throw new AppError("Restaurant not found", 404);
  }

  if (!restaurant.isOpen) {
    throw new AppError("This restaurant is currently closed", 409);
  }

  validateDishForUser(user, dish);
  let cart = await Cart.findOne({ user: user._id });
  if (cart && cart.restaurant.toString() !== restaurant._id.toString()) {
    throw new AppError(
      "Your cart already contains items from another restaurant. Clear your cart before switching restaurants.",
      409
    );
  }

  if (!cart) {
    cart = new Cart({
      user: user._id,
      restaurant: restaurant._id,
      items: [],
      subtotal: 0,
    });
  }

  const existingItem = cart.items.find(
    (item) => item.dish.toString() === dish._id.toString()
  );

  if (existingItem) {
    const newQuantity = existingItem.quantity + input.quantity;

    if (newQuantity > 20) {
      throw new AppError(
        "Maximum quantity per dish is 20",
        400
      );
    }

    existingItem.quantity = newQuantity;
    existingItem.price = dish.price;
    existingItem.name = dish.name;
  } else {
    cart.items.push({
      dish: dish._id,
      name: dish.name,
      price: dish.price,
      quantity: input.quantity,
    });
  }
  cart.subtotal = calculateSubtotal(cart.items);
  await cart.save();
  return getCart(userId);
};

// Retrieve the authenticated user's cart.
export const getCart = async (userId: string) => {
  const user = await getAuthenticatedUser(userId);
  const cart = await Cart.findOne({ user: user._id })
    .populate({
      path: "restaurant",
      select: "name city cuisine rating isOpen",
    })
    .populate({
      path: "items.dish",
      select: "name imageUrl vegType jainFriendly allergens price rating",
    })
    .lean();

  if (!cart) {
    return emptyCartResponse;
  }

  const totalItems = cart.items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return {
    ...cart,
    totalItems,
  };
};

// Update an existing cart item's quantity.
export const updateCartItem = async (userId: string,dishId: string, quantity: number) => {
  const user = await getAuthenticatedUser(userId);

  if (!mongoose.isValidObjectId(dishId)) {
    throw new AppError("Invalid dish ID", 400);
  }

  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
    throw new AppError(
      "Quantity must be between 1 and 20",
      400
    );
  }

  const cart = await Cart.findOne({ user: user._id });
  if (!cart) {
    throw new AppError("Cart not found", 404);
  }

  const item = cart.items.find((cartItem) => cartItem.dish.toString() === dishId);

  if (!item) {
    throw new AppError("Dish not found in cart", 404);
  }
  const dish = await Dish.findById(dishId);
  if (!dish) {
    throw new AppError("Dish no longer exists", 404);
  }
  validateDishForUser(user, dish);
  item.quantity = quantity;
  item.price = dish.price;
  item.name = dish.name;
  cart.subtotal = calculateSubtotal(cart.items);
  await cart.save();
  return getCart(userId);
};

// Remove one dish from the cart.
export const removeCartItem = async (userId: string,dishId: string) => {
  const user = await getAuthenticatedUser(userId);

  if (!mongoose.isValidObjectId(dishId)) {
    throw new AppError("Invalid dish ID", 400);
  }

  const cart = await Cart.findOne({ user: user._id });
  if (!cart) {
    throw new AppError("Cart not found", 404);
  }

  const itemExists = cart.items.some((item) => item.dish.toString() === dishId);
  if (!itemExists) {
    throw new AppError("Dish not found in cart", 404);
  }
  cart.items = cart.items.filter((item) => item.dish.toString() !== dishId) as typeof cart.items;

  cart.subtotal = calculateSubtotal(cart.items);
  if (cart.items.length === 0) {
    await Cart.deleteOne({ _id: cart._id });
    return emptyCartResponse;
  }
  await cart.save();
  return getCart(userId);
};

// Clear the authenticated user's entire cart.
export const clearCart = async (userId: string) => {
  const user = await getAuthenticatedUser(userId);
  await Cart.deleteOne({ user: user._id });
  return {
    message: "Cart cleared successfully",
    ...emptyCartResponse,
  };
};
