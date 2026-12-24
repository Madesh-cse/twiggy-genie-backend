import mongoose from "mongoose";
import { env } from "./env.js";

export const connectDatabase = async (): Promise<void> => {
  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log("Genie AI MongoDB connected successfully.");
  } catch (error) {
    console.error("Genie AI MongoDB connection failed:", error);
    throw error;
  }
};
