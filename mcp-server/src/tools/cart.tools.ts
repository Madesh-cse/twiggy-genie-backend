import type { McpServer } from "@modelcontextprotocol/server";
import { addToCartSchema } from "../schemas/cart.schema.js";
import {
  CommerceApiClient,
  CommerceApiError,
} from "../services/commerce-api.service.js";

interface CartResponse {
  success: boolean;
  message: string;
  data: Record<string, unknown>;
}

export const registerCartTools = (server: McpServer,client: CommerceApiClient,): void => {
  server.registerTool(
    "add_to_cart",
    {
      title: "Add Item to Cart",
      description:
        "Add a dish to the authenticated user's shopping cart. " +
        "Use the MongoDB dish ID returned by get_menu. " +
        "Specify the quantity. The Commerce API validates dietary " +
        "restrictions, allergens, dish price, restaurant availability " +
        "and cart ownership.",
      inputSchema: addToCartSchema,
    },
    async (input) => {
      try {
        const result = await client.post<CartResponse>(
          "/api/v1/cart/items",
          {
            dishId: input.dishId,
            quantity: input.quantity,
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
                  : "Unable to add the dish to your cart.",
            },
          ],
        };
      }
    },
  );

  server.registerTool(
    "view_cart",
    {
      title: "View Shopping Cart",
      description:
        "Retrieve the authenticated user's current shopping cart, " +
        "including restaurant, dishes, quantities and subtotal. " +
        "Use this tool when the user asks to view or check their cart.",
      inputSchema: {},
    },
    async () => {
      try {
        const result = await client.get<CartResponse>(
          "/api/v1/cart",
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
                  : "Unable to retrieve the shopping cart.",
            },
          ],
        };
      }
    },
  );
};
