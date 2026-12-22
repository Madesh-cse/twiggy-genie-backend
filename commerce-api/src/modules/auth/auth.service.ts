import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../../models/user.model";
import AppError from "../../utils/app-error";
import { env } from "../../config/env";
import type {RegisterInput,LoginInput,} from "./auth.schema";

export const registerUser = async (input: RegisterInput) => {
  const existingUser = await User.findOne({email: input.email,});
  if (existingUser) {
    throw new AppError("Email already registered", 409);
  }
  const passwordHash = await bcrypt.hash(input.password,12);
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    profile: input.profile,
  });

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    profile: user.profile,
  };
};

export const loginUser = async (input: LoginInput) => {
  const user = await User.findOne({email: input.email,}).select("+passwordHash");

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }
  const isPasswordValid = await bcrypt.compare(input.password,user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  const token = jwt.sign(
    {
      sub: user._id.toString(),
    },
    env.JWT_SECRET,
    {
      expiresIn: "1d",
    }
  );

  return {
    token,
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      profile: user.profile,
    },
  };
};


export const getCurrentUser = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    profile: user.profile,
    createdAt: user.createdAt,
  };
};

