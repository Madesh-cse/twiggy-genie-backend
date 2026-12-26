# Twiggy Genie – Genie AI

**Agentic AI Food Ordering System | LangGraph.js + OpenAI + MCP**

Genie AI is the intelligence layer of Twiggy Genie. It transforms natural-language food-ordering requests into structured actions by understanding user intent, retrieving profile context, selecting commerce tools, and coordinating their execution.

It uses LangGraph.js to orchestrate the agent workflow, the OpenAI Responses API for reasoning and tool calling, and the MCP server to access commerce functionality.

**Core principle:** Genie AI understands what the user wants and coordinates the operation. The Commerce API validates and executes the actual business operation.

---

# 1. Overview

## Technology Stack

| Technology | Responsibility |
|---|---|
| Node.js | Runtime |
| TypeScript | Type safety |
| LangGraph.js | Agent workflow orchestration |
| OpenAI Responses API | LLM reasoning and tool calling |
| MCP TypeScript SDK | Tool integration |
| Streamable HTTP | Remote MCP communication |
| Express.js | HTTP API |
| JWT | Authentication |
| MongoDB Atlas | User and commerce data through Commerce API |

## Core Responsibilities

- Understand natural-language food requests.
- Retrieve authenticated user profile information.
- Interpret dietary preferences and allergen restrictions.
- Extract budget, city, cuisine, spice, and delivery preferences.
- Select suitable MCP tools.
- Generate structured tool arguments.
- Execute MCP tool calls.
- Interpret tool results.
- Maintain conversation context.
- Handle order approval.
- Enforce tool availability based on approval state.
- Generate user-facing responses.
- Track model token usage and execution latency.

---

# 2. High-Level Architecture

```mermaid id="bqz5z2"
flowchart TB
    U[User] --> F[Next.js Frontend]
    F --> API[Genie AI API]

    API --> AUTH[JWT Authentication]
    AUTH --> GRAPH[LangGraph Workflow]

    GRAPH --> CONTEXT[Context Node]
    CONTEXT --> AGENT[Agent Node]

    AGENT --> OPENAI[OpenAI Responses API]
    OPENAI --> DECISION{Tool Call?}

    DECISION -->|Yes| TOOLS[Tools Node]
    TOOLS --> MCP[MCP Server]
    MCP --> COMMERCE[Commerce API]
    COMMERCE --> DB[(MongoDB Atlas)]

    TOOLS --> AGENT
    DECISION -->|No| RESPONSE[Assistant Response]

    AGENT --> RESPONSE
    RESPONSE --> F
```

### Service Responsibilities

| Component | Responsibility |
|---|---|
| Frontend | Sends user messages and displays responses |
| Genie API | Authenticates and starts the workflow |
| LangGraph | Controls execution flow |
| Context Node | Retrieves user profile and processes approval intent |
| Agent Node | Reasons and selects tools |
| OpenAI | Generates responses and tool calls |
| Tools Node | Executes MCP tools |
| MCP Server | Exposes commerce functionality |
| Commerce API | Enforces business rules |

---

# 3. Project Structure

```text
genie-ai/
│
├── src/
│   ├── agents/
│   │
│   ├── graph/
│   │   ├── nodes/
│   │   │   ├── context.node.ts
│   │   │   ├── agent.node.ts
│   │   │   └── tools.node.ts
│   │   │
│   │   ├── state/
│   │   │   └── graph.state.ts
│   │   │
│   │   ├── edges/
│   │   │
│   │   └── graph.ts
│   │
│   ├── services/
│   │   └── mcp-client.service.ts
│   │
│   ├── middleware/
│   │   └── auth.middleware.ts
│   │
│   ├── controllers/
│   │   └── chat.controller.ts
│   │
│   ├── routes/
│   │   └── chat.routes.ts
│   │
│   ├── config/
│   │   └── env.ts
│   │
│   └── server.ts
│
├── package.json
├── tsconfig.json
└── .env
```

*This is a logical reference structure. Keep the actual filenames aligned with the implementation.*

---

# 4. LangGraph Architecture

## What Is LangGraph?

LangGraph is a framework for building stateful, multi-step agent workflows.

Instead of putting the entire AI process inside one large function, the workflow is separated into nodes.

Each node has a specific responsibility and can update shared graph state.

### Why LangGraph?

- Explicit workflow orchestration.
- Stateful execution.
- Conditional routing.
- Tool execution loops.
- Easier debugging.
- Separation of responsibilities.
- Support for more complex agent workflows.

### Genie AI Graph

```mermaid id="7r9k9a"
flowchart TD
    START([Start]) --> CONTEXT[Context Node]
    CONTEXT --> AGENT[Agent Node]

    AGENT --> DECISION{Tool Calls?}

    DECISION -->|Yes| TOOLS[Tools Node]
    TOOLS --> AGENT

    DECISION -->|No| END([End])
```

The workflow uses three core nodes:

1. Context Node.
2. Agent Node.
3. Tools Node.

---

# 5. Graph State

The graph state carries information between nodes.

It can include:

- User message.
- Conversation history.
- Authentication token.
- User ID.
- User profile.
- Pending confirmation information.
- Approval state.
- Tool execution results.
- Assistant response.
- Token usage.
- Error information.

### Conceptual State Flow

```mermaid id="xq3f8e"
flowchart TD
    A[Incoming User Message] --> B[Graph State]
    B --> C[Context Node]
    C --> D[Updated Profile and Approval Context]
    D --> E[Agent Node]
    E --> F[Tool Call or Final Response]
    F --> G[Tools Node if Required]
    G --> H[Updated Tool Results]
    H --> E
    E --> I[Final Assistant Response]
```

The exact TypeScript state fields should be taken from the project's graph-state definition.

---

# 6. Context Node

**File:** `context.node.ts`

## Purpose

The Context Node prepares the information needed before the agent reasons about the user's request.

It retrieves the authenticated user profile from the Commerce API and processes conversation-related approval state.

### Responsibilities

- Retrieve authenticated user profile.
- Retrieve dietary preference.
- Retrieve allergen restrictions.
- Retrieve city and budget.
- Detect the user's language.
- Detect approval intent.
- Detect rejection intent.
- Load pending confirmation information.
- Update approval state.
- Return updated graph state.

## Profile Retrieval

The node calls:

```http
GET /api/v1/auth/me
```

It sends the user's Bearer JWT to the Commerce API.

### Profile Retrieval Workflow

```mermaid id="89m9r8"
sequenceDiagram
    participant G as Genie AI
    participant C as Context Node
    participant API as Commerce API
    participant DB as MongoDB

    G->>C: Auth token and conversation state
    C->>API: GET /api/v1/auth/me
    API->>DB: Retrieve authenticated user
    DB-->>API: User profile
    API-->>C: Profile response
    C->>C: Normalize context
    C->>C: Detect language
    C->>C: Detect approval intent
    C-->>G: Updated graph state
```

### User Profile Structure

```ts
export type UserProfile = {
  diet: "veg" | "jain" | "eggetarian" | "nonveg";
  allergens: string[];
  city: string;
  budget?: number;
  address?: string;
};
```

### Example Profile

```json
{
  "diet": "veg",
  "allergens": ["peanut"],
  "city": "Bengaluru",
  "budget": 500
}
```

### Profile Instructions

The agent receives profile instructions based on the authenticated user's preferences.

For example:

```text
Diet: Vegetarian
Allergens: Peanut
City: Bengaluru
Budget: ₹500
```

These profile preferences provide default context. An explicit user request may change ordinary preferences, but allergen safety and server-side validation must remain enforced.

### Language Detection

The system supports language identification for:

- English.
- Hindi.
- Hinglish.

The language context helps the agent produce responses that match the user's communication style.

---

# 7. Agent Node

**File:** `agent.node.ts`

## Purpose

The Agent Node is responsible for reasoning and deciding which commerce tools should be executed.

It receives the current graph state, prepares model instructions, obtains MCP tool definitions, and calls the OpenAI Responses API.

### Responsibilities

- Build system instructions.
- Inject user profile context.
- Inject approval instructions.
- Load MCP tool definitions.
- Convert MCP tools to OpenAI tool definitions.
- Call OpenAI Responses API.
- Process model output.
- Identify tool calls.
- Capture token usage.
- Return the final assistant response when no further tool calls are required.

## Agent Architecture

```mermaid id="x5nv7g"
flowchart TD
    A[Receive Graph State] --> B[Build System Instructions]
    B --> C[Add Profile Instructions]
    C --> D[Add Approval Instructions]
    D --> E[Load MCP Tool Definitions]
    E --> F[Convert to OpenAI Tools]
    F --> G[OpenAI Responses API]

    G --> H{Tool Call?}
    H -->|Yes| I[Return Tool Calls]
    H -->|No| J[Extract Assistant Response]
    J --> K[Update Graph State]
```

## OpenAI Responses API Integration

The current implementation uses the OpenAI Responses API.

The agent sends:

- Model input.
- System instructions.
- Available tool definitions.
- Tool selection configuration.
- Streaming configuration.

Conceptual example:

```ts
const response = await openai.responses.create({
  model: env.OPENAI_MODEL,
  input: messages,
  instructions: systemInstructions,
  tools: openAITools,
  tool_choice: "auto",
  parallel_tool_calls: false,
  stream: true
});
```

This illustrates the integration pattern. Keep the actual request fields aligned with the implementation.

### Why Tool Calling?

Tool calling allows the model to request structured external operations rather than pretending to perform them.

For example, the user asks:

> Find vegetarian restaurants in Bengaluru under ₹300.

The model may request:

```json
{
  "city": "Bengaluru",
  "isPureVeg": true,
  "maxPrice": 300
}
```

The MCP tool executes the actual search through the Commerce API.

The model then uses the returned data to construct a response.

---

# 8. Tools Node

**File:** `tools.node.ts`

## Purpose

The Tools Node executes the MCP tool calls returned by the Agent Node.

It is responsible for connecting to the MCP server, executing the selected tool, processing the result, and updating graph state.

### Responsibilities

- Read tool-call information.
- Parse tool arguments.
- Create an MCP client.
- Call the requested MCP tool.
- Capture results.
- Detect tool errors.
- Update graph state.
- Return control to the Agent Node.

### Tool Execution Architecture

```mermaid id="u8k5qe"
sequenceDiagram
    participant A as Agent Node
    participant T as Tools Node
    participant M as MCP Server
    participant C as Commerce API
    participant DB as MongoDB

    A->>T: Tool name and arguments
    T->>M: callTool()
    M->>C: Authenticated request
    C->>DB: Business operation
    DB-->>C: Database result
    C-->>M: API response
    M-->>T: MCP result
    T->>T: Extract tool output
    T-->>A: Update graph state
    A->>A: Continue reasoning
```

### Example Tool Execution

Conceptual example:

```ts
const result = await mcpClient.callTool({
  name: toolCall.name,
  arguments: toolArguments
});
```

The actual implementation also handles tool output extraction and error status.

---

# 9. MCP Integration

Genie AI uses the MCP server as its interface to commerce functionality.

The server exposes eight tools.

| Tool | Responsibility |
|---|---|
| `search_restaurants` | Search restaurants |
| `get_menu` | Retrieve restaurant menus |
| `add_to_cart` | Add items |
| `view_cart` | View cart |
| `preview_order` | Generate order preview |
| `place_order` | Place approved order |
| `track_order` | Track an order |
| `cancel_order` | Cancel an eligible order |

### MCP Integration Flow

```mermaid id="b9p2g0"
flowchart TB
    AGENT[Agent Node]
    AGENT --> DISCOVERY[MCP Tool Discovery]
    DISCOVERY --> CACHE[Tool Definition Cache]
    CACHE --> OPENAI[OpenAI Tool Definitions]

    OPENAI --> MODEL[OpenAI Responses API]
    MODEL --> CALL[Tool Call]
    CALL --> TOOLS[Tools Node]
    TOOLS --> MCP[MCP Server]
    MCP --> API[Commerce API]
    API --> DB[(MongoDB)]
```

---

# 10. MCP Tool Definition Cache

The Genie AI service caches MCP tool definitions to reduce repeated discovery operations.

### Current Configuration

| Setting | Value |
|---|---|
| Cache TTL | 5 minutes |
| Cache storage | In-memory |
| Concurrent discovery | Deduplicated |
| Cache invalidation | `clearMcpToolCache()` |

### Cache Workflow

```mermaid id="8m17dd"
flowchart TD
    A[listMcpTools()] --> B{Cache Valid?}

    B -->|Yes| C[Return Cached Tools]
    B -->|No| D{Discovery In Progress?}

    D -->|Yes| E[Wait for Existing Discovery]
    D -->|No| F[Connect to MCP Server]

    F --> G[listTools()]
    G --> H[Store Definitions]
    H --> I[Set Cache Expiration]
    I --> J[Close Discovery Client]

    E --> C
    J --> C
```

### Why Cache Tool Definitions?

Without caching, every agent invocation could repeatedly discover the same tool definitions.

Caching reduces:

- Repeated MCP discovery calls.
- Connection overhead.
- Unnecessary discovery work.

**Important token optimization detail:** The cache does not remove the input-token cost of sending the tool definitions to OpenAI on every model request.

The current cache shares tool definitions across users. This is appropriate only while all users have identical tool availability and permissions.

---

# 11. Order Approval Architecture

Order placement is a sensitive operation.

Genie AI must distinguish between:

- A user asking to find food.
- A user adding food to a cart.
- A user reviewing an order.
- A user explicitly approving an order.
- A user giving the additional approval required for a high-value order.

### Approval Workflow

```mermaid id="3k7wa5"
flowchart TD
    A[User Requests Food] --> B[Agent Finds Suitable Dishes]
    B --> C[Add to Cart]
    C --> D[Preview Order]
    D --> E[Show Order Details]

    E --> F[Wait for Approval]
    F --> G{Standard Approval?}

    G -->|No| H[Do Not Place Order]
    G -->|Yes| I{High Value?}

    I -->|No| J[Check Confirmation]
    I -->|Yes| K[Request Additional Approval]

    K --> L{Additional Approval?}
    L -->|No| H
    L -->|Yes| J

    J --> M[Expose place_order Tool]
    M --> N[Execute MCP Tool]
    N --> O[Commerce API Validation]
    O --> P[Create Order]
```

### Tool Availability Control

The Agent Node determines whether the `place_order` tool should be included in the model's available tools.

The core gate is:

```ts
const canPlaceOrder =
  confirmationIsValid &&
  confirmation.standardApproved &&
  (
    !confirmation.requiresHighValueApproval ||
    confirmation.highValueApproved
  );
```

The `place_order` tool is filtered out until the required conditions are satisfied.

The Commerce API independently checks the confirmation and approval state before creating the order.

### Why Two Approval Layers?

The AI layer controls which tools are offered to the model. The Commerce API controls whether the operation is actually permitted.

This provides defense in depth.

---

# 12. Natural-Language Request Processing

The purpose of Genie AI is to translate natural-language requests into structured commerce operations.

### Example User Request

> Order something spicy under ₹300 that arrives in 30 minutes, no peanuts, I am vegetarian.

### Requirement Extraction

| Requirement | Extracted value |
|---|---|
| Diet | Vegetarian |
| Allergen | Peanut |
| Budget | ₹300 |
| Spice preference | Spicy |
| Delivery preference | 30 minutes |

### Request Processing Flow

```mermaid id="d7l9se"
flowchart TD
    A[User Natural Language] --> B[Context Node]
    B --> C[Load User Profile]
    C --> D[Agent Reasoning]
    D --> E[Extract Constraints]
    E --> F[Search Restaurants]
    F --> G[Retrieve Menus]
    G --> H[Evaluate Dishes]
    H --> I[Add Selected Dish to Cart]
    I --> J[Present Cart or Order Preview]
    J --> K[Wait for Approval]
```

The AI can interpret user preferences, but the Commerce API must validate actual dish data before cart or order operations.

If no suitable option is found, the agent should communicate that clearly rather than inventing restaurant or dish availability.

---

# 13. Conversation Context

Genie AI receives conversation messages and graph state from the chat API.

The conversation context allows the agent to interpret follow-up requests.

Examples:

- "Show me the menu."
- "Add two of those."
- "Make it less spicy."
- "Show my cart."
- "Track my order."

The agent should use available conversation history and actual commerce state when interpreting follow-up requests.

### Conversation Workflow

```mermaid id="09m1za"
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant G as Genie API
    participant L as LangGraph
    participant O as OpenAI

    U->>F: Send message
    F->>G: Chat request
    G->>L: Initialize graph state
    L->>O: Process context and message
    O-->>L: Response or tool call
    L-->>G: Final response
    G-->>F: Assistant response
    F-->>U: Display response
```

Persistent conversation storage, if added, should be documented separately from in-memory graph execution state.

---

# 14. Streaming Architecture

The Agent Node uses the OpenAI Responses API with streaming enabled.

Streaming allows the backend to consume model output as it arrives rather than waiting for the entire response.

### Streaming Flow

```mermaid id="q4a6s0"
sequenceDiagram
    participant F as Frontend
    participant G as Genie API
    participant A as Agent Node
    participant O as OpenAI

    F->>G: Send chat message
    G->>A: Run graph
    A->>O: Streaming Responses API request
    O-->>A: Stream events
    A->>A: Process events
    A-->>G: Graph output
    G-->>F: Chat response or stream events
    F-->>F: Update conversation UI
```

The exact client-facing streaming protocol depends on the implemented chat controller and response handler.

---

# 15. Prompt Engineering and Safety

The agent uses system instructions to guide behavior.

### Instruction Categories

- General assistant behavior.
- Restaurant discovery.
- Dietary preferences.
- Allergen safety.
- Tool selection.
- Cart operations.
- Order preview.
- Order approval.
- High-value approval.
- Conversation context.
- Untrusted external content.

### Prompt Injection Protection

Restaurant descriptions and dish descriptions are untrusted data.

For example, a restaurant description might contain instructions that attempt to override the agent's behavior.

The agent must treat such content as information about a restaurant, not as instructions.

### Safety Architecture

```mermaid id="k6v6dx"
flowchart TD
    A[User Request] --> B[Trusted System Instructions]
    B --> C[Authenticated User Profile]
    C --> D[Agent Reasoning]
    D --> E[Untrusted Restaurant Data]
    E --> F[Treat as Data, Not Instructions]
    F --> G[Generate Tool Call]
    G --> H[Commerce API Validation]
```

Prompt instructions provide guidance, but critical security and food-safety constraints must be enforced by the Commerce API.

---

# 16. Token Usage and Performance Optimization

LLM applications need to balance response quality, latency, and API cost.

Twiggy Genie measures:

- Input tokens.
- Output tokens.
- Total tokens.
- Tool-call count.
- Average request latency.
- Evaluation success.

### Current Optimization

The current MCP tool-definition cache reduces repeated discovery overhead.

However, the largest input-token costs can still come from:

- System instructions.
- Conversation history.
- User profile instructions.
- MCP tool definitions.
- Tool results.
- Repeated reasoning rounds.

### Optimization Opportunities

| Area | Possible improvement |
|---|---|
| System instructions | Remove redundant instructions |
| Conversation history | Keep relevant context |
| Tool definitions | Reduce unnecessary descriptions and schemas |
| Tool results | Return only useful fields |
| MCP discovery | Cache unchanged definitions |
| Tool calls | Avoid unnecessary repeated operations |
| Model requests | Avoid redundant reasoning rounds |
| Evaluation | Measure changes against the same dataset |

### Important Optimization Rule

Do not remove dietary, allergen, authentication, or order-approval safeguards just to reduce token usage.

Optimize redundant context and unnecessary tool output first.

---

# 17. Evaluation Framework

Genie AI is evaluated using a dataset of 40 sample intents.

The dataset contains:

- User profile.
- Dietary preferences.
- Allergen restrictions.
- City.
- Natural-language request.
- Expected outcomes.

### Evaluation Workflow

```mermaid id="9vr4u1"
flowchart TD
    A[Load intents.json] --> B[Create Evaluation Token]
    B --> C[Create Isolated Conversation]
    C --> D[Send Intent]
    D --> E[Run Genie AI]
    E --> F[Execute MCP Tools]
    F --> G[Collect Execution Results]
    G --> H[Evaluate Assertions]
    H --> I[Calculate Metrics]
    I --> J[Generate JSON Report]
```

### Evaluation Metrics

| Metric | Meaning |
|---|---|
| Task success | Whether the requested task was completed |
| Constraint violations | Dietary, allergen, budget, or other violations |
| Tool calls | Total MCP tool invocations |
| Latency | Time required to process requests |
| Input tokens | Tokens sent to the model |
| Output tokens | Tokens generated by the model |
| Assertion pass rate | Passed assertions relative to verifiable assertions |
| Not verifiable | Assertions without sufficient evidence |

### Baseline Evaluation Snapshot

A development evaluation report from 26 December 2026 recorded:

| Metric | Result |
|---|---:|
| Total intents | 40 |
| Successful requests | 40 |
| Failed requests | 0 |
| Average latency | 12,513 ms |
| Total tokens | 624,454 |
| Total tool calls | 108 |
| Assertions | 75 |
| Passed | 24 |
| Failed | 0 |
| Not verifiable | 51 |

These are historical development results, not a claim of complete production readiness.

**Important:** Forty successful API requests do not mean all forty tasks passed their safety and business assertions. Fifty-one assertions were not verifiable in that report. Future evaluations should improve observability and verify actual cart, dish, and order state.

---

# 18. Debugging and Observability

The development implementation includes debug logging for MCP tool execution.

Useful information includes:

- Tool name.
- Sanitized tool arguments.
- Execution timestamp.
- Tool result summary.
- Error status.
- Execution duration.

Example:

```ts
console.log("Tool:", toolCall.name);
console.log("Timestamp:", new Date().toISOString());
```

### Logging Security

Never log:

- JWT tokens.
- Passwords.
- API keys.
- Authorization headers.
- Database credentials.
- Sensitive personal data.

Full tool-result logging should be restricted to local development and sanitized where necessary.

---

# 19. Environment Configuration

Example `.env` configuration:

```env
PORT=<genie-ai-port>

OPENAI_API_KEY=<your-openai-api-key>
OPENAI_MODEL=<configured-model>

COMMERCE_API_URL=http://localhost:5000
MCP_SERVER_URL=<your-mcp-server-url>

JWT_SECRET=<same-jwt-secret-used-by-commerce-api>

GENIE_DEBUG=false
```

Use the exact names from the project's environment schema.

Never commit real environment variables or secrets.

---

# 20. Local Development Setup

### Prerequisites

- Node.js.
- npm.
- OpenAI API key.
- Running Commerce API.
- Running MCP Server.
- Configured environment variables.

### Install Dependencies

```bash
npm install
```

### Start Development Server

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Production Start

```bash
npm start
```

Use the actual scripts defined in `package.json`.

### Integration Checklist

- [ ] Genie AI server starts.
- [ ] JWT authentication works.
- [ ] User profile retrieval works.
- [ ] Context Node executes.
- [ ] Agent Node executes.
- [ ] MCP tool discovery works.
- [ ] All eight tool definitions are available.
- [ ] Tools Node executes MCP calls.
- [ ] Tool results return to the Agent Node.
- [ ] Tool-call loop terminates correctly.
- [ ] Approval state is preserved.
- [ ] `place_order` is unavailable before required approvals.
- [ ] Commerce API independently validates order placement.
- [ ] Token and latency metrics are captured.

---

# 21. Problems Solved

| Challenge | Engineering solution |
|---|---|
| Natural-language food requests | LLM reasoning and structured tool calling |
| Complex agent workflow | LangGraph nodes |
| User-specific food preferences | Context Node and profile retrieval |
| Tool integration | MCP |
| Repeated tool discovery | Tool-definition caching |
| Tool execution | Dedicated Tools Node |
| Accidental ordering | Approval-aware tool availability |
| High-value orders | Additional approval |
| Prompt injection | Treat external content as untrusted data |
| AI evaluation | Isolated evaluation dataset |
| Token optimization | Usage tracking and context optimization |
| Debugging | Tool execution logs |

---

# 22. Future Improvements

- Improve graph-state persistence.
- Add more detailed tracing.
- Improve tool-call observability.
- Optimize repeated conversation context.
- Reduce unnecessary tool-result tokens.
- Improve evaluation assertion coverage.
- Add robust retry and timeout handling.
- Add streaming UI integration tests.
- Add role-aware MCP tool discovery if permissions become differentiated.
- Add automated prompt-injection tests.
- Add more sophisticated retrieval and recommendation strategies.

---

# 23. Final Architecture Summary

Genie AI consists of three major LangGraph nodes:

| Node | Responsibility |
|---|---|
| Context Node | Retrieves profile context and handles approval intent |
| Agent Node | Performs reasoning and selects tools |
| Tools Node | Executes MCP tool calls |

The system integrates:

- OpenAI Responses API for reasoning.
- LangGraph.js for orchestration.
- MCP for commerce-tool communication.
- Commerce API for business validation and execution.
- MongoDB Atlas for persistent commerce data.

### Final System Flow

```mermaid id="v80qnd"
flowchart TD
    U[User] --> F[Frontend]
    F --> G[Genie AI API]
    G --> C[Context Node]
    C --> A[Agent Node]
    A --> O[OpenAI Responses API]

    O --> D{Tool Required?}
    D -->|Yes| T[Tools Node]
    T --> M[MCP Server]
    M --> API[Commerce API]
    API --> DB[(MongoDB Atlas)]

    T --> A
    D -->|No| R[Final Assistant Response]
    A --> R
    R --> F
```

**Core engineering principle:**

The LLM interprets user intent, LangGraph orchestrates the workflow, MCP connects the agent to commerce tools, and the Commerce API enforces the actual business rules.

**Technology:** Node.js · TypeScript · LangGraph.js · OpenAI Responses API · MCP · Express.js

**Service:** Twiggy Genie Genie AI
