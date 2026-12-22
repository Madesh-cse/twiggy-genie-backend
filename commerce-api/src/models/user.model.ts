import { Schema, model } from "mongoose";

export type DietType =| "veg"| "jain"| "eggetarian"| "nonveg";

interface IUser {
  name: string;
  email: string;
  passwordHash: string;

  profile: {
    diet: DietType;
    allergens: string[];
    city: string;
    address?: string;
    budget: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    profile: {
      diet: {
        type: String,
        enum: ["veg", "jain", "eggetarian", "nonveg"],
        default: "nonveg",
        required: true,
      },

      allergens: {
        type: [String],
        default: [],
      },

      city: {
        type: String,
        required: true,
        trim: true,
      },

      address: {
        type: String,
        trim: true,
      },

      budget: {
        type: Number,
        default: 500,
        min: 1,
      },
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ email: 1 }, { unique: true });
const User = model<IUser>("User", userSchema);
export default User;
