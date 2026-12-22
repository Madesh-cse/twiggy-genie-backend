import { z } from "zod";

export const menuSearchSchema = z.object({
  vegType: z
    .enum(["veg", "nonveg", "egg"])
    .optional(),

  jainFriendly: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),

  maxPrice: z.coerce
    .number()
    .positive()
    .optional(),

  maxSpiceLevel: z.coerce
    .number()
    .int()
    .min(0)
    .max(5)
    .optional(),

  excludeAllergens: z
    .string()
    .optional()
    .transform((value) =>
      value
        ? value.split(",").map((item) => item.trim().toLowerCase()).filter(Boolean)
        : []
    ),

  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(1),

  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(50)
    .default(10),

  sortBy: z
    .enum(["price", "rating", "name"])
    .default("rating"),

  sortOrder: z
    .enum(["asc", "desc"])
    .default("desc"),
});

export type MenuSearchInput = z.infer<typeof menuSearchSchema>;
