import { Router } from "express";
import authMiddleware from "../../middleware/auth.middleware";
import { previewOrderController,placeOrderController,getOrderHistoryController,getOrderByIdController,trackOrderController,cancelOrderController,orderEventsController } from "./order.controller";

const router = Router();

router.use(authMiddleware);

router.get("/", getOrderHistoryController);
router.post("/preview", previewOrderController);
router.post("/", placeOrderController);
router.get("/:orderId/track", trackOrderController);
router.get("/:orderId/events", orderEventsController);
router.get("/:orderId", getOrderByIdController);
router.patch("/:orderId/cancel", cancelOrderController);

export default router;
