import type { GenieGraphState } from "../state.js";

export type GraphRoute = "tools" | "end";

export const routeAfterAgent = ( state: GenieGraphState,): GraphRoute => {
  if (state.error || state.isComplete) {
    return "end";
  }

  if (state.pendingToolCalls.length === 0) {
    return "end";
  }

  console.log("[GRAPH ROUTING]", {
    node: "agent",
    decision: "tools",
    toolRound: state.toolRound,
    maxToolRounds: state.maxToolRounds,
    pendingToolCalls: state.pendingToolCalls.map(
      (tool) => tool.name,
    ),
  });

  // The agent node already enforces the maximum
  // number of tool rounds before generating calls.
  return "tools";
};

export const routeAfterTools = (
  state: GenieGraphState,
): "agent" | "end" => {
  if (state.error || state.isComplete) {
    return "end";
  }

  if (state.toolResults.length > 0) {
    console.log("[GRAPH ROUTING]", {
      node: "tools",
      decision: "agent",
      toolResults: state.toolResults.length,
      toolRound: state.toolRound,
    });

    return "agent";
  }

  console.log("[GRAPH ROUTING]", {
    node: "tools",
    decision: "end",
    toolResults: 0,
    toolRound: state.toolRound,
  });

  return "end";
};
