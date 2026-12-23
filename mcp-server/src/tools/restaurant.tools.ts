import type { McpServer } from "@modelcontextprotocol/server";
import {searchRestaurantsSchema,type RestaurantSearchResponse,} from "../schemas/restaurant.schema.js";
import {CommerceApiClient,CommerceApiError,} from "../services/commerce-api.service.js";
export const registerRestaurantTools = (server: McpServer,client: CommerceApiClient,): void => {
  server.registerTool("search_restaurants",
   {
      title: "Search Restaurants",
      description:
        "Find restaurants by city, cuisine, vegetarian availability, " +
        "minimum rating and maximum qualifying dish price. " +
        "Use the returned restaurant ID to explore its menu.",
      inputSchema: searchRestaurantsSchema,
    },
    // passing a schema as a input to a tool function
    async (input) => {
      try {
        const params = new URLSearchParams({
          city: input.city,
          page: String(input.page),
          limit: String(input.limit),
        });

        if (input.cuisine) {
          params.set("cuisine", input.cuisine);
        }

        if (input.vegOnly !== undefined) {
          params.set("vegOnly", String(input.vegOnly));
        }

        if (input.minRating !== undefined) {
          params.set("minRating", String(input.minRating));
        }

        if (input.maxPrice !== undefined) {
          params.set("maxPrice", String(input.maxPrice));
        }

        if (input.sortBy) {
          params.set("sortBy", input.sortBy);
        }

        if (input.sortOrder) {
          params.set("sortOrder", input.sortOrder);
        }
        const result = await client.get<RestaurantSearchResponse>(`/api/v1/restaurants?${params.toString()}`,);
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
                  : "Unable to search restaurants right now.",
            },
          ],
        };
      }
    },
  );
};
