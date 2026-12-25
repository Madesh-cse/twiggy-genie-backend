import { genieGraph } from "./graph.js";
import type { ConversationMessage } from "./state.js";

export interface RunGenieGraphInput {
  message: string;
  userId: string;
  authToken: string;
  conversationId: string;
  history: ConversationMessage[];
}

export interface RunGenieGraphResult {
  conversationId: string;
  reply: string;
  language: "English" | "Hindi" | "Hinglish";
  toolExecutions: Array<{
    toolName: string;
    status: "running" | "completed" | "failed";
    result?: string;
  }>;
}

const GRAPH_RECURSION_LIMIT = 12;

export const runGenieGraph = async ( input: RunGenieGraphInput,): Promise<RunGenieGraphResult> => {
  const result = await genieGraph.invoke(
    {
      userMessage: input.message,
      userId: input.userId,
      authToken: input.authToken,
      conversationId: input.conversationId,
      history: input.history,

      // Reset per-request execution state.
      responseInput: [],
      pendingToolCalls: [],
      toolExecutions: [],
      toolResults: [],
      toolRound: 0,
      assistantResponse: "",
      error: null,
      isComplete: false,
    },
    {
      recursionLimit: GRAPH_RECURSION_LIMIT,
    },
  );

console.log("========== GENIE GRAPH DEBUG ==========");
console.log("Graph result:", JSON.stringify(result, null, 2));
console.log("Assistant response:", result?.assistantResponse);
console.log("Assistant response type:", typeof result?.assistantResponse);
console.log("Graph error:", result?.error);
console.log("=======================================");

  if (result.error) {
    throw new Error(result.error);
  }

  const rawReply = result?.assistantResponse;
  const reply =typeof rawReply === "string" ? rawReply.trim() : "";

  if (!reply) {
    throw new Error(
      "The Genie assistant could not generate a response.",
    );
  }

  return {
    conversationId: input.conversationId,
    reply,
    language: result.language,
    toolExecutions: result.toolExecutions,
  };
};
