
import { genieGraph } from "./graph.js";
import type {
  GenieGraphState,
  GenieStreamEvent,
} from "./state.js";

type StreamGenieGraphInput = {
  userMessage: string;
  userId: string;
  authToken: string;
  conversationId: string;
  history: GenieGraphState["history"];
};

type StreamCallback = (event: GenieStreamEvent) => void;

export async function streamGenieGraph(
  input: StreamGenieGraphInput,
  onEvent: StreamCallback,
): Promise<{
  reply: string;
  language: GenieGraphState["language"];
  toolExecutions: GenieGraphState["toolExecutions"];
}> {
  const initialState = {
    userMessage: input.userMessage,
    userId: input.userId,
    authToken: input.authToken,
    conversationId: input.conversationId,
    history: input.history,

    responseInput: [],
    language: "English" as const,
    toolExecutions: [],
    pendingToolCalls: [],
    toolResults: [],
    pendingConfirmation: null,
    requiresApproval: false,
    toolRound: 0,
    maxToolRounds: 5,
    assistantResponse: "",
    error: null,
    isComplete: false,
  };

  let finalState: GenieGraphState | undefined;

  const stream = await genieGraph.stream(initialState, {
    recursionLimit: 16,
    streamMode: ["custom", "values"],
  });

  for await (const chunk of stream) {
    if (!Array.isArray(chunk) || chunk.length !== 2) {
      continue;
    }

    const [mode, payload] = chunk;

    if (mode === "custom") {
      onEvent(payload as GenieStreamEvent);
      continue;
    }

    if (mode === "values") {
      finalState = payload as GenieGraphState;
    }
  }

  if (!finalState) {
    throw new Error("Genie graph completed without returning a final state.");
  }

  if (finalState.error) {
    throw new Error(finalState.error);
  }

  return {
    reply: finalState.assistantResponse,
    language: finalState.language,
    toolExecutions: finalState.toolExecutions,
  };
}
