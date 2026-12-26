import { Annotation } from "@langchain/langgraph";
import type { ResponseInputItem } from "openai/resources/responses/responses.js";

export type ConversationLanguage =| "English"| "Hindi"| "Hinglish";

export type ConversationMessage = {
  role: "user" | "assistant";
  content: string;
};

export type ToolExecution = {
  toolName: string;
  status: "running" | "completed" | "failed";
  result?: string;
};

export type UserProfile = {
  diet: "veg" | "jain" | "eggetarian" | "nonveg";
  allergens: string[];
  city: string;
  budget?: number;
  address?: string;
};

export type TokenUsage = {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
};

export type PendingConfirmation = {
  confirmationId: string;
  expiresAt: string;
  standardApproved: boolean;
  requiresHighValueApproval: boolean;
  highValueApproved: boolean;
};

export type GenieStreamEvent =
  | { type: "text_delta"; delta: string }
  | { type: "tool_start"; toolName: string }
  | { type: "tool_complete"; toolName: string }
  | { type: "tool_error"; toolName: string }
  | {
    type: "order_placed";
    orderId: string;
    status: string;
  }


export type PendingToolCall = {
  id: string;
  name: string;
  arguments: string;
};

export type ToolResult = {
  callId: string;
  output: string;
};

const emptyTokenUsage = (): TokenUsage => ({
  inputTokens: 0,
  outputTokens: 0,
  totalTokens: 0,
});

export const GenieState = Annotation.Root({
  // Current request
  userMessage: Annotation<string>(),
  userId: Annotation<string>(),
  authToken: Annotation<string>(),
  conversationId: Annotation<string>(),

  responseInput: Annotation<ResponseInputItem[]>({
    reducer: (_, next) => next,
    default: () => [],
  }),
  // Conversation context
  history: Annotation<ConversationMessage[]>({
    reducer: (_, next) => next,
    default: () => [],
  }),

  userProfile: Annotation<UserProfile | null>({
    reducer: (_, next) => next,
    default: () => null,
 }),

  language: Annotation<ConversationLanguage>({
    reducer: (_, next) => next,
    default: () => "English",
  }),

  // MCP execution
  toolExecutions: Annotation<ToolExecution[]>({
    reducer: (_, next) => next,
    default: () => [],
  }),

  pendingToolCalls: Annotation<PendingToolCall[]>({
    reducer: (_, next) => next,
    default: () => [],
 }),

  toolResults: Annotation<ToolResult[]>({
    reducer: (_, next) => next,
    default: () => [],
 }),


  // Order confirmation
  pendingConfirmation: Annotation<PendingConfirmation | null>({
    reducer: (_, next) => next,
    default: () => null,
  }),

  requiresApproval: Annotation<boolean>({
    reducer: (_, next) => next,
    default: () => false,
  }),

  // Agent execution
  toolRound: Annotation<number>({
    reducer: (_, next) => next,
    default: () => 0,
  }),

  maxToolRounds: Annotation<number>({
    reducer: (_, next) => next,
    default: () => 5,
  }),

    // OpenAI token usage
  tokenUsage: Annotation<TokenUsage>({
    reducer: (current, next) => ({
      inputTokens: current.inputTokens + next.inputTokens,
      outputTokens: current.outputTokens + next.outputTokens,
      totalTokens: current.totalTokens + next.totalTokens,
    }),
    default: emptyTokenUsage,
  }),

  // Final response
  assistantResponse: Annotation<string>({
    reducer: (_, next) => next,
    default: () => "",
  }),

  error: Annotation<string | null>({
    reducer: (_, next) => next,
    default: () => null,
  }),

  isComplete: Annotation<boolean>({
    reducer: (_, next) => next,
    default: () => false,
  }),
});

export type GenieGraphState = typeof GenieState.State;
