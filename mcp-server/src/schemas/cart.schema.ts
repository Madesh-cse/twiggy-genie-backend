import { z } from "zod";

export const addToCartSchema = z.object({
  dishId: z.string().trim().min(1).describe(
    "MongoDB dish ID returned by get_menu.",
  ),

  quantity: z.number().int().min(1).max(20).default(1).describe(
    "Number of units to add to the cart.",
  ),
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;
