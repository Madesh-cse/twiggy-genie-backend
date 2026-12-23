import { z } from "zod";

export const getMenuSchema = z.object({
  restaurantId: z.string().trim().min(1).describe("Restaurant external ID returned by search_restaurants, such as R018.",),
  vegType: z.enum(["veg", "nonveg", "egg"]).optional().describe( "Filter dishes by vegetarian, non-vegetarian or egg type.",),
  jainFriendly: z.boolean().optional().describe("Set true to return Jain-friendly dishes.",),
  maxPrice: z.number().positive().optional().describe("Maximum dish price in INR.",),
  maxSpiceLevel: z.number().int().min(0).max(5).optional().describe("Maximum spice level, from 0 to 5.",),
  excludeAllergens: z.array(z.string().trim().min(1)).optional().describe("Allergens that must be excluded, such as peanut, dairy or gluten.", ),
  page: z.number().int().positive().default(1),
  limit: z.number().int().min(1).max(50).default(20),
  sortBy: z.enum(["price", "rating", "name"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

export type GetMenuInput = z.infer<typeof getMenuSchema>;

export interface MenuSearchResponse {
  success: boolean;
  message: string;
  data: {
    restaurant: Record<string, unknown>;
    dishes: Record<string, unknown>[];
    pagination: Record<string, unknown>;
  };
}
