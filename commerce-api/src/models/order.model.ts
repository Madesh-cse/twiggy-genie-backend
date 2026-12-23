
import { Schema, model, Types } from "mongoose";

export type OrderStatus =| "PLACED"| "ACCEPTED"| "PREPARING"| "OUT_FOR_DELIVERY"| "DELIVERED"| "CANCELLED";

interface IOrderItem {
  dish: Types.ObjectId;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string;
}

interface IOrderPricing {
  subtotal: number;
  deliveryFee: number;
  tax: number;
  total: number;
}

interface IDeliveryAddress {
  address: string;
  city: string;
}

interface IOrder {
  user: Types.ObjectId;
  restaurant: Types.ObjectId;
  items: IOrderItem[];
  pricing: IOrderPricing;
  deliveryAddress: IDeliveryAddress;
  status: OrderStatus;
  statusUpdatedAt: Date;
  estimatedDeliveryMinutes: number;
  cancellationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>(
  {
    dish: {
      type: Schema.Types.ObjectId,
      ref: "Dish",
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
    },
    imageUrl: {
      type: String,
      trim: true,
    },
  },
  { _id: false }
);

const pricingSchema = new Schema<IOrderPricing>(
  {
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    deliveryFee: {
      type: Number,
      required: true,
      min: 0,
    },
    tax: {
      type: Number,
      required: true,
      min: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const deliveryAddressSchema = new Schema<IDeliveryAddress>(
  {
    address: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const orderSchema = new Schema<IOrder>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    restaurant: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items: IOrderItem[]) => items.length > 0,
        message: "An order must contain at least one item.",
      },
    },
    pricing: {
      type: pricingSchema,
      required: true,
    },
    deliveryAddress: {
      type: deliveryAddressSchema,
      required: true,
    },
    status: {
      type: String,
      enum: [
        "PLACED",
        "ACCEPTED",
        "PREPARING",
        "OUT_FOR_DELIVERY",
        "DELIVERED",
        "CANCELLED",
      ],
      default: "PLACED",
      required: true,
    },
    statusUpdatedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    estimatedDeliveryMinutes: {
      type: Number,
      required: true,
      min: 1,
    },
    cancellationReason: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ restaurant: 1, status: 1 });
orderSchema.index({ status: 1, statusUpdatedAt: 1 });

const Order = model<IOrder>("Order", orderSchema);

export default Order;
