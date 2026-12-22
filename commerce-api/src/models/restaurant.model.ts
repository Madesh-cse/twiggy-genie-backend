import { Schema, model } from "mongoose";

interface IRestaurant {
  externalId: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  imageUrl?: string;
  lat: number;
  lng: number;
  rating: number;
  openHours: string;
  isOpen: boolean;
  priceBand: number;
  location: {
    type: "Point";
    coordinates: [number, number];
  };
}

const restaurantSchema = new Schema<IRestaurant>(
  {
    externalId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      index: true,
    },
    cuisine: {
      type: String,
      required: true,
      index: true,
    },
    description: {
      type: String,
      default: "",
    },
    imageUrl: {
      type: String,
      trim: true,
      default: "",
    },
    lat: {
      type: Number,
      required: true,
    },
    lng: {
      type: Number,
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 0,
      max: 5,
    },
    openHours: {
      type: String,
      required: true,
    },
    isOpen: {
      type: Boolean,
      required: true,
      index: true,
    },
    priceBand: {
      type: Number,
      required: true,
      min: 1,
      max: 3,
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
        default: "Point",
      },
      coordinates: {
        type: [Number],
        required: true,
      },
    },
  },
  {
    timestamps: true,
  }
);

restaurantSchema.index({ location: "2dsphere" });
const Restaurant = model<IRestaurant>("Restaurant",restaurantSchema);

export default Restaurant;
