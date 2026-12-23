import { Router } from "express";
import authMiddleware from "../../middleware/auth.middleware";
import { addToCartController, getCartController, updateCartItemController, removeCartItemController, clearCartController,} from "./cart.controller";

const router = Router();

router.use(authMiddleware);

router.get("/", getCartController);
router.post("/items", addToCartController);
router.patch("/items/:dishId", updateCartItemController);
router.delete("/items/:dishId", removeCartItemController);
router.delete("/", clearCartController);

export default router;
