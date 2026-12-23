import type { McpServer } from "@modelcontextprotocol/server";
import {getMenuSchema,type MenuSearchResponse,} from "../schemas/menu.schema.js";
import { CommerceApiClient, CommerceApiError,} from "../services/commerce-api.service.js";

export const registerMenuTools = (server: McpServer,client: CommerceApiClient,): void => {
  server.registerTool("get_menu",
    {
      title: "Get Restaurant Menu",
      description:
        "Retrieve dishes for a specific restaurant. " +
        "Supports dietary type, Jain-friendly, price, spice and allergen filters. " +
        "Use the restaurant external ID returned by search_restaurants. " +
        "Use excludeAllergens to exclude dishes containing specified allergens.",
      inputSchema: getMenuSchema,
    },
    async (input) => {
      try {
        const params = new URLSearchParams({
          page: String(input.page),
          limit: String(input.limit),
        });

        if (input.vegType) {
          params.set("vegType", input.vegType);
        }

        if (input.jainFriendly !== undefined) {
          params.set("jainFriendly", String(input.jainFriendly));
        }

        if (input.maxPrice !== undefined) {
          params.set("maxPrice", String(input.maxPrice));
        }

        if (input.maxSpiceLevel !== undefined) {
          params.set("maxSpiceLevel", String(input.maxSpiceLevel));
        }

        if (input.excludeAllergens?.length) {
          params.set(
            "excludeAllergens",
            input.excludeAllergens.join(","),
          );
        }

        if (input.sortBy) {
          params.set("sortBy", input.sortBy);
        }

        if (input.sortOrder) {
          params.set("sortOrder", input.sortOrder);
        }

        const result = await client.get<MenuSearchResponse>(
          `/api/v1/restaurants/${encodeURIComponent(input.restaurantId)}/menu?${params.toString()}`,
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
                  : "Unable to retrieve restaurant menu.",
            },
          ],
        };
      }
    },
  );
};
