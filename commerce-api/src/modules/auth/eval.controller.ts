import { Request, Response, NextFunction } from "express";
import { evalTokenSchema } from "./auth.schema";
import { createEvaluationToken } from "./eval.service";

export const createEvalTokenController = async (req: Request,res: Response,next: NextFunction): Promise<void> => {
  try {
    const input = evalTokenSchema.parse(req.body);
    const token = await createEvaluationToken(input);
    res.status(200).json({ token });
  } catch (error) {
    next(error);
  }
};
