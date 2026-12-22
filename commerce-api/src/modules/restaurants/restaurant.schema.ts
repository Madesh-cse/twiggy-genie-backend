import { z } from "zod";

export const restaurantSearchSchema = z.object({
  city: z.string().trim().min(2),
  cuisine: z.string().trim().optional(),
  vegOnly: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
  minRating: z.coerce
    .number()
    .min(0)
    .max(5)
    .optional(),
  maxPrice: z.coerce
    .number()
    .positive()
    .optional(),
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
    .enum(["rating", "priceBand", "name"])
    .default("rating"),
  sortOrder: z
    .enum(["asc", "desc"])
    .default("desc"),
});

export type RestaurantSearchInput = z.infer<typeof restaurantSearchSchema>;
