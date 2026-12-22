import { Router } from "express";
import { searchRestaurantsController } from "./restaurant.controller";

const router = Router();

router.get("/", searchRestaurantsController);

export default router;
