import { z } from "zod";

export const orderPreviewSchema = z.object({
  deliveryAddress: z
    .string()
    .trim()
    .min(5, "Delivery address must contain at least 5 characters.")
    .max(300, "Delivery address is too long.")
    .optional(),
});

export const placeOrderSchema = z.object({
  confirmationId: z
    .string()
    .regex(/^[a-f0-9]{64}$/i, "Invalid confirmation ID."),
  confirmHighValue: z.boolean().default(false),
  deliveryAddress: z
    .string()
    .trim()
    .min(5, "Delivery address must contain at least 5 characters.")
    .max(300, "Delivery address is too long.")
    .optional(),
});

export const cancelOrderSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Cancellation reason must contain at least 3 characters.")
    .max(250, "Cancellation reason cannot exceed 250 characters."),
});

export const orderHistorySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});


export type OrderPreviewInput = z.infer<typeof orderPreviewSchema>;
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;
export type CancelOrderInput = z.infer<typeof cancelOrderSchema>;
export type OrderHistoryInput = z.infer<typeof orderHistorySchema>;
