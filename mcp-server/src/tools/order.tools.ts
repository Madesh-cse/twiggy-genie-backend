import type { McpServer } from "@modelcontextprotocol/server";
import { previewOrderSchema,placeOrderSchema,trackOrderSchema,cancelOrderSchema} from "../schemas/order.schema.js";
import { CommerceApiClient,CommerceApiError,} from "../services/commerce-api.service.js";

interface OrderResponse {
  success: boolean;
  message: string;
  data: Record<string, unknown>;
}

export const registerOrderTools = (server: McpServer, client: CommerceApiClient,): void => {
  server.registerTool(
    "preview_order",
    {
      title: "Preview Order",
      description:
        "Generate an order preview for the authenticated user's cart. " +
        "Returns restaurant details, ordered dishes, quantities, " +
        "delivery address, pricing, estimated delivery time and a " +
        "secure confirmation ID. Show the complete summary and wait " +
        "for explicit user confirmation before placing the order. " +
        "The confirmation ID expires after 10 minutes.",
      inputSchema: previewOrderSchema,
    },
    async (input) => {
      try {
        const result = await client.post<OrderResponse>(
          "/api/v1/orders/preview",
          input.deliveryAddress
            ? { deliveryAddress: input.deliveryAddress }
            : {},
        );

        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (error) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text:
                error instanceof CommerceApiError
                  ? error.message
                  : "Unable to generate the order preview.",
            },
          ],
        };
      }
    },
  );

  server.registerTool(
    "place_order",
    {
      title: "Place Order",
      description:
        "Place an order using a valid confirmation ID returned by " +
        "preview_order. Call this tool only after the user explicitly " +
        "approves the displayed order summary. Never invent or reuse " +
        "an expired confirmation ID. Set confirmHighValue to true " +
        "only when the user explicitly approves an order above ₹2,000. " +
        "The Commerce API validates the confirmation ID, user ownership, " +
        "expiry and order snapshot before creating the order.",
      inputSchema: placeOrderSchema,
    },
    async (input) => {
      try {
        const result = await client.post<OrderResponse>(
          "/api/v1/orders",
          {
            confirmationId: input.confirmationId,
            confirmHighValue: input.confirmHighValue,
            ...(input.deliveryAddress
              ? { deliveryAddress: input.deliveryAddress }
              : {}),
          },
        );

        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (error) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text:
                error instanceof CommerceApiError
                  ? error.message
                  : "Unable to place your order.",
            },
          ],
        };
      }
    },
  );

  server.registerTool(
    "track_order",
    {
      title: "Track Order",
      description:
        "Track an order belonging to the authenticated user. " +
        "Requires the MongoDB order ID returned by place_order " +
        "or the user's order history. Returns current order status, " +
        "restaurant details, ordered items, pricing, delivery address, " +
        "estimated delivery time and lifecycle progress. " +
        "Never invent an order ID or claim a delivery status " +
        "without checking the Commerce API.",
      inputSchema: trackOrderSchema,
    },
    async (input) => {
      try {
        const result = await client.get<OrderResponse>(
          `/api/v1/orders/${encodeURIComponent(input.orderId)}/track`,
        );

        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      } catch (error) {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text:
                error instanceof CommerceApiError
                  ? error.message
                  : "Unable to track your order.",
            },
          ],
        };
      }
    },
  );


server.registerTool(
  "cancel_order",
  {
    title: "Cancel Order",
    description:
      "Cancel an order belonging to the authenticated user. " +
      "Requires the actual order ID and a cancellation reason. " +
      "Only orders with PLACED or ACCEPTED status can be cancelled. " +
      "Always obtain explicit user approval before cancellation. " +
      "Never claim cancellation succeeded unless the Commerce API confirms it.",
    inputSchema: cancelOrderSchema,
  },
  async (input) => {
    try {
      const result = await client.patch<OrderResponse>(
        `/api/v1/orders/${encodeURIComponent(input.orderId)}/cancel`,
        { reason: input.reason },
      );

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text" as const,
            text:
              error instanceof CommerceApiError
                ? error.message
                : "Unable to cancel your order.",
          },
        ],
      };
    }
  },
);


};
