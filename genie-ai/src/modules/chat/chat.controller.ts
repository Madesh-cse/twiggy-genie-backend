import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { listMcpTools } from "../../services/mcp-client.service.js";
import { streamGenieGraph } from "../../graph/graph-stream.service.js";
import { createConversation, getConversationHistory, saveConversationMessages,} from "../../services/conversation.service.js";
import { runGenieGraph } from "../../graph/graph.service.js";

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


export const chatController = async (req: Request, res: Response, next: NextFunction,): Promise<void> => {
  try {
    const { message, conversationId } = chatSchema.parse(req.body);
    const userId = res.locals.user?.id as string | undefined;
    const token = res.locals.user?.token as string | undefined;

    if (!userId || !token) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const activeConversationId = conversationId ?? (await createConversation(userId));
    const history = conversationId ? await getConversationHistory(userId, activeConversationId): [];
    const result = await runGenieGraph({
      message,
      userId,
      authToken: token,
      conversationId: activeConversationId,
      history,
    });

    const reply = result.reply;
    await saveConversationMessages(userId, activeConversationId, [
      { role: "user", content: message },
      { role: "assistant", content: reply },
    ]);

    res.status(200).json({
      success: true,
      data: {
        conversationId: activeConversationId,
        reply,
        evaluation:{
          tokenUsage: result.tokenUsage,
          toolMetrics: {
            totalCalls: result.toolExecutions.length,
            successfulCalls: result.toolExecutions.filter((tool)=>tool.status === "completed").length,
            failedCalls: result.toolExecutions.filter( (tool) => tool.status === "failed",).length,
            tools: result.toolExecutions.map((tool)=>({
              toolName: tool.toolName,
              status: tool.status,
            }))
          }
        }
      },
    });
  } catch (error) {
    next(error);
  }
};

// Streaming endpoint — existing orchestrator retained temporarily

export const streamChatController = async (req: Request,res: Response,next: NextFunction,): Promise<void> => {
  try {
    const { message, conversationId } = chatSchema.parse(req.body);
    const userId = res.locals.user?.id as string | undefined;
    const token = res.locals.user?.token as string | undefined;

    if (!userId || !token) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const activeConversationId =
      conversationId ?? (await createConversation(userId));

    const history = conversationId
      ? await getConversationHistory(userId, activeConversationId)
      : [];

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    res.flushHeaders();

    const sendEvent = (event: string, data: unknown) => {
      if (!res.writableEnded && !res.destroyed) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      }
    };

    sendEvent("conversation", {
      conversationId: activeConversationId,
    });

    try {
      const result = await streamGenieGraph(
        {
          userMessage: message,
          userId,
          authToken: token,
          conversationId: activeConversationId,
          history,
        },
        (event) => {
          if (res.destroyed || res.writableEnded) return;

          switch (event.type) {
            case "text_delta":
              sendEvent("text_delta", {
                delta: event.delta,
              });
              break;

            case "tool_start":
              sendEvent("tool_start", {
                toolName: event.toolName,
              });
              break;

            case "tool_complete":
              sendEvent("tool_complete", {
                toolName: event.toolName,
              });
              break;

            case "tool_error":
              sendEvent("tool_error", {
                toolName: event.toolName,
              });
              break;
            case "order_placed":
               sendEvent("order_placed", {
                 orderId: event.orderId,
                 status: event.status,
                });
                break;
          }
        },
      );

      if (res.destroyed || res.writableEnded) return;

      await saveConversationMessages(userId, activeConversationId, [
        { role: "user", content: message },
        { role: "assistant", content: result.reply },
      ]);

      sendEvent("message_complete", {
        conversationId: activeConversationId,
      });
    } catch (error) {
      console.error("LangGraph streaming error:", error);

      sendEvent("error", {
        message: "Genie couldn't complete your request. Please try again.",
      });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  } catch (error) {
    if (res.headersSent) {
      if (!res.writableEnded) {
        res.end();
      }
      return;
    }

    next(error);
  }
};

