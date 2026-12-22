import { Router } from "express";
import { getRestaurantMenuController } from "./menu.controller";

const router = Router();

router.get("/:restaurantId/menu",getRestaurantMenuController);

export default router;
