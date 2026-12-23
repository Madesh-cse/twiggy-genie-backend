import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { chatController } from "./chat.controller.js";

const router = Router();

router.post("/", authenticate, chatController);

export default router;
