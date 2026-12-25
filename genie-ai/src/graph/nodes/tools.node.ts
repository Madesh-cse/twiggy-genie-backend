import type { ResponseInputItem } from "openai/resources/responses/responses.js";
import type { LangGraphRunnableConfig } from "@langchain/langgraph";
import { createMcpClient } from "../../services/mcp-client.service.js";
import { savePendingOrderConfirmation, clearPendingOrderConfirmation,} from "../../services/conversation.service.js";
import type {GenieGraphState,ToolResult,PendingConfirmation,} from "../state.js";

interface PreviewOrderData {
  confirmationId: string;
  expiresAt: string;
  requiresAdditionalConfirmation: boolean;
}


interface PlacedOrderData {
  orderId: string;
  status: string;
}

const extractPlacedOrderData = ( output: string): PlacedOrderData | null => {
  try {
    const parsed: unknown = JSON.parse(output);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("data" in parsed)
    ) {
      return null;
    }
    const data = parsed.data;
    if (typeof data !== "object" || data === null) {
      return null;
    }
    const candidate = data as Record<string, unknown>;
    const orderId = typeof candidate._id === "string"  ? candidate._id: typeof candidate.id === "string"
      ? candidate.id
      : null;

    if ( !orderId || !/^[a-f\d]{24}$/i.test(orderId) || typeof candidate.status !== "string") {
      return null;
    }

    return {
      orderId,
      status: candidate.status,
    };
  } catch {
    return null;
  }
};


const getToolOutput = (
  result: {
    content: Array<{ type: string; text?: string }>;
    isError?: boolean;
  },
): string => {
  return result.content
    .map((item) =>
      item.type === "text"
        ? item.text ?? ""
        : "[Non-text tool result]",
    )
    .join("\n");
};

const extractPreviewData = (output: string,): PreviewOrderData | null => {
  try {
    const parsed: unknown = JSON.parse(output);
    if ( typeof parsed !== "object" || parsed === null || !("data" in parsed)) {
      return null;
    }
    const data = parsed.data;
    if (typeof data !== "object" || data === null) {
      return null;
    }
    const candidate = data as Record<string, unknown>;
    if (
      typeof candidate.confirmationId !== "string" ||
      typeof candidate.expiresAt !== "string" ||
      typeof candidate.requiresAdditionalConfirmation !== "boolean"
    ) {
      return null;
    }

    if (
      !Number.isFinite(Date.parse(candidate.expiresAt)) || Date.parse(candidate.expiresAt) <= Date.now()) {
      return null;
    }

    return {
      confirmationId: candidate.confirmationId,
      expiresAt: candidate.expiresAt,
      requiresAdditionalConfirmation:
        candidate.requiresAdditionalConfirmation,
    };
  } catch {
    return null;
  }
};

export const toolsNode = async (state: GenieGraphState, config: LangGraphRunnableConfig,): Promise<Partial<GenieGraphState>> => {
  if (!state.authToken) {
    return {
      error: "Authentication token is missing.",
      isComplete: true,
    };
  }

  const executions = [...state.toolExecutions];
  const results: ToolResult[] = [];
  let pendingConfirmation = state.pendingConfirmation;
  let placedOrder: PlacedOrderData | null = null;

  const emit = ( type: "tool_start" | "tool_complete" | "tool_error", toolName: string, message?: string,) => {
    config.writer?.({
      type,
      toolName,
      ...(message ? { message } : {}),
    });
  };

  let mcpClient: Awaited<ReturnType<typeof createMcpClient>> | undefined;

  try {
    mcpClient = await createMcpClient(state.authToken);
    for (const toolCall of state.pendingToolCalls) {
      const execution = {
        toolName: toolCall.name,
        status: "running" as const,
      };

      executions.push(execution);
      emit("tool_start", toolCall.name);

      const failTool = (message: string) => {
        executions[executions.length - 1] = {
          ...execution,
          status: "failed",
          result: message,
        };

        results.push({
          callId: toolCall.id,
          output: message,
        });

        emit("tool_error", toolCall.name, message);
      };

      let args: unknown;

      try {
        args = JSON.parse(toolCall.arguments);
      } catch {
        failTool("Invalid JSON tool arguments.");
        continue;
      }

      if (
        typeof args !== "object" ||
        args === null ||
        Array.isArray(args)
      ) {
        failTool("Tool arguments must be a JSON object.");
        continue;
      }

      const toolArguments = args as Record<string, unknown>;

      if (toolCall.name === "place_order") {
        const confirmation = pendingConfirmation;

        if (!confirmation) {
          failTool("No active order confirmation exists.");
          continue;
        }

        const expiresAt = Date.parse(confirmation.expiresAt);

        if (
          !Number.isFinite(expiresAt) ||
          expiresAt <= Date.now()
        ) {
          await clearPendingOrderConfirmation(
            state.userId,
            state.conversationId,
          );

          pendingConfirmation = null;

          failTool(
            "Order confirmation expired. Generate a new preview.",
          );
          continue;
        }

        if (!confirmation.standardApproved) {
          failTool("Explicit standard order approval is required.");
          continue;
        }

        if (
          confirmation.requiresHighValueApproval &&
          !confirmation.highValueApproved
        ) {
          failTool("Separate high-value approval is required.");
          continue;
        }

        toolArguments.confirmationId =
          confirmation.confirmationId;

        toolArguments.confirmHighValue =
          confirmation.requiresHighValueApproval;
      }

      try {
        const result = await mcpClient.callTool({
          name: toolCall.name,
          arguments: toolArguments,
        });

        const output = getToolOutput(result);

        if (result.isError) {
          failTool(`Tool execution failed: ${output}`);
          continue;
        }

        if (toolCall.name === "preview_order") {
          const preview = extractPreviewData(output);

          if (!preview) {
            failTool(
              "Order preview could not be safely verified.",
            );
            continue;
          }

          const newConfirmation: PendingConfirmation = {
            confirmationId: preview.confirmationId,
            expiresAt: preview.expiresAt,
            standardApproved: false,
            requiresHighValueApproval:
              preview.requiresAdditionalConfirmation,
            highValueApproved: false,
          };

          await savePendingOrderConfirmation(
            state.userId,
            state.conversationId,
            {
              confirmationId: newConfirmation.confirmationId,
              expiresAt: new Date(newConfirmation.expiresAt),
              standardApproved: false,
              requiresHighValueApproval:
                newConfirmation.requiresHighValueApproval,
              highValueApproved: false,
            },
          );

          // Keep the new confirmation in the active graph state.
          pendingConfirmation = newConfirmation;
        }

        if (toolCall.name === "place_order") {
          const order = extractPlacedOrderData(output);
          if(!order){
            failTool("Order placement response could not be verified.");
            continue;
          }
          placedOrder = order;
          await clearPendingOrderConfirmation(state.userId,state.conversationId,);
          pendingConfirmation = null;
        }

        executions[executions.length - 1] = {
          ...execution,
          status: "completed",
          result: output,
        };

        results.push({
          callId: toolCall.id,
          output,
        });

        emit("tool_complete", toolCall.name);
        if(toolCall.name === "place_order" && placedOrder){
          config.writer?.({
            type: "order_placed",
            orderId: placedOrder.orderId,
            status: placedOrder.status,
          })
        }
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "MCP tool execution failed.";

        failTool(message);
      }
    }

    const continuationItems: ResponseInputItem[] =
      results.map((result) => ({
        type: "function_call_output",
        call_id: result.callId,
        output: result.output,
      }));

    return {
      toolExecutions: executions,
      toolResults: results,
      responseInput: [
        ...state.responseInput,
        ...continuationItems,
      ],
      pendingToolCalls: [],
      pendingConfirmation,
      requiresApproval:
        pendingConfirmation !== null &&
        (
          !pendingConfirmation.standardApproved ||
          (
            pendingConfirmation.requiresHighValueApproval &&
            !pendingConfirmation.highValueApproved
          )
        ),
      error: null,
    };
  } catch (error) {
    console.error("Genie tools node error:", error);

    return {
      error:
        error instanceof Error
          ? error.message
          : "MCP tool execution failed.",
      isComplete: true,
    };
  } finally {
    if (mcpClient) {
      try {
        await mcpClient.close();
      } catch (error) {
        console.error("MCP client cleanup error:", error);
      }
    }
  }
};
