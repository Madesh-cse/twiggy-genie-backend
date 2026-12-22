import "./dns.js"
import app from "./app";
import { connectDatabase } from "./config/database";
import { env } from "./config/env";

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();
    app.listen(env.PORT, () => {
      console.log(`Commerce API running on port ${env.PORT}`);
    });
  } 
  catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
