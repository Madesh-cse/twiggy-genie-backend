import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { getMcpToolsController } from "./chat.controller.js";

const router = Router();

router.get("/tools", authenticate, getMcpToolsController);

export default router;
