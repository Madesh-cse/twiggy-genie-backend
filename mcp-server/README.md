# Twiggy Genie – MCP Server

**Model Context Protocol | Remote Food Commerce Tools**

The Twiggy Genie MCP Server exposes food-ordering capabilities through the Model Context Protocol (MCP).

It allows AI assistants such as Genie AI and other MCP-compatible clients to discover restaurants, retrieve menus, manage carts, preview orders, place approved orders, and track or cancel orders.

The MCP server acts as the integration layer between AI clients and the Commerce API.

**Core principle:** The MCP server exposes tools; the Commerce API owns and enforces business rules.

---

# 1. Overview

## Technology Stack

| Technology | Responsibility |
|---|---|
| Node.js | Runtime |
| TypeScript | Type safety |
| MCP TypeScript SDK | MCP implementation |
| Streamable HTTP | Remote MCP transport |
| Express.js | HTTP server integration, where configured |
| Zod | Input validation |
| JWT | User authentication |
| Commerce API | Business operations |

## Main Responsibilities

- Expose commerce operations as MCP tools.
- Support authenticated MCP connections.
- Accept structured tool arguments.
- Validate tool inputs.
- Forward operations to the Commerce API.
- Return structured tool results.
- Propagate errors.
- Preserve authenticated user identity.
- Support remote MCP clients through Streamable HTTP.

---

# 2. MCP Architecture

```mermaid
flowchart TB
    AI[Genie AI / External MCP Client]

    AI --> TRANSPORT[Streamable HTTP]
    TRANSPORT --> SERVER[MCP Server]

    SERVER --> AUTH[JWT Authentication]
    AUTH --> REGISTRY[Tool Registry]

    REGISTRY --> T1[search_restaurants]
    REGISTRY --> T2[get_menu]
    REGISTRY --> T3[add_to_cart]
    REGISTRY --> T4[view_cart]
    REGISTRY --> T5[preview_order]
    REGISTRY --> T6[place_order]
    REGISTRY --> T7[track_order]
    REGISTRY --> T8[cancel_order]

    T1 --> API[Commerce API]
    T2 --> API
    T3 --> API
    T4 --> API
    T5 --> API
    T6 --> API
    T7 --> API
    T8 --> API

    API --> DB[(MongoDB Atlas)]

    style SERVER fill:#fef3c7,stroke:#d97706
    style API fill:#dcfce7,stroke:#16a34a
    style DB fill:#f3e8ff,stroke:#9333ea
```

### Service Responsibilities

| Component | Responsibility |
|---|---|
| MCP Client | Discovers and invokes tools |
| MCP Transport | Carries MCP requests and responses |
| MCP Server | Registers and executes tools |
| Authentication | Identifies the requesting user |
| Tool Registry | Defines available commerce operations |
| Commerce API | Validates and executes business operations |
| MongoDB | Stores commerce data |

---

# 3. Project Structure

```text
mcp-server/
│
├── src/
│   ├── tools/
│   │   ├── restaurant.tools.ts
│   │   ├── menu.tools.ts
│   │   ├── cart.tools.ts
│   │   └── order.tools.ts
│   │
│   ├── services/
│   │   ├── commerce-api.service.ts
│   │   └── mcp.service.ts
│   │
│   ├── middleware/
│   │   └── auth.middleware.ts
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

*This is a logical reference structure. Keep the actual filenames aligned with your implementation.*

---

# 4. What Is Model Context Protocol?

Model Context Protocol (MCP) is a standardized protocol that allows AI applications to interact with external tools and data sources.

Without MCP, an AI application might need custom integration code for every external service.

With MCP, a client can:

1. Connect to an MCP server.
2. Discover available tools.
3. Read tool descriptions and input schemas.
4. Invoke tools with structured arguments.
5. Receive tool results.
6. Continue reasoning using those results.

### Traditional Integration vs MCP

```mermaid
flowchart TB
    subgraph Traditional
        A[AI Application] --> B[Custom Integration A]
        A --> C[Custom Integration B]
        A --> D[Custom Integration C]
    end

    subgraph MCP
        E[AI Application] --> F[MCP Client]
        F --> G[MCP Server]
        G --> H[Commerce API]
    end
```

MCP separates the AI client from the implementation details of individual commerce operations.

---

# 5. Transport Architecture

Twiggy Genie uses remote MCP communication through Streamable HTTP.

### Request Lifecycle

```mermaid
sequenceDiagram
    participant C as MCP Client
    participant T as HTTP Transport
    participant S as MCP Server
    participant R as Tool Registry
    participant API as Commerce API

    C->>T: MCP request
    T->>S: Deliver request
    S->>R: Resolve method or tool
    R->>API: Execute commerce operation
    API-->>R: Business result
    R-->>S: MCP result
    S-->>T: MCP response
    T-->>C: Return response
```

### Why Streamable HTTP?

- Supports remote MCP communication.
- Allows an independently deployed MCP server.
- Provides a standardized client-server interface.
- Supports integration with external MCP-capable applications.

The actual endpoint path and session behavior should be taken from the server transport configuration.

---

# 6. Authentication Architecture

Each user's commerce operations must execute under the correct authenticated identity.

The MCP server receives an authenticated user's JWT and uses it when communicating with the Commerce API.

### Authentication Flow

```mermaid
sequenceDiagram
    participant F as Frontend / Genie AI
    participant M as MCP Server
    participant A as Commerce API

    F->>M: MCP request with Bearer JWT
    M->>M: Authenticate request
    M->>M: Establish user-scoped context
    M->>A: Forward authenticated request
    A->>A: Verify JWT
    A->>A: Resolve authenticated user
    A-->>M: Business response
    M-->>F: MCP tool result
```

### Security Rules

1. Require valid authentication for protected commerce tools.
2. Forward the authenticated token securely.
3. Do not trust an LLM-generated user ID.
4. Do not expose JWT values in tool results.
5. Do not log authorization headers.
6. Validate every tool argument.
7. Enforce business rules in the Commerce API.
8. Do not allow tool arguments to bypass order approval requirements.

---

# 7. Available MCP Tools

Twiggy Genie exposes eight commerce tools.

| No. | Tool | Responsibility |
|---:|---|---|
| 1 | `search_restaurants` | Search restaurants |
| 2 | `get_menu` | Retrieve a restaurant menu |
| 3 | `add_to_cart` | Add dishes to cart |
| 4 | `view_cart` | View current cart |
| 5 | `preview_order` | Generate checkout preview |
| 6 | `place_order` | Place an approved order |
| 7 | `track_order` | Track an existing order |
| 8 | `cancel_order` | Cancel an eligible order |

## 7.1 search_restaurants

**Purpose:** Discover restaurants based on user requirements.

Possible filters include:

- City.
- Cuisine.
- Vegetarian preference.
- Minimum rating.
- Maximum price.
- Sorting.
- Pagination.

### Execution Flow

```mermaid
flowchart TD
    A[search_restaurants] --> B[Validate Input]
    B --> C[Build Commerce API Request]
    C --> D[Call Restaurant Endpoint]
    D --> E[Receive Restaurant Results]
    E --> F[Return MCP Result]
```

Example arguments:

```json
{
  "city": "Bengaluru",
  "isPureVeg": true,
  "maxPrice": 300,
  "limit": 10
}
```

## 7.2 get_menu

**Purpose:** Retrieve dishes for a selected restaurant.

The AI can use the returned menu to identify suitable dishes.

Relevant information includes:

- Dish name.
- Price.
- Food category.
- Allergen metadata.
- Spice level.
- Availability.

### Execution Flow

```mermaid
flowchart TD
    A[get_menu] --> B[Validate Restaurant ID]
    B --> C[Call Commerce API]
    C --> D[Retrieve Restaurant Menu]
    D --> E[Return Dish Information]
```

## 7.3 add_to_cart

**Purpose:** Add a selected dish to the authenticated user's cart.

Arguments typically identify:

- Restaurant.
- Dish.
- Quantity.

The Commerce API performs the actual cart operation and validates:

- Dish existence.
- Dish availability.
- Restaurant consistency.
- Dietary compatibility.
- Allergen restrictions.
- Cart totals.

### Execution Flow

```mermaid
flowchart TD
    A[add_to_cart] --> B[Validate Arguments]
    B --> C[Forward Authenticated Request]
    C --> D[Commerce API Validation]
    D --> E{Valid?}
    E -->|No| F[Return Error]
    E -->|Yes| G[Update Cart]
    G --> H[Return Updated Cart]
```

## 7.4 view_cart

**Purpose:** Retrieve the authenticated user's current cart.

The result can include:

- Restaurant information.
- Selected dishes.
- Quantities.
- Subtotal.
- Total item count.

The cart is retrieved from the Commerce API, not generated from conversation history.

## 7.5 preview_order

**Purpose:** Generate a checkout preview before placing an order.

The preview allows the user to review:

- Selected restaurant.
- Dishes and quantities.
- Pricing.
- Delivery information.
- Estimated delivery time.
- Confirmation requirements.
- High-value approval requirements.

### Execution Flow

```mermaid
flowchart TD
    A[preview_order] --> B[Call Commerce API]
    B --> C[Validate Cart]
    C --> D[Calculate Order Details]
    D --> E[Generate Confirmation]
    E --> F[Return Preview]
    F --> G[AI Presents Details to User]
```

## 7.6 place_order

**Purpose:** Submit an approved order.

This is a sensitive operation.

The MCP server must not treat a tool call generated by the model as sufficient user authorization.

The Commerce API independently validates the confirmation and approval state.

### Execution Flow

```mermaid
sequenceDiagram
    participant U as User
    participant AI as Genie AI
    participant MCP as MCP Server
    participant API as Commerce API

    U->>AI: Request food order
    AI->>MCP: preview_order
    MCP->>API: Generate preview
    API-->>MCP: Preview and confirmation
    MCP-->>AI: Preview result
    AI-->>U: Show order details
    U->>AI: Explicit approval
    AI->>AI: Validate approval state
    AI->>MCP: place_order becomes available
    MCP->>API: Place approved order
    API->>API: Validate confirmation and approvals
    API-->>MCP: Order result
    MCP-->>AI: Order result
    AI-->>U: Order confirmation
```

### Approval Requirements

- Standard approval is required.
- Orders exceeding ₹2,000 require additional approval.
- Confirmation must be valid and unused.
- Confirmation must not be expired.
- The Commerce API must verify authenticated ownership.

The Genie AI agent filters `place_order` from the available OpenAI tools until the required approval conditions are met. The Commerce API remains the final enforcement boundary.

## 7.7 track_order

**Purpose:** Retrieve the status of an existing order.

Example order lifecycle:

```text
PLACED
  ↓
CONFIRMED
  ↓
PREPARING
  ↓
OUT_FOR_DELIVERY
  ↓
DELIVERED
```

The tool retrieves order information from the Commerce API.

## 7.8 cancel_order

**Purpose:** Cancel an order when cancellation is permitted.

The Commerce API validates:

- Authenticated ownership.
- Order existence.
- Current order status.
- Cancellation eligibility.

`CANCELLED` is a terminal status.

---

# 8. Complete MCP Tool Architecture

```mermaid
flowchart TB
    AI[Genie AI Agent]

    AI --> MCP[MCP Client]
    MCP --> SERVER[MCP Server]

    SERVER --> AUTH[Authentication]
    AUTH --> REG[Tool Registry]

    REG --> SEARCH[search_restaurants]
    REG --> MENU[get_menu]
    REG --> ADD[add_to_cart]
    REG --> VIEW[view_cart]
    REG --> PREVIEW[preview_order]
    REG --> PLACE[place_order]
    REG --> TRACK[track_order]
    REG --> CANCEL[cancel_order]

    SEARCH --> API[Commerce API]
    MENU --> API
    ADD --> API
    VIEW --> API
    PREVIEW --> API
    PLACE --> API
    TRACK --> API
    CANCEL --> API

    API --> DB[(MongoDB Atlas)]
```

---

# 9. Tool Discovery

Before calling a tool, an MCP client needs to discover the available tool definitions.

Tool discovery provides:

- Tool names.
- Tool descriptions.
- Input schemas.
- Available capabilities.

### Discovery Workflow

```mermaid
sequenceDiagram
    participant C as MCP Client
    participant S as MCP Server

    C->>S: listTools()
    S->>S: Read registered tools
    S-->>C: Tool definitions
    C->>C: Convert definitions for AI model
    C->>C: Make tools available to agent
```

The Genie AI service discovers these definitions and converts them into OpenAI Responses API tool definitions.

---

# 10. Tool Execution and Error Handling

Every tool call follows a structured execution process.

### Execution Steps

1. Receive the tool call.
2. Identify the tool name.
3. Validate its arguments.
4. Execute the corresponding Commerce API request.
5. Capture the API result.
6. Handle errors.
7. Return the MCP tool result.

### Error Handling

```mermaid
flowchart TD
    A[Receive Tool Call] --> B[Validate Tool Name]
    B --> C{Known Tool?}
    C -->|No| D[Unknown Tool Error]
    C -->|Yes| E[Validate Arguments]
    E --> F{Valid?}
    F -->|No| G[Input Validation Error]
    F -->|Yes| H[Call Commerce API]
    H --> I{API Success?}
    I -->|No| J[Return Tool Error]
    I -->|Yes| K[Return Structured Result]
```

Errors should provide enough information for the AI agent to recover without exposing:

- Authentication secrets.
- Database credentials.
- Internal stack traces.
- Private user information.
- Sensitive implementation details.

---

# 11. Integration with Genie AI

The MCP server is consumed by the Genie AI service.

The integration has two major operations:

1. Tool discovery.
2. Tool execution.

### Genie AI Integration

```mermaid
sequenceDiagram
    participant A as Agent Node
    participant S as MCP Client Service
    participant M as MCP Server
    participant T as Tools Node
    participant C as Commerce API

    A->>S: listMcpTools(token)
    S->>M: Discover available tools
    M-->>S: Tool definitions
    S-->>A: MCP tool definitions
    A->>A: Convert tools for OpenAI

    A->>T: Execute selected tool
    T->>M: callTool()
    M->>C: Authenticated API request
    C-->>M: API result
    M-->>T: MCP result
    T-->>A: Tool execution result
```

### Tool Definition Cache

The Genie AI service maintains an in-memory cache of MCP tool definitions.

Current configuration:

| Setting | Value |
|---|---|
| TTL | 5 minutes |
| Storage | In-memory |
| Concurrent discovery | Deduplicated |
| Invalidation | `clearMcpToolCache()` |

This avoids repeatedly discovering unchanged tool definitions.

It does not remove the cost of sending tool definitions to the LLM on each model request.

The cache can be shared across users only while their tool permissions are identical.

---

# 12. Security Architecture

MCP is an integration protocol, not a replacement for business-layer authorization.

### Security Controls

| Area | Control |
|---|---|
| Authentication | JWT |
| User identity | Verified token identity |
| Tool inputs | Schema validation |
| Business rules | Commerce API |
| Dietary restrictions | Backend validation |
| Allergen restrictions | Backend validation |
| Order placement | Confirmation and approval |
| High-value orders | Additional approval |
| Secrets | Environment variables |
| Logs | No tokens or credentials |

### Security Principle

```text
LLM Tool Call
     ↓
MCP Input Validation
     ↓
Authenticated Commerce API
     ↓
Business Rule Validation
     ↓
Database Operation
```

Never rely only on the AI model to enforce payment, ordering, dietary, or authorization restrictions.

---

# 13. Environment Configuration

Example environment configuration:

```env
PORT=<mcp-server-port>

COMMERCE_API_URL=http://localhost:5000

JWT_SECRET=<your-jwt-secret>
NODE_ENV=development
```

Use the actual variable names from the current environment schema.

The JWT secret must match the Commerce API configuration when both services verify the same tokens.

Never commit `.env` files or real credentials.

---

# 14. Local Development Setup

### Prerequisites

- Node.js.
- npm.
- Commerce API running.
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

Use the commands configured in the actual `package.json` if they differ.

### Local Integration Checklist

- [ ] MCP server starts successfully.
- [ ] Streamable HTTP transport is available.
- [ ] Authentication works.
- [ ] `listTools()` returns all eight tools.
- [ ] `search_restaurants` works.
- [ ] `get_menu` works.
- [ ] `add_to_cart` works.
- [ ] `view_cart` works.
- [ ] `preview_order` works.
- [ ] `place_order` enforces approval.
- [ ] `track_order` works.
- [ ] `cancel_order` validates eligibility.
- [ ] Invalid tool arguments return errors.
- [ ] One user's token cannot access another user's cart or orders.

---

# 15. Deployment Architecture

```mermaid
flowchart TB
    USER[AI Clients / Users]

    USER --> G[Genie AI Service]
    USER --> MCP[MCP Server]

    G --> MCP
    MCP --> API[Commerce API]
    API --> DB[(MongoDB Atlas)]

    style MCP fill:#fef3c7,stroke:#d97706
    style API fill:#dcfce7,stroke:#16a34a
    style DB fill:#f3e8ff,stroke:#9333ea
```

Suggested deployment:

| Service | Platform |
|---|---|
| MCP Server | Render |
| Commerce API | Render |
| Genie AI | Render |
| Database | MongoDB Atlas |

Production requirements:

- HTTPS for remote MCP connections.
- Secure authentication.
- Correct CORS and origin configuration where applicable.
- Environment-based secrets.
- Request timeouts.
- Structured logs.
- Health monitoring.
- Graceful shutdown.
- Rate limiting and abuse protection.

---

# 16. Problems Solved

| Challenge | Solution |
|---|---|
| AI needs access to commerce functionality | MCP tools |
| Different AI clients need a common interface | Model Context Protocol |
| Remote AI-to-tool communication | Streamable HTTP |
| Unauthorized commerce requests | JWT authentication |
| Invalid tool arguments | Input schema validation |
| Business logic duplicated in AI | Commerce API as source of truth |
| Accidental order placement | Approval-gated tool availability and API validation |
| High-value orders | Additional approval requirement |
| Tool execution failures | Structured MCP error handling |
| Repeated tool discovery | Genie AI tool-definition caching |

---

# 17. Future Improvements

- Add detailed MCP integration tests.
- Add tool execution tracing.
- Add request correlation IDs.
- Improve structured error codes.
- Add rate limiting.
- Add per-user and per-role tool permissions if required.
- Add tool versioning.
- Improve observability and latency metrics.
- Add automated security testing.
- Add more commerce tools when new capabilities are implemented.

---

# 18. Final Summary

The Twiggy Genie MCP Server provides a standardized interface between AI assistants and the Commerce API.

It exposes eight commerce tools for restaurant discovery, menu retrieval, cart management, checkout, order placement, tracking, and cancellation.

Its architecture separates:

- AI reasoning.
- Tool communication.
- Authentication.
- Business logic.
- Database operations.

**Core engineering principle:**

MCP makes commerce functionality accessible to AI assistants, while the Commerce API remains responsible for enforcing security and business rules.

**Technology:** Node.js · TypeScript · MCP SDK · Streamable HTTP · JWT · Zod

**Service:** Twiggy Genie MCP Server
