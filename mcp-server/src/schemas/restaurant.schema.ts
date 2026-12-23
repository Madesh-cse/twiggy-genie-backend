import { z } from "zod";

export const searchRestaurantsSchema = z.object({
  city: z.string().trim().min(2).describe("City where the user wants to find restaurants.",),
  cuisine: z.string().trim().optional().describe("Cuisine filter, such as South Indian or Chinese.",),
  vegOnly: z.boolean().optional().describe("Set true for restaurants with vegetarian dishes only.",),
  minRating: z.number().min(0).max(5).optional().describe("Minimum restaurant rating.",),
  maxPrice: z.number().positive().optional().describe( "Maximum qualifying dish price in INR.",),
  page: z.number().int().positive().default(1),
  limit: z.number().int().min(1).max(50).default(10),
  sortBy: z.enum(["rating", "priceBand", "name"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

export type SearchRestaurantsInput = z.infer<typeof searchRestaurantsSchema>;
export interface RestaurantSearchResponse {
  success: boolean;
  message: string;
  data: Record<string, unknown>[];
  pagination?: Record<string, unknown>;
}
