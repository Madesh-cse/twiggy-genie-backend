import { Request, Response, NextFunction } from "express";
import AppError from "../utils/app-error";

const notFoundMiddleware = (req: Request,_res: Response, next: NextFunction): void => {
  next(new AppError(`Route ${req.originalUrl} not found`, 404));
};

export default notFoundMiddleware;
