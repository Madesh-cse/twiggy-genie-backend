import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { chatController,streamChatController } from "./chat.controller.js";

const router = Router();

router.post("/", authenticate, chatController);
router.post("/stream", authenticate, streamChatController);

export default router;
