import { Schema, model, Types } from "mongoose";

export type VegType = "veg" | "nonveg" | "egg";

export type AllergenType =
  | "dairy"
  | "gluten"
  | "soy"
  | "peanut"
  | "tree_nut"
  | "egg"
  | "shellfish";

interface IDish {
  externalId: string;
  restaurantId: Types.ObjectId;
  name: string;
  imageUrl?: string;
  vegType: VegType;
  jainFriendly: boolean;
  spiceLevel: number;
  allergens: AllergenType[];
  price: number;
  prepMinutes: number;
  rating: number;
}

const dishSchema = new Schema<IDish>(
  {
    externalId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    restaurantId: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    imageUrl: {
      type: String,
      trim: true,
      default: "",
    },
    vegType: {
      type: String,
      enum: ["veg", "nonveg", "egg"],
      required: true,
    },
    jainFriendly: {
      type: Boolean,
      required: true,
    },
    spiceLevel: {
      type: Number,
      min: 0,
      max: 5,
      required: true,
    },
    allergens: {
      type: [String],
      enum: [
        "dairy",
        "gluten",
        "soy",
        "peanut",
        "tree_nut",
        "egg",
        "shellfish",
      ],
      default: [],
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    prepMinutes: {
      type: Number,
      required: true,
      min: 1,
    },
    rating: {
      type: Number,
      required: true,
      min: 0,
      max: 5,
    },
  },
  {
    timestamps: true,
  }
);

dishSchema.index({ restaurantId: 1, price: 1 });
dishSchema.index({ restaurantId: 1, vegType: 1 });
dishSchema.index({ restaurantId: 1, jainFriendly: 1 });

const Dish = model<IDish>("Dish", dishSchema);

export default Dish;
