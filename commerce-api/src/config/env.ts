import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1, "MongoDB URI is required"),
  JWT_SECRET: z
    .string()
    .min(32, "JWT secret must be at least 32 characters"),
  OPENWEATHER_API_KEY: z
    .string()
    .min(1, "OpenWeather API key is required"),
});

const parsedEnv = envSchema.safeParse(process.env);
if (!parsedEnv.success) {
  console.error("Invalid environment configuration:");
  console.error(parsedEnv.error.issues);
  process.exit(1);
}

export const env = parsedEnv.data;
