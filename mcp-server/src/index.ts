import "dotenv/config";
import express from "express";
import { createMcpExpressApp } from "@modelcontextprotocol/express";
import { NodeStreamableHTTPServerTransport } from "@modelcontextprotocol/node";
import { McpServer } from "@modelcontextprotocol/server";
import { authenticate } from "./middleware/auth.middleware.js";
import { CommerceApiClient } from "./services/commerce-api.service.js";
import { registerRestaurantTools } from "./tools/restaurant.tools.js";
import { registerMenuTools } from "./tools/menu.tools.js";
import { registerCartTools } from "./tools/cart.tools.js";
import { registerOrderTools } from "./tools/order.tools.js";

const app = createMcpExpressApp({
  host: "0.0.0.0",
  allowedHosts: [
    "twiggy-mcp-server-xqxu.onrender.com",
    "localhost",
    "127.0.0.1",
  ],
});

const PORT = Number(process.env.PORT) || 5001;
app.use(express.json());
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Twiggy Genie MCP Server running on port ${PORT}`);
  console.log(`Health: http://localhost:${PORT}/health`);
  console.log(`MCP endpoint: http://localhost:${PORT}/mcp`);
});

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Twiggy Genie MCP Server is running",
  });
});

app.all("/mcp", authenticate, async (req, res) => {
  const user = res.locals.user;

  if (!user) {
    res.status(401).json({
      success: false,
      message: "Authenticated user not found",
    });
    return;
  }

  const server = new McpServer({
    name: "twiggy-genie",
    version: "1.0.0",
  });

  const commerceClient = new CommerceApiClient(user.token);
  registerRestaurantTools(server, commerceClient);
  registerMenuTools(server, commerceClient);
  registerCartTools(server, commerceClient);
  registerOrderTools(server,commerceClient)

  const transport = new NodeStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP request failed:", error);

    if (!res.headersSent) {
      res.status(500).json({
        error: "Internal MCP server error",
      });
    }
  }
});

app.listen(PORT, () => {
  console.log(`Twiggy Genie MCP Server running on port ${PORT}`);
  console.log(`Health: http://localhost:${PORT}/health`);
  console.log(`MCP endpoint: http://localhost:${PORT}/mcp`);
});
