import { env } from "./config/env.js";
import "./dns.js"
import { connectDatabase } from "./config/database.js";
import app from "./app.js";

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();
    app.listen(env.PORT, () => {
      console.log(`Genie AI service running on port ${env.PORT}`);
    });
  } catch (error) {
    console.error("Genie AI startup failed:", error);
    process.exit(1);
  }
};

startServer();
