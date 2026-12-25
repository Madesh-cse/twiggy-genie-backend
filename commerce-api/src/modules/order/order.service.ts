import mongoose from "mongoose";
import { createHash, randomBytes } from "node:crypto";

import Cart from "../../models/cart.model";
import User from "../../models/user.model";
import Dish from "../../models/dish.model";
import Restaurant from "../../models/restaurant.model";
import Order, { type OrderStatus } from "../../models/order.model";
import OrderConfirmation from "../../models/order-confirmation.model";
import AppError from "../../utils/app-error";
import type { OrderPreviewInput, PlaceOrderInput,OrderHistoryInput} from "./order.schema";

const DELIVERY_FEE = 30;
const TAX_RATE = 0.05;
const HIGH_VALUE_THRESHOLD = 2000;
const ESTIMATED_TRAVEL_MINUTES = 15;
const CONFIRMATION_EXPIRY_MINUTES = 10;

const hashValue = (value: string): string =>
  createHash("sha256").update(value).digest("hex");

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
      `${dish.name} exceeds your individual dish budget of ₹${user.profile.budget}`,
      400
    );
  }

  if (user.profile.diet === "veg" && dish.vegType !== "veg") {
    throw new AppError(`${dish.name} does not match your vegetarian preference`, 403 );
  }

  if (
    user.profile.diet === "eggetarian" &&dish.vegType === "nonveg") {
    throw new AppError(`${dish.name} does not match your eggetarian preference`,403);
  }

  if (user.profile.diet === "jain" &&(dish.vegType !== "veg" || !dish.jainFriendly)) {
    throw new AppError(`${dish.name} is not suitable for your Jain preference`,403 );
  }

  const restricted = new Set(user.profile.allergens.map(normalizeAllergen) );
  const matches = dish.allergens.map(normalizeAllergen).filter((allergen) => restricted.has(allergen));
  if (matches.length > 0) {
    throw new AppError(`${dish.name} contains restricted allergens: ${matches.join(", ")}`, 403);
  }
};

const calculateSubtotal = ( items: { price: number; quantity: number }[]): number =>
  items.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

const buildOrderSnapshot = async (userId: string, input: OrderPreviewInput) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError("Invalid user ID", 400);
  }

  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const cart = await Cart.findOne({ user: user._id }).lean();
  if (!cart || cart.items.length === 0) {
    throw new AppError("Your cart is empty", 400);
  }

  const restaurant = await Restaurant.findById(cart.restaurant).lean();
  if (!restaurant) {
    throw new AppError("Restaurant not found", 404);
  }

  if (!restaurant.isOpen) {
    throw new AppError(
      "This restaurant is currently closed.",
      409
    );
  }

  const deliveryAddress = input.deliveryAddress?.trim() || user.profile.address?.trim();

  if (!deliveryAddress) {
    throw new AppError("Please provide a delivery address before checkout.", 400);
  }

  const dishes = await Dish.find({
    _id: { $in: cart.items.map((item) => item.dish) },
    restaurantId: restaurant._id,
  }).lean();

  if (dishes.length !== cart.items.length) {
    throw new AppError(
      "One or more cart items are no longer available.",
      409
    );
  }

  const dishMap = new Map(dishes.map((dish) => [dish._id.toString(), dish]));
  const items = cart.items.map((cartItem) => {
    const dish = dishMap.get(cartItem.dish.toString());

    if (!dish) {
      throw new AppError("A dish is no longer available.", 409);
    }

    validateDishForUser(user, dish);

    return {
      dish: dish._id,
      name: dish.name,
      imageUrl: dish.imageUrl,
      price: dish.price,
      quantity: cartItem.quantity,
      total: dish.price * cartItem.quantity,
      prepMinutes: dish.prepMinutes,
    };
  });

  const subtotal = calculateSubtotal(items);
  const deliveryFee = DELIVERY_FEE;
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  const total = subtotal + deliveryFee + tax;
  const preparationMinutes = Math.max( ...items.map((item) => item.prepMinutes) );
  const estimatedDeliveryMinutes =preparationMinutes + ESTIMATED_TRAVEL_MINUTES;
  const pricing = {
    subtotal,
    deliveryFee,
    tax,
    total,
  };

  const deliveryDetails = {
    address: deliveryAddress,
    city: user.profile.city,
  };

  const snapshot = {
    userId: user._id.toString(),
    restaurantId: restaurant._id.toString(),
    items: items.map((item) => ({
      dish: item.dish.toString(),
      price: item.price,
      quantity: item.quantity,
    })),
    deliveryAddress: deliveryDetails,
    pricing,
    estimatedDeliveryMinutes,
  };

  return {
    user,
    restaurant,
    items,
    pricing,
    deliveryAddress: deliveryDetails,
    estimatedDeliveryMinutes,
    snapshotHash: hashValue(JSON.stringify(snapshot)),
  };
};

export const previewOrder = async (userId: string, input: OrderPreviewInput) => {
  const result = await buildOrderSnapshot(userId, input);
  const confirmationId = randomBytes(32).toString("hex");
  const tokenHash = hashValue(confirmationId);
  const expiresAt = new Date(Date.now() + CONFIRMATION_EXPIRY_MINUTES * 60 * 1000 );

  await OrderConfirmation.deleteMany({
    user: result.user._id,
    usedAt: null,
  });

  await OrderConfirmation.create({
    user: result.user._id,
    tokenHash,
    snapshotHash: result.snapshotHash,
    expiresAt,
    usedAt: null,
  });

  const highValue =result.pricing.total > HIGH_VALUE_THRESHOLD;
  return {
    restaurant: {
      id: result.restaurant._id,
      name: result.restaurant.name,
      city: result.restaurant.city,
      cuisine: result.restaurant.cuisine,
    },
    items: result.items,
    deliveryAddress: result.deliveryAddress,
    pricing: result.pricing,
    estimatedDeliveryMinutes: result.estimatedDeliveryMinutes,
    requiresAdditionalConfirmation: highValue,
    confirmationId,
    expiresAt,
    message: highValue
      ? "Your order exceeds ₹2,000 and requires additional confirmation."
      : "Review your order before placing it.",
  };
};

export const placeOrder = async ( userId: string, input: PlaceOrderInput) => {
  const current = await buildOrderSnapshot(userId, {deliveryAddress: input.deliveryAddress,});
  const highValue =current.pricing.total > HIGH_VALUE_THRESHOLD;
  if (highValue && !input.confirmHighValue) {
    throw new AppError(
      "Your order exceeds ₹2,000. Please explicitly confirm the high-value order.",
      400
    );
  }

  const tokenHash = hashValue(input.confirmationId);
  const confirmation = await OrderConfirmation.findOneAndUpdate(
    {
      user: current.user._id,
      tokenHash,
      snapshotHash: current.snapshotHash,
      usedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: { usedAt: new Date() },
    },
    { new: true }
  );

  if (!confirmation) {
    throw new AppError(
      "Confirmation ID is invalid, expired, already used, or your order has changed. Please preview your order again.",
      409
    );
  }

  try {
    const order = await Order.create({
      user: current.user._id,
      restaurant: current.restaurant._id,
      items: current.items.map((item) => ({
        dish: item.dish,
        name: item.name,
        imageUrl: item.imageUrl,
        price: item.price,
        quantity: item.quantity,
      })),
      pricing: current.pricing,
      deliveryAddress: current.deliveryAddress,
      estimatedDeliveryMinutes: current.estimatedDeliveryMinutes,
      status: "PLACED",
    });
    await Cart.deleteOne({ user: current.user._id });
    return order;
  } catch (error) {
    await OrderConfirmation.updateOne(
      { _id: confirmation._id, usedAt: confirmation.usedAt },
      { $set: { usedAt: null } }
    );

    throw error;
  }
};

export const getOrderHistory = async ( userId: string, input: OrderHistoryInput) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError("Invalid user ID", 400);
  }

  const page = input.page;
  const limit = input.limit;
  const skip = (page - 1) * limit;
  const filter = { user: new mongoose.Types.ObjectId(userId) };
  const [orders, totalOrders] = await Promise.all([
    Order.find(filter)
      .populate("restaurant", "name city cuisine imageUrl")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalOrders / limit),
      totalOrders,
      limit,
      hasNextPage: page * limit < totalOrders,
      hasPreviousPage: page > 1,
    },
  };
};


// get the order Histroy based on the API
export const getOrderById = async (userId: string,orderId: string) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError("Invalid user ID", 400);
  }

  if (!mongoose.isValidObjectId(orderId)) {
    throw new AppError("Invalid order ID", 400);
  }

  const order = await Order.findOne({_id: orderId,user: userId,})
    .populate("restaurant", "name city cuisine imageUrl address")
    .populate("items.dish", "name imageUrl")
    .lean();

  if (!order) {
    throw new AppError("Order not found", 404);
  }
  return order;
};



export const trackOrder = async (userId: string,orderId: string) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError("Invalid user ID", 400);
  }

  if (!mongoose.isValidObjectId(orderId)) {
    throw new AppError("Invalid order ID", 400);
  }
  const order = await Order.findOne({_id: orderId, user: userId, })
    .populate("restaurant", "name city cuisine imageUrl")
    .lean();

  if (!order) {
    throw new AppError("Order not found", 404);
  }

  const lifecycle = ["PLACED","ACCEPTED","PREPARING","OUT_FOR_DELIVERY","DELIVERED",] as const;
  const currentStep = lifecycle.indexOf( order.status as (typeof lifecycle)[number]);

  const steps = lifecycle.map((status, index) => ({
    status,
    completed: currentStep >= index,
    current: currentStep === index,
  }));

  return {
    orderId: order._id,
    status: order.status,
    restaurant: order.restaurant,
    items: order.items,
    pricing: order.pricing,
    deliveryAddress: order.deliveryAddress,
    estimatedDeliveryMinutes: order.estimatedDeliveryMinutes,
    steps,
    isCancelled: order.status === "CANCELLED",
    isDelivered: order.status === "DELIVERED",
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
};




export const cancelOrder = async ( userId: string, orderId: string, reason: string,) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError("Invalid user ID.", 400);
  }

  if (!mongoose.isValidObjectId(orderId)) {
    throw new AppError("Invalid order ID.", 400);
  }

  const order = await Order.findOne({
    _id: orderId,
    user: userId,
  });

  if (!order) {
    throw new AppError("Order not found.", 404);
  }
  const cancellableStatuses: OrderStatus[] = ["PLACED", "ACCEPTED", ];
  if (!cancellableStatuses.includes(order.status)) {
    throw new AppError(
      `Order cannot be cancelled because its current status is ${order.status}.`,
      409,
    );
  }
  // Atomically claim the cancellation and retrieve the
  // exact previous status from the database.
  const previousOrder = await Order.findOneAndUpdate(
    {
      _id: orderId,
      user: userId,
      status: { $in: cancellableStatuses },
    },
    {
      $set: {
        status: "CANCELLED",
        cancellationReason: reason,
        statusUpdatedAt: new Date(),
      },
    },
    { new: false },
  );

  if (!previousOrder) {
    throw new AppError(
      "Order status changed. Please refresh and try again.",
      409,
    );
  }

  const cancelledOrder = await Order.findById(orderId);
  if (!cancelledOrder) {
    throw new AppError("Cancelled order could not be retrieved.", 500);
  }
  return {
    order: cancelledOrder,
    previousStatus: previousOrder.status,
  };
};
