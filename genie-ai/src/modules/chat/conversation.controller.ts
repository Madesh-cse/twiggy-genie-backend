import type { Request, Response, NextFunction } from "express";
import { listConversations,getConversationDetails,deleteConversation } from "../../services/conversation.service.js";

export const listConversationsController = async ( _req: Request, res: Response, next: NextFunction,): Promise<void> => {
  try {
    const userId = res.locals.user?.id as string | undefined;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }
    const conversations = await listConversations(userId);
    res.status(200).json({
      success: true,
      data: conversations,
    });
  } catch (error) {
    next(error);
  }
};

// Get the coversation detail with the hekp of convrsationID
export const getConversationDetailsController = async (req: Request,res: Response,next: NextFunction,): Promise<void> => {
  try {
    const userId = res.locals.user?.id as string | undefined;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }
    const conversationId = req.params.conversationId;
    if (typeof conversationId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
      return;
    }
    const conversation = await getConversationDetails(userId,conversationId, );
    res.status(200).json({
      success: true,
      data: conversation,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteConversationController = async (req: Request,res: Response,next: NextFunction,): Promise<void> => {
  try {
    const userId = res.locals.user?.id as string | undefined;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }
    const conversationId = req.params.conversationId;
    if (typeof conversationId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
      return;
    }
    await deleteConversation(userId, conversationId);
    res.status(200).json({
      success: true,
      message: "Conversation deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

