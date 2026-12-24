import { z } from "zod";
const dietOptions = ["veg","jain","eggetarian","nonveg",] as const;

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(8).max(128),
  profile: z.object({
    diet: z.enum(dietOptions),
    allergens: z.array(z.string().trim()).default([]),
    city: z.string().trim().min(2),
    address: z.string().trim().optional(),
    budget: z.number().positive().default(500),
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

export const evalTokenSchema = z.object({
  profile: z.object({
    diet: z.enum(dietOptions),
    allergens: z.array(z.string()).default([]),
    city: z.string().trim().min(2),
    budget: z.number().positive().default(500),
  }),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  profile: z.object({
    diet: z.enum(dietOptions),
    allergens: z.array(z.string().trim()).default([]),
    city: z.string().trim().min(2).max(100),
    address: z.string().trim().max(300).optional(),
    budget: z.number().positive().max(100000),
  }),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type EvalTokenInput = z.infer<typeof evalTokenSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
