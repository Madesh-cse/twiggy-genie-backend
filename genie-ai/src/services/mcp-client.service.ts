import { Client, StreamableHTTPClientTransport,} from "@modelcontextprotocol/client";
import { env } from "../config/env.js";

export const createMcpClient = async (token: string) => {
  const client = new Client({
    name: "twiggy-genie-ai",
    version: "1.0.0",
  });

  const transport = new StreamableHTTPClientTransport(
    new URL(env.MCP_SERVER_URL),
    {
      requestInit: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    },
  );

  await client.connect(transport);

  return client;
};

// Cache tool definitions because the MCP server registers
// the same tools for every authenticated user.
type McpTool = Awaited<ReturnType< Awaited<ReturnType<typeof createMcpClient>>["listTools"]>>["tools"][number];
const TOOL_CACHE_TTL = 5 * 60 * 1000;
let cachedTools: McpTool[] | null = null;
let cacheExpiresAt = 0;
let discoveryPromise: Promise<McpTool[]> | null = null;

export const listMcpTools = async (token: string,): Promise<McpTool[]> => {
  const now = Date.now();
  if (cachedTools && now < cacheExpiresAt) {
    return cachedTools;
  }
  // Avoid simultaneous duplicate discovery requests.
  if (discoveryPromise) {
    return discoveryPromise;
  }

  discoveryPromise = (async () => {
    const client = await createMcpClient(token);
    try {
      const result = await client.listTools();
      cachedTools = result.tools;
      cacheExpiresAt = Date.now() + TOOL_CACHE_TTL;
      return cachedTools;
    } finally {
      await client.close();
    }
  })();

  try {
    return await discoveryPromise;
  } finally {
    discoveryPromise = null;
  }
};

export const clearMcpToolCache = (): void => {
  cachedTools = null;
  cacheExpiresAt = 0;
};
