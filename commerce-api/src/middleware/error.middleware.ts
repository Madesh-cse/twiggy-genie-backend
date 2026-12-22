import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod"; 
import AppError from "../utils/app-error";

const errorMiddleware = (error: Error,_req: Request,res: Response,_next: NextFunction): void => {
  // Handle Zod validation errors
  if (error instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation failed",
      statusCode: 400,
      errors: error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
    });
    return;
  }
  // create  a custom application errors
  if (error instanceof AppError) {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
      statusCode: error.statusCode,
    });
    return;
  }
  console.error("Unexpected error:", error);
  res.status(500).json({
    success: false,
    message: "Internal server error",
    statusCode: 500,
  });
};

export default errorMiddleware;
