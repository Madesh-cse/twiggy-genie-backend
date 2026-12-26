import { genieGraph } from "./graph.js";
import type {ConversationMessage,TokenUsage,} from "./state.js";

const GRAPH_RECURSION_LIMIT = 15;

const MAX_HISTORY_MESSAGES = 6;
const MAX_HISTORY_MESSAGE_LENGTH = 2000;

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
  tokenUsage: TokenUsage;
}


const optimizeHistory = (history: ConversationMessage[],): ConversationMessage[] => {
  return history
    .filter(
      (message) =>
        message.content.trim().length > 0,
    )
    .slice(-MAX_HISTORY_MESSAGES)
    .map((message) => ({
      role: message.role,
      content: message.content
        .trim()
        .slice(0, MAX_HISTORY_MESSAGE_LENGTH),
    }));
};


const createEmptyTokenUsage = (): TokenUsage => ({
  inputTokens: 0,
  outputTokens: 0,
  totalTokens: 0,
});

export const runGenieGraph = async ( input: RunGenieGraphInput,): Promise<RunGenieGraphResult> => {
  const optimizedHistory = optimizeHistory(
    input.history,
  );

  const result = await genieGraph.invoke(
    {
      userMessage: input.message,
      userId: input.userId,
      authToken: input.authToken,
      conversationId: input.conversationId,
      history: optimizedHistory,
      responseInput: [],
      pendingToolCalls: [],
      toolExecutions: [],
      toolResults: [],
      toolRound: 0,
      tokenUsage: createEmptyTokenUsage(),
      assistantResponse: "",
      error: null,
      isComplete: false,
    },
    {
      recursionLimit: GRAPH_RECURSION_LIMIT,
    },
  );

  if (result.error) {
    throw new Error(result.error);
  }
  const rawReply = result.assistantResponse;
  const reply =typeof rawReply === "string"   ? rawReply.trim()   : "";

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
    tokenUsage: result.tokenUsage,
  };
};
