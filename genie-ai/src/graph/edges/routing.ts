import type { GenieGraphState } from "../state.js";

export type GraphRoute = "tools" | "end";

export const routeAfterAgent = (state: GenieGraphState,): GraphRoute => {
  if (state.error || state.isComplete) {
    return "end";
  }
  // agent selected valid tool calls.
  if (state.pendingToolCalls.length > 0) {
    return "tools";
  }

  return "end";
};

export const routeAfterTools = ( state: GenieGraphState,): "agent" | "end" => {
  //  execution failed at the graph level.
  if (state.error || state.isComplete) {
    return "end";
  }
  // Return to the agent only when tool results are available.
  if (state.toolResults.length > 0) {
    return "agent";
  }

  return "end";
};
