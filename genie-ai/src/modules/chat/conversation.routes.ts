import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware.js";
import { listConversationsController,getConversationDetailsController,deleteConversationController } from "./conversation.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", listConversationsController);
router.get("/:conversationId", getConversationDetailsController);
router.delete("/:conversationId", deleteConversationController);

export default router;
