import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { getContextualRecommendations } from "./recommendation.service";
import { sendSuccess } from "../../utils/api-response";
import AppError from "../../utils/app-error";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

export async function getRecommendations( req: Request, res: Response, next: NextFunction) {
  try {
    const { limit } = querySchema.parse(req.query);
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError("Authentication required.", 401);
    }
    const result = await getContextualRecommendations(userId,limit);
    return sendSuccess(
      res,
      "Contextual recommendations retrieved successfully.",
      result
    );
  } catch (error) {
    next(error);
  }
}
