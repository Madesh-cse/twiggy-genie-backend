import "./dns.js"
import app from "./app";
import { connectDatabase } from "./config/database";
import { env } from "./config/env";
import { startOrderStatusSimulator } from "./modules/order/order-simulator.service.js";

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();
    startOrderStatusSimulator();
   app.listen(env.PORT, "0.0.0.0", () => {
      console.log(`Commerce API running on port ${env.PORT}`);
   });
  } 
  catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
