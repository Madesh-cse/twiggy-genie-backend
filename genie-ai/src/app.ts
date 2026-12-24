import express from "express";
import cors from "cors";
import helmet from "helmet";
import chatRoutes from "./modules/chat/chat.routes.js";
import mcpRoutes from "./modules/chat/mcp.routes.js";
import conversationRoutes from "./modules/chat/conversation.routes.js";

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.use("/api/v1/chat", chatRoutes);
app.use("/api/v1/mcp", mcpRoutes);
app.use("/api/v1/conversations", conversationRoutes);

app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Twiggy Genie AI service is running",
  });
});

export default app;
