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

export const listMcpTools = async (token: string) => {
  const client = await createMcpClient(token);
  try {
    const result = await client.listTools();
    return result.tools;
  } finally {
    await client.close();
  }
};
