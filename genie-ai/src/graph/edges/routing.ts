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

  console.log("[GRAPH ROUTING]", {
  node: "agent",
  toolRound: state.toolRound,
  maxToolRounds: state.maxToolRounds,
  pendingToolCalls: state.pendingToolCalls.map(
    (tool) => tool.name,
  ),
  isComplete: state.isComplete,
  error: state.error,
});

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

  console.log("[GRAPH ROUTING]", {
  node: "tools",
  toolResults: state.toolResults.length,
  pendingToolCalls: state.pendingToolCalls.length,
  toolRound: state.toolRound,
  isComplete: state.isComplete,
});

  return "end";
};
