import { Router } from "express";
import { createEvalTokenController,} from "./eval.controller";

const router = Router();

router.post("/token", createEvalTokenController);

export default router;
