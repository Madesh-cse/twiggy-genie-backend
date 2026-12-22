import { z } from "zod";

// Add a dish to the cart.
export const addToCartSchema = z.object({
  dishId: z.string().trim().min(1, "Dish ID is required"),
  quantity: z.coerce
    .number()
    .int()
    .min(1)
    .max(20)
    .default(1),
});

// Update an existing cart item's quantity.
export const updateCartItemSchema = z.object({
  quantity: z.coerce
    .number()
    .int()
    .min(1)
    .max(20),
});

export type AddToCartInput = z.infer<typeof addToCartSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
