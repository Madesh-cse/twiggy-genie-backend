import { Schema, model, Types } from "mongoose";

interface ICartItem {
  dish: Types.ObjectId;
  name: string;
  price: number;
  quantity: number;
}

interface ICart {
  user: Types.ObjectId;
  restaurant: Types.ObjectId;
  items: ICartItem[];
  subtotal: number;
}

const cartItemSchema = new Schema<ICartItem>(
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
      default: 1,
    },
  },
  {
    _id: false,
  }
);

const cartSchema = new Schema<ICart>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    restaurant: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },

    items: {
      type: [cartItemSchema],
      default: [],
    },

    subtotal: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

cartSchema.index({ user: 1 }, { unique: true });
const Cart = model<ICart>("Cart", cartSchema);
export default Cart;
