import { Router } from "express";
import authMiddleware from "../../middleware/auth.middleware";
import { getRecommendations } from "./recommendation.controller";

const router = Router();

router.get("/", authMiddleware, getRecommendations);

export default router;
