import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../../models/user.model";
import { env } from "../../config/env";
import type { EvalTokenInput } from "./auth.schema";

export const createEvaluationToken = async (input: EvalTokenInput): Promise<string> => {
  // Generate a unique identity for every evaluation request.
  const email = `eval-${randomUUID()}@twiggy.local`;
  const randomPassword = randomUUID();
  const passwordHash = await bcrypt.hash(randomPassword, 12);
  // Create a fresh user with the supplied profile.
  const user = await User.create({
    name: "Evaluation User",
    email,
    passwordHash,
    profile: {
      diet: input.profile.diet,
      allergens: input.profile.allergens,
      city: input.profile.city,
      budget: input.profile.budget,
    },
  });
  const token = jwt.sign(
    {
      sub: user._id.toString(),
    },
    env.JWT_SECRET,
    {
      expiresIn: "1d",
    }
  );

  return token;
};
