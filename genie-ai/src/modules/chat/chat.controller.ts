import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { listMcpTools } from "../../services/mcp-client.service.js";
import { processUserMessage } from "../../services/ai-orchestrator.service.js";
import {createConversation, getConversationHistory, saveConversationMessages,} from "../../services/conversation.service.js";

const chatSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  conversationId: z.string().optional(),
});


export const getMcpToolsController = async ( req: Request, res: Response, next: NextFunction,): Promise<void> => {
  try {
    const authorization = req.headers.authorization;
    if (!authorization?.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication token is required.",
      });
      return;
    }
    const token = authorization.slice(7).trim();
    const tools = await listMcpTools(token);
    res.status(200).json({
      success: true,
      data: {
        totalTools: tools.length,
        tools: tools.map((tool) => ({
          name: tool.name,
          description: tool.description,
          inputSchema: tool.inputSchema,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const chatController = async (req: Request,res: Response,next: NextFunction,): Promise<void> => {
  try {
    const { message,conversationId } = chatSchema.parse(req.body);
    const userId = res.locals.user?.id as string | undefined;
    const token = res.locals.user?.token as string | undefined;
    if (!userId || !token) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }
    // If conversationid is null or undefined  we execute the createconversation service
    const activeConversationId =  conversationId ?? (await createConversation(userId));
    const history = conversationId ? await getConversationHistory(userId, activeConversationId): [];
    const result = await processUserMessage(message, token,history,userId,activeConversationId);
    const reply = result.reply;
    await saveConversationMessages(userId, activeConversationId, [
      { role: "user", content: message },
      { role: "assistant", content: reply },
    ]);
    res.status(200).json({
      success: true,
      data: { conversationId: activeConversationId, reply, },
    });
  } catch (error) {
    next(error);
  }
};