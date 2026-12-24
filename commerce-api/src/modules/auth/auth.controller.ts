import { Request, Response } from "express";
import {registerSchema,loginSchema,updateProfileSchema} from "./auth.schema";
import {registerUser,loginUser,updateUserProfile} from "./auth.service";
import { sendSuccess } from "../../utils/api-response";
import { getCurrentUser } from "./auth.service";
import AppError from "../../utils/app-error";


export const registerController = async (req: Request,res: Response): Promise<void> => {
  const input = registerSchema.parse(req.body);
  const user = await registerUser(input);
  sendSuccess(res,"User registered successfully",user,201);
};


export const loginController = async (req: Request,res: Response): Promise<void> => {
  const input = loginSchema.parse(req.body);
  const result = await loginUser(input);
  sendSuccess(res,"Login successful",result);
};


export const getMeController = async (req: Request,res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError("Authentication required", 401);
  }
  const user = await getCurrentUser(req.user.id);
  sendSuccess(res,"User profile fetched successfully",user);
};


export const updateProfileController = async ( req: Request, res: Response): Promise<void> => {
  if (!req.user) {
    throw new AppError("Authentication required", 401);
  }
  const input = updateProfileSchema.parse(req.body);
  const user = await updateUserProfile(req.user.id, input);
  sendSuccess(res,"Profile updated successfully",user);
};
