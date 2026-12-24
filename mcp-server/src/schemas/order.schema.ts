import { z } from "zod";

export const previewOrderSchema = {
  deliveryAddress: z
    .string()
    .trim()
    .min(5)
    .max(300)
    .optional(),
};


export const placeOrderSchema = {
  confirmationId: z.string().trim().min(1),
  confirmHighValue: z.boolean().default(false),
  deliveryAddress: z.string().trim().min(5).max(300).optional(),
};


export const trackOrderSchema = {
  orderId: z
    .string()
    .trim()
    .min(1, "Order ID is required"),
};


export const cancelOrderSchema = {
  orderId: z
    .string()
    .trim()
    .min(1, "Order ID is required"),

  reason: z
    .string()
    .trim()
    .min(3, "Cancellation reason is required")
    .max(250),
};

