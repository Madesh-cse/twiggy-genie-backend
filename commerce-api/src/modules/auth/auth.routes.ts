import { Router } from "express";
import {registerController,loginController,getMeController,updateProfileController} from "./auth.controller";
import authMiddleware from "../../middleware/auth.middleware";

const router = Router();

router.post("/register", registerController);
router.post("/login", loginController);
router.get("/me", authMiddleware, getMeController);
router.patch("/profile",authMiddleware,updateProfileController);

export default router;
