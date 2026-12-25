import { END, START, StateGraph } from "@langchain/langgraph";
import { GenieState } from "./state.js";
import { contextNode } from "./nodes/context.node.js";
import { agentNode } from "./nodes/agent.node.js";
import { toolsNode } from "./nodes/tools.node.js";
import {routeAfterAgent,routeAfterTools,} from "./edges/routing.js";

const workflow = new StateGraph(GenieState)
  .addNode("context", contextNode)
  .addNode("agent", agentNode)
  .addNode("tools", toolsNode)

   // Node execution edges
  .addEdge(START, "context")
  .addEdge("context", "agent")

  //  conditional routing to  execute tools or finish
  .addConditionalEdges("agent", routeAfterAgent, {
    tools: "tools",
    end: END,
  })

  // After tool execution, return to agent or finish
  .addConditionalEdges("tools", routeAfterTools, {
    agent: "agent",
    end: END,
  });
export const genieGraph = workflow.compile();