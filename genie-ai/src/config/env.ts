import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().default(5002),
  OPENAI_API_KEY: z.string().min(1),
  OPENAI_MODEL: z.string().default("gpt-5.6-luna"),
  MCP_SERVER_URL: z.string().url(),
  COMMERCE_API_URL: z.string().url(),
  JWT_SECRET: z.string().min(1),
  MONGODB_URI: z.string().min(1),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(
    `Invalid environment configuration: ${parsed.error.message}`,
  );
}

export const env = parsed.data;
