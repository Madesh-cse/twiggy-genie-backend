import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import { env } from "../config/env";
import AppError from "../utils/app-error";

interface AuthTokenPayload extends JwtPayload {
  sub: string;
}

const authMiddleware = (req: Request,_res: Response,next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    // Check whether Authorization header exists
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new AppError("Authentication token required", 401);
    }
    // Extract token
    const token = authHeader.split(" ")[1];
    if (!token) {
      throw new AppError("Invalid authentication token", 401);
    }
    // Verify JWT signature and expiration
    const decoded = jwt.verify(token, env.JWT_SECRET);
    // Validate JWT payload
    if (typeof decoded === "string" ||typeof decoded.sub !== "string") {
      throw new AppError("Invalid authentication token", 401);
    }
    const payload = decoded as AuthTokenPayload;
    // Attach authenticated user to request
    req.user = {
      id: payload.sub,
    };
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }
    if (error instanceof jwt.JsonWebTokenError ||error instanceof jwt.TokenExpiredError) {
      next(new AppError("Invalid or expired token", 401));
      return;
    }
    next(error);
  }
};

export default authMiddleware;
