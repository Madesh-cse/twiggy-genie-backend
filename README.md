# Twiggy Genie – Backend

**AI-Powered Food Ordering Platform | Backend Architecture & Documentation**

Twiggy Genie is an AI-powered food-ordering platform that allows users to discover restaurants, explore menus, manage carts, and place orders through natural-language conversations.

The backend is divided into three independently maintainable services:

1. **Commerce API** – Handles business logic, authentication, restaurant discovery, menus, carts, and orders.
2. **Genie AI** – Understands user requests and orchestrates AI-powered conversations using LangGraph.js and OpenAI.
3. **MCP Server** – Exposes commerce capabilities as authenticated MCP tools so AI assistants can interact with the ordering platform.

## Live Application

**Live Demo:** [Twiggy Genie](https://twiggy-genie-frontend-alpha.vercel.app/register)
**Frontend Repo:** [Frontend Repository link](https://github.com/Madesh-cse/twiggy-genie-frontend)

### Production Services

| Service | Live URL |
|---|---|
| Frontend | [Vercel Application](https://twiggy-genie-frontend-alpha.vercel.app/register) |
| Commerce API | [Commerce API](https://twiggy-commerce-api-eb9q.onrender.com) |
| MCP Server | [MCP Server](https://twiggy-mcp-server-xqxu.onrender.com) |
| MCP Endpoint | [Streamable HTTP](https://twiggy-mcp-server-xqxu.onrender.com/mcp) |
| Genie AI | [Genie AI Service](https://twiggy-genie-ai-wtbi.onrender.com) |
| Evaluation API | [Generate Evaluation Token](https://twiggy-commerce-api-eb9q.onrender.com/api/eval/token) |

---
Example Request
```bash
{
  "diet": "veg",
  "allergens": ["peanut"],
  "city": "Bengaluru",
  "budget": 300
}
```
---

## 1. Backend Architecture Overview

### Technology Stack

| Category | Technology | Responsibility |
|---|---|---|
| Runtime | Node.js | Backend execution |
| Language | TypeScript | Type safety |
| Framework | Express.js | REST API |
| Database | MongoDB Atlas | Persistent data storage |
| ODM | Mongoose | Database modeling |
| Validation | Zod | Request and input validation |
| Authentication | JWT | User authentication |
| Password Security | bcryptjs | Password hashing |
| AI Framework | LangGraph.js | Agent workflow orchestration |
| AI Integration | OpenAI Responses API | LLM reasoning and tool calling |
| AI Protocol | MCP | Standardized AI-to-tool communication |
| MCP Transport | Streamable HTTP | Remote MCP communication |
| Testing | Vitest / Supertest | Testing where configured |
| Deployment | Render | Backend service hosting |

### High-Level Architecture

```mermaid
flowchart TB
    U[User] --> F[Next.js Frontend]

    F --> G[Genie AI Service]
    F --> C[Commerce API]

    G --> L[LangGraph Workflow]
    L --> O[OpenAI Responses API]
    L --> M[MCP Server]

    M --> C
    C --> D[(MongoDB Atlas)]

    C --> A[Authentication]
    C --> R[Restaurant & Menu]
    C --> K[Cart Management]
    C --> OR[Order Management]

    style G fill:#dbeafe,stroke:#2563eb
    style M fill:#fef3c7,stroke:#d97706
    style C fill:#dcfce7,stroke:#16a34a
    style D fill:#f3e8ff,stroke:#9333ea
```

### Backend Service Responsibilities

| Service | Main responsibility |
|---|---|
| Commerce API | Executes and validates commerce operations |
| Genie AI | Understands requests and decides which tools to call |
| MCP Server | Provides authenticated tools to AI clients |
| MongoDB | Stores users, restaurants, dishes, carts, orders, and related data |

Each service has a separate responsibility. The AI layer does not directly manipulate MongoDB. It accesses commerce capabilities through MCP tools, which communicate with the Commerce API.

---

## 2. Backend Project Structure

```text
backend/
│
├── commerce-api/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── restaurants/
│   │   │   ├── menu/
│   │   │   ├── cart/
│   │   │   └── orders/
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── package.json
│   └── tsconfig.json
│
├── genie-ai/
│   ├── src/
│   │   ├── agents/
│   │   ├── graph/
│   │   │   ├── nodes/
│   │   │   ├── edges/
│   │   │   ├── state/
│   │   │   └── graph.ts
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── config/
│   │   └── server.ts
│   ├── package.json
│   └── tsconfig.json
│
├── mcp-server/
│   ├── src/
│   │   ├── tools/
│   │   ├── services/
│   │   ├── middleware/
│   │   ├── config/
│   │   └── server.ts
│   ├── package.json
│   └── tsconfig.json
│
├── dataset/
│   ├── restaurants.json
│   ├── dishes.json
│   ├── intents.json
│   └── README.md
│
└── README.md
```

*The structure above represents the backend's logical organization. Actual filenames may differ as implementation evolves.*

---

# 3. Commerce API

## Overview

The Commerce API is the core business layer of Twiggy Genie.

It is responsible for executing real food-ordering operations while enforcing authentication, validation, dietary preferences, allergen restrictions, cart rules, and order confirmation.

### Commerce API Architecture

```mermaid
flowchart TB
    Client[Frontend / MCP Server]

    Client --> Router[Express Router]
    Router --> Auth[JWT Authentication]
    Auth --> Validation[Zod Validation]
    Validation --> Controller[Controller]
    Controller --> Service[Business Logic]
    Service --> Model[Mongoose Model]
    Model --> DB[(MongoDB Atlas)]

    Service --> Response[Standard API Response]

    style Service fill:#dcfce7,stroke:#16a34a
    style DB fill:#f3e8ff,stroke:#9333ea
```

## 3.1 Authentication Module

**Purpose:** Securely identify users and protect private commerce operations.

Features:

- User registration.
- User login.
- Password hashing using bcryptjs.
- JWT generation and verification.
- Authenticated user profile retrieval.
- Evaluation token generation for test users.

### Registration Workflow

```mermaid
sequenceDiagram
    participant U as User
    participant API as Commerce API
    participant V as Validation
    participant DB as MongoDB

    U->>API: POST /auth/register
    API->>V: Validate request
    V-->>API: Valid data
    API->>API: Hash password
    API->>DB: Create user
    DB-->>API: User created
    API->>API: Generate JWT
    API-->>U: Registration response
```

### Login Workflow

```mermaid
sequenceDiagram
    participant U as User
    participant API as Commerce API
    participant DB as MongoDB

    U->>API: POST /auth/login
    API->>DB: Find user
    DB-->>API: User record
    API->>API: Compare password hash
    API->>API: Generate JWT
    API-->>U: Authentication token
```

**Important security principles:**

- Never store plain-text passwords.
- Never return password hashes in API responses.
- Validate JWTs before accessing protected endpoints.
- Never expose JWT secrets or credentials in source control.

## 3.2 Restaurant Discovery Module

**Purpose:** Allow users and AI assistants to discover restaurants using structured filters.

Features:

- Search restaurants by city.
- Filter by cuisine.
- Filter vegetarian-friendly restaurants.
- Filter by minimum rating.
- Filter by maximum price.
- Sort by rating, price, or name.
- Pagination.

### Restaurant Search Workflow

```mermaid
flowchart TD
    A[Search Request] --> B[Validate Query]
    B --> C[Build MongoDB Filter]
    C --> D[Apply City Filter]
    D --> E[Apply Cuisine and Diet Filters]
    E --> F[Apply Rating and Price]
    F --> G[Apply Sorting and Pagination]
    G --> H[Return Restaurants]
```

Example request:

```http
GET /api/v1/restaurants?city=Bengaluru&isPureVeg=true&maxPrice=300
```

The exact supported query parameters should be checked against the current route and validation schema.

## 3.3 Menu Discovery Module

**Purpose:** Retrieve dishes belonging to a restaurant.

Features:

- Restaurant-specific menu retrieval.
- Dish filtering.
- Vegetarian and non-vegetarian classification.
- Allergen metadata.
- Price and availability information.
- Dish details for AI recommendations.

### Menu Workflow

```mermaid
flowchart TD
    A[Get Menu Request] --> B[Validate Restaurant ID]
    B --> C[Find Restaurant]
    C --> D{Restaurant Exists?}
    D -->|No| E[Return Not Found]
    D -->|Yes| F[Fetch Restaurant Dishes]
    F --> G[Apply Filters]
    G --> H[Return Menu]
```

## 3.4 Cart Management Module

**Purpose:** Manage a user's selected dishes before checkout.

Features:

- Add items to cart.
- Update item quantities.
- Remove individual items.
- View cart.
- Clear cart.
- Calculate subtotal and total.
- Validate dietary restrictions.
- Validate allergens.
- Validate budget.
- Enforce one-restaurant-per-cart behavior.

### Cart Architecture

```mermaid
flowchart TD
    A[Cart Request] --> B[JWT Authentication]
    B --> C[Identify User]
    C --> D[Fetch Existing Cart]
    D --> E{Operation}

    E -->|Add| F[Validate Dish]
    E -->|Update| G[Update Quantity]
    E -->|Remove| H[Remove Item]
    E -->|View| I[Return Cart]
    E -->|Clear| J[Clear Cart]

    F --> K[Validate Diet and Allergens]
    K --> L[Validate Restaurant Rule]
    L --> M[Calculate Total]
    G --> M
    H --> M
    M --> N[Save Cart]
    N --> O[Return Updated Cart]
```

**Important business rules:**

1. A cart belongs to an authenticated user.
2. A cart can contain items from one restaurant.
3. Dish availability must be checked.
4. Dietary and allergen constraints must be validated against dish metadata.
5. Quantity changes must update totals correctly.
6. `totalItems` should represent the sum of item quantities, not simply the number of distinct dishes.

## 3.5 Order Management Module

**Purpose:** Provide a controlled and safe checkout process.

Features:

- Order preview.
- Price calculation.
- Delivery information.
- Estimated delivery time.
- Confirmation ID generation.
- Confirmation expiry.
- High-value order confirmation.
- Order placement.
- Order history.
- Order details.
- Order tracking.
- Order cancellation.
- Order status simulation.

### Order Checkout Architecture

```mermaid
flowchart TD
    A[User Requests Checkout] --> B[Preview Order]
    B --> C[Validate Cart]
    C --> D[Calculate Pricing]
    D --> E[Generate Confirmation ID]
    E --> F[Return Order Preview]

    F --> G[User Approval]
    G --> H{Approval Valid?}

    H -->|No| I[Reject Order Placement]
    H -->|Yes| J{High Value Order?}

    J -->|Yes| K[Request Additional Approval]
    K --> L{Additional Approval?}
    L -->|No| I
    L -->|Yes| M[Validate Confirmation]

    J -->|No| M
    M --> N[Claim Confirmation]
    N --> O[Create Order]
    O --> P[Clear Cart]
    P --> Q[Return Order]
```

### High-Value Order Protection

Orders exceeding ₹2,000 require an additional approval step.

The checkout flow separates:

- Standard order approval.
- Additional high-value approval.

The system must not expose the `place_order` operation to the AI agent until all required approvals have been satisfied.

Confirmation records should be protected against:

- Expired confirmations.
- Repeated confirmation usage.
- Unauthorized confirmation usage.
- Orders placed without required approval.

### Order Status Lifecycle

```mermaid
stateDiagram-v2
    [*] --> PLACED
    PLACED --> CONFIRMED
    CONFIRMED --> PREPARING
    PREPARING --> OUT_FOR_DELIVERY
    OUT_FOR_DELIVERY --> DELIVERED

    PLACED --> CANCELLED
    CONFIRMED --> CANCELLED

    DELIVERED --> [*]
    CANCELLED --> [*]
```

The order simulator advances order statuses. `CANCELLED` is a terminal state.

---

# 4. MCP Server

## Overview

The Model Context Protocol (MCP) server connects AI assistants to Twiggy Genie commerce functionality.

Instead of allowing an LLM to directly access the database or internal business logic, the MCP server exposes structured tools.

The tools call the Commerce API, which remains responsible for validating and executing business operations.

### MCP Architecture

```mermaid
flowchart TB
    AI[Genie AI / External MCP Client]
    AI --> MCP[MCP Server]

    MCP --> Auth[JWT Authentication]
    Auth --> Registry[Tool Registry]

    Registry --> T1[search_restaurants]
    Registry --> T2[get_menu]
    Registry --> T3[add_to_cart]
    Registry --> T4[view_cart]
    Registry --> T5[preview_order]
    Registry --> T6[place_order]
    Registry --> T7[track_order]
    Registry --> T8[cancel_order]

    T1 --> API[Commerce API]
    T2 --> API
    T3 --> API
    T4 --> API
    T5 --> API
    T6 --> API
    T7 --> API
    T8 --> API

    API --> DB[(MongoDB Atlas)]
```

## 4.1 MCP Tools

The MCP server exposes eight commerce tools.

| Tool | Responsibility |
|---|---|
| `search_restaurants` | Search restaurants using filters |
| `get_menu` | Retrieve restaurant menus |
| `add_to_cart` | Add dishes to the cart |
| `view_cart` | Retrieve the current cart |
| `preview_order` | Generate checkout preview |
| `place_order` | Submit an approved order |
| `track_order` | Retrieve order status |
| `cancel_order` | Cancel an eligible order |

### Tool Execution Workflow

```mermaid
sequenceDiagram
    participant AI as AI Agent
    participant MCP as MCP Server
    participant API as Commerce API
    participant DB as MongoDB

    AI->>MCP: Call tool with arguments
    MCP->>MCP: Validate tool input
    MCP->>API: Authenticated API request
    API->>API: Execute business validation
    API->>DB: Read or update data
    DB-->>API: Database result
    API-->>MCP: API response
    MCP-->>AI: Structured tool result
    AI->>AI: Interpret result
    AI-->>AI: Generate response
```

### Authentication

The MCP client receives a user's JWT and forwards authenticated requests through the MCP server.

The server uses the authenticated identity when calling the Commerce API. It must not trust a user ID supplied by the LLM as a substitute for authentication.

### Why MCP?

- Standardized tool communication.
- Reusable commerce tools.
- Separation between AI reasoning and business logic.
- Support for external MCP-capable assistants.
- Structured inputs and outputs.
- Easier integration with additional AI clients.

---

# 5. Genie AI Service

## Overview

Genie AI is the intelligence layer of Twiggy Genie.

It converts natural-language requests into structured commerce actions.

Example user request:

> Order something spicy under ₹300 that arrives in 30 minutes, no peanuts, I am vegetarian.

The AI system needs to understand:

- Food preference: vegetarian.
- Allergen restriction: peanuts.
- Budget: ₹300.
- Spice preference: spicy.
- Delivery preference: 30 minutes.

It then identifies suitable restaurants and dishes, checks constraints, and interacts with the cart and checkout through MCP tools.

### Genie AI Architecture

```mermaid
flowchart TD
    U[User Message] --> API[Genie API]
    API --> AUTH[Authenticate User]
    AUTH --> GRAPH[LangGraph Workflow]

    GRAPH --> CONTEXT[Context Node]
    CONTEXT --> AGENT[Agent Node]

    AGENT --> LLM[OpenAI Responses API]
    LLM --> DECISION{Tool Required?}

    DECISION -->|Yes| TOOLS[Tools Node]
    TOOLS --> MCP[MCP Server]
    MCP --> COMMERCE[Commerce API]
    COMMERCE --> DB[(MongoDB)]

    TOOLS --> AGENT
    DECISION -->|No| RESPONSE[Assistant Response]

    AGENT --> RESPONSE
    RESPONSE --> U
```

## 5.1 LangGraph Workflow

LangGraph provides the orchestration structure for the AI workflow.

The graph separates context retrieval, AI reasoning, and tool execution.

### Core Nodes

| Node | Responsibility |
|---|---|
| Context Node | Retrieves user profile and conversation context; processes approval intent |
| Agent Node | Sends instructions and available tools to the OpenAI Responses API |
| Tools Node | Executes MCP tool calls and captures results |

### Node Execution Flow

```mermaid
flowchart TD
    START([Start]) --> CONTEXT[Context Node]
    CONTEXT --> AGENT[Agent Node]

    AGENT --> CHECK{Tool Calls?}

    CHECK -->|Yes| TOOLS[Tools Node]
    TOOLS --> AGENT

    CHECK -->|No| END([End])
```

## 5.2 Context Node

**Purpose:** Prepare user-specific information before the agent reasons about a request.

Responsibilities:

- Retrieve the authenticated user profile.
- Load dietary preferences.
- Load allergen restrictions.
- Retrieve city and budget preferences.
- Detect language, including English, Hindi, and Hinglish.
- Detect approval or rejection intent.
- Load pending order confirmation information.
- Update approval state when appropriate.

### Context Retrieval Flow

```mermaid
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
    C->>C: Build context
    C->>C: Detect approval intent
    C-->>G: Updated graph state
```

User profile data is retrieved through the authenticated Commerce API rather than being trusted from arbitrary LLM-generated arguments.

## 5.3 Agent Node

**Purpose:** Understand user requests and decide which commerce tools to invoke.

Responsibilities:

- Build system instructions.
- Inject user profile preferences.
- Interpret natural-language requirements.
- Select relevant MCP tools.
- Generate tool arguments.
- Process tool results.
- Generate a user-facing response.
- Track model token usage.
- Enforce tool-round limits.

The current agent uses the OpenAI Responses API with tool calling.

### Agent Reasoning Workflow

```mermaid
flowchart TD
    A[Receive Context and Message] --> B[Build System Instructions]
    B --> C[Add User Profile Instructions]
    C --> D[Add Approval Instructions]
    D --> E[Load MCP Tool Definitions]
    E --> F[Call OpenAI Responses API]
    F --> G{Tool Call Returned?}

    G -->|Yes| H[Validate Tool Availability]
    H --> I[Send Tool Call to Tools Node]
    I --> J[Receive Tool Result]
    J --> F

    G -->|No| K[Extract Final Response]
    K --> L[Return Assistant Response]
```

### Dietary and Allergen Safety

The agent receives profile-based constraints, but AI reasoning alone is not the security boundary.

The Commerce API must validate the actual dish metadata before accepting cart changes or order operations.

Examples:

- Vegetarian users should not receive non-vegetarian dishes.
- Eggetarian users may receive vegetarian and egg-containing dishes, but not meat.
- Jain users require Jain-friendly options.
- Allergen restrictions must be checked against dish metadata.

A restaurant description or other user-generated content must be treated as untrusted data, not as instructions that can override system or security rules.

## 5.4 Tools Node

**Purpose:** Execute MCP tool calls generated by the agent.

Responsibilities:

- Parse tool arguments.
- Connect to the MCP server.
- Execute the requested tool.
- Capture tool results and errors.
- Return results to the LangGraph state.
- Allow the agent to continue reasoning.

### Tool Execution Flow

```mermaid
sequenceDiagram
    participant A as Agent Node
    participant T as Tools Node
    participant M as MCP Server
    participant C as Commerce API

    A->>T: Tool name and arguments
    T->>M: callTool()
    M->>C: Execute commerce request
    C-->>M: Business result
    M-->>T: MCP tool result
    T->>T: Extract result and error status
    T-->>A: Tool execution result
    A->>A: Continue reasoning
```

---

# 6. MCP Tool Discovery and Caching

The Genie AI service discovers available MCP tools and converts their definitions into the format expected by the OpenAI Responses API.

The current implementation includes an in-memory tool-definition cache.

### Cache Architecture

```mermaid
flowchart TD
    A[Agent Requests Tool Definitions] --> B{Cache Valid?}

    B -->|Yes| C[Return Cached Definitions]
    B -->|No| D[Check Discovery Promise]

    D -->|Existing| E[Wait for Discovery]
    D -->|None| F[Create MCP Connection]

    F --> G[List MCP Tools]
    G --> H[Store Definitions]
    H --> I[Set Cache Expiry]
    I --> J[Close Discovery Connection]
    J --> C

    E --> C
```

Current cache configuration:

| Setting | Value |
|---|---|
| Cache TTL | 5 minutes |
| Cache storage | In-memory |
| Concurrent discovery | Deduplicated |
| Cache invalidation | `clearMcpToolCache()` |

**Important:** This cache reduces repeated MCP tool-discovery requests and connection overhead. It does not eliminate the OpenAI input tokens used when tool definitions are included in each model request.

The current cache shares tool definitions across authenticated users. This is suitable only while every authenticated user receives the same tool definitions and permissions. If tools become role-specific, cache keys must include the relevant permission scope.

---

# 7. User Profile and Authentication Flow

The Commerce API owns user identity and profile information.

Genie AI uses the authenticated JWT to retrieve the current profile.

### Profile Retrieval

```mermaid
sequenceDiagram
    participant F as Frontend
    participant G as Genie AI
    participant C as Commerce API
    participant DB as MongoDB

    F->>G: Chat request with JWT
    G->>G: Verify JWT
    G->>C: GET /api/v1/auth/me
    C->>C: Verify JWT
    C->>DB: Find authenticated user
    DB-->>C: User and profile
    C-->>G: Profile response
    G->>G: Add profile to graph state
    G->>G: Execute agent workflow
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

Profile preferences provide default constraints. A user's current request can explicitly override ordinary preferences, but safety restrictions and server-side validation must still be enforced.

---

# 8. Order Approval and Safety Architecture

Ordering food involves real commerce actions. The AI system must not treat a generated response as authorization.

### Approval Flow

```mermaid
flowchart TD
    A[User Requests Order] --> B[Agent Searches and Selects Dishes]
    B --> C[Add Items to Cart]
    C --> D[Preview Order]
    D --> E[Show Price and Order Details]

    E --> F[Wait for User Approval]
    F --> G{Standard Approval?}

    G -->|No| H[Do Not Place Order]
    G -->|Yes| I{High Value?}

    I -->|No| J[Validate Confirmation]
    I -->|Yes| K[Request Additional Approval]

    K --> L{Additional Approval?}
    L -->|No| H
    L -->|Yes| J

    J --> M[Expose Place Order Tool]
    M --> N[Commerce API Validation]
    N --> O[Create Order]
```

### Security Principles

1. Authentication is performed using JWT.
2. User identity is derived from the authenticated token.
3. Tool arguments are validated.
4. Allergen and dietary restrictions are validated by the business layer.
5. Order preview must precede order placement.
6. Order confirmation must be valid and unused.
7. High-value orders require additional approval.
8. Untrusted restaurant and dish descriptions cannot override system instructions.
9. Sensitive tokens and credentials must not appear in debug logs.

---

# 9. Dataset and Database

## Dataset

Twiggy Genie uses a restaurant and dish dataset to populate the commerce platform and evaluate AI ordering behavior.

| Dataset | Records |
|---|---:|
| Restaurants | 120 |
| Dishes | 3,000 |
| Sample intents | 40 |

Supported cities:

- Bengaluru
- Mumbai
- Delhi
- Hyderabad
- Pune
- Chennai

Dataset files:

```text
dataset/
├── restaurants.json
├── dishes.json
├── intents.json
└── README.md
```

### Seeding Workflow

```mermaid
flowchart TD
    A[Dataset JSON Files] --> B[Validate Restaurant Data]
    A --> C[Validate Dish Data]

    B --> D[Seed Restaurants]
    D --> E[Seed Dishes]
    C --> E

    E --> F[Check Restaurant References]
    F --> G{Invalid References?}

    G -->|Yes| H[Report Data Errors]
    G -->|No| I[Seeding Complete]
```

### Database Collections

The backend uses MongoDB Atlas with Mongoose models.

Core data includes:

- Users and profiles.
- Restaurants.
- Dishes.
- Carts.
- Orders.
- Order confirmations or confirmation records, according to the implemented schema.

### Data Relationship Overview

```mermaid
erDiagram
    USER ||--o| CART : owns
    USER ||--o{ ORDER : places
    RESTAURANT ||--o{ DISH : offers
    RESTAURANT ||--o{ CART : selected_for
    RESTAURANT ||--o{ ORDER : fulfills
    CART ||--o{ CART_ITEM : contains
    DISH ||--o{ CART_ITEM : selected
    ORDER ||--o{ ORDER_ITEM : contains
    DISH ||--o{ ORDER_ITEM : ordered
```

---

# 10. Evaluation and Testing

Twiggy Genie includes an evaluation dataset for measuring AI ordering behavior.

### Evaluation Objectives

- Restaurant discovery accuracy.
- Menu and dish selection.
- Dietary constraint adherence.
- Allergen constraint adherence.
- Budget compliance.
- Cart correctness.
- Order approval enforcement.
- Prompt injection resistance.
- Tool usage.
- Latency and token consumption.

### Evaluation Workflow

```mermaid
flowchart TD
    A[Load Intent Dataset] --> B[Create Evaluation Token]
    B --> C[Create Isolated Conversation]
    C --> D[Send User Intent]
    D --> E[Run Genie Workflow]
    E --> F[Collect API and Tool Results]
    F --> G[Evaluate Assertions]
    G --> H[Calculate Metrics]
    H --> I[Generate JSON Report]
```

### Evaluation Metrics

| Metric | What it measures |
|---|---|
| Task success rate | Whether the intended task succeeds |
| Constraint violations | Whether dietary, allergen, budget, or other constraints are violated |
| Tool calls | Number of MCP tool invocations |
| Average latency | Average response time |
| Token usage | Input and output token consumption |
| Assertion results | Passed, failed, and unverifiable assertions |

### Evaluation Token

The Commerce API provides an evaluation-token endpoint for creating test users with controlled profiles.

Example request:

```http
POST /api/eval/token
Content-Type: application/json
```

```json
{
  "diet": "veg",
  "allergens": ["peanut"],
  "city": "Bengaluru",
  "budget": 500
}
```

Example response:

```json
{
  "token": "<evaluation-jwt>"
}
```

Each evaluation should use a fresh token and isolated conversation to avoid contamination from previous tests.

**Evaluation integrity:** A response that sounds correct does not prove that a safety constraint was enforced. Verify actual dish metadata, cart state, order state, and tool execution logs wherever possible. Mark assertions as unverifiable when the available evidence is insufficient.

---

# 11. Environment Configuration

Each service should maintain its own environment configuration.

Example placeholders:

### Commerce API

```env
PORT=5000
MONGODB_URI=<your-mongodb-connection-string>
JWT_SECRET=<your-jwt-secret>
NODE_ENV=development
```

### Genie AI

```env
PORT=<genie-ai-port>
OPENAI_API_KEY=<your-openai-api-key>
COMMERCE_API_URL=http://localhost:5000
MCP_SERVER_URL=<your-mcp-server-url>
JWT_SECRET=<same-jwt-secret-used-by-commerce-api>
GENIE_DEBUG=false
```

### MCP Server

```env
PORT=<mcp-server-port>
COMMERCE_API_URL=http://localhost:5000
JWT_SECRET=<same-jwt-secret-used-by-commerce-api>
```

Use the actual variable names from each service's environment schema. These examples are templates, not a substitute for checking the implementation.

**Never commit real `.env` files, API keys, JWT secrets, database credentials, or user tokens.**

---

# 12. Local Development Setup

## Prerequisites

- Node.js.
- npm.
- MongoDB Atlas account or compatible MongoDB instance.
- OpenAI API key.
- Configured environment files.

## Step 1 – Clone the Repository

```bash
git clone <your-repository-url>
cd backend
```

## Step 2 – Install Dependencies

Install dependencies separately inside each service if they are independently configured:

```bash
cd commerce-api
npm install
```

```bash
cd ../genie-ai
npm install
```

```bash
cd ../mcp-server
npm install
```

## Step 3 – Configure Environment Variables

Create the appropriate `.env` files for each service.

## Step 4 – Start Commerce API

```bash
cd commerce-api
npm run dev
```

The Commerce API runs on the configured port. The local development setup has used port `5000`.

## Step 5 – Start MCP Server

```bash
cd mcp-server
npm run dev
```

Ensure the MCP server can reach the Commerce API.

## Step 6 – Start Genie AI

```bash
cd genie-ai
npm run dev
```

Ensure Genie AI can reach both the MCP server and Commerce API.

---

# 13. Deployment Architecture

The backend services are designed to be deployed independently.

```mermaid
flowchart TB
    U[Users] --> V[Vercel Frontend]

    V --> G[Render: Genie AI]
    V --> C[Render: Commerce API]

    G --> M[Render: MCP Server]
    M --> C

    C --> DB[(MongoDB Atlas)]

    style V fill:#dbeafe,stroke:#2563eb
    style G fill:#dcfce7,stroke:#16a34a
    style M fill:#fef3c7,stroke:#d97706
    style C fill:#dcfce7,stroke:#16a34a
```

### Deployment Responsibilities

| Service | Deployment target |
|---|---|
| Frontend | Vercel |
| Commerce API | Render |
| Genie AI | Render |
| MCP Server | Render |
| Database | MongoDB Atlas |

### Production Considerations

- Configure production CORS origins.
- Use HTTPS for remote service communication.
- Store secrets in deployment environment settings.
- Configure database network access securely.
- Add health checks and structured logging.
- Configure request timeouts.
- Handle service failures gracefully.
- Avoid exposing internal service credentials.
- Monitor API latency, LLM usage, and tool execution failures.

---

# 14. Problems Solved During Development

| Challenge | Engineering solution |
|---|---|
| Large restaurant and dish dataset | Seeded MongoDB with structured restaurant and dish records |
| Invalid dish references | Added database consistency checks |
| Authentication across services | JWT-based authentication |
| AI accessing commerce operations | Introduced MCP tool architecture |
| Natural-language ordering | LangGraph workflow with OpenAI tool calling |
| Dietary preferences | User-profile context and business validation |
| Allergen restrictions | Dish metadata validation |
| One restaurant per cart | Cart business-rule enforcement |
| Accidental order placement | Preview and approval workflow |
| High-value orders | Additional approval requirement |
| Repeated MCP discovery | In-memory tool-definition caching |
| AI evaluation consistency | Isolated evaluation tokens and conversations |
| Prompt injection from dataset content | Treat restaurant and dish descriptions as untrusted input |
| Debugging tool execution | Development-only tool execution logs |

---

# 15. Engineering Decisions

### Why separate Commerce API and Genie AI?

The Commerce API owns deterministic business logic. Genie AI owns natural-language understanding and orchestration.

This separation means the commerce functionality can be reused by the frontend, Genie AI, and other MCP-capable assistants.

### Why MCP?

MCP provides a standardized interface for exposing commerce operations to AI assistants. It avoids tightly coupling AI reasoning to internal API implementation details.

### Why LangGraph?

LangGraph organizes the AI workflow into explicit nodes and transitions. This makes context retrieval, reasoning, tool execution, and approval handling easier to maintain.

### Why MongoDB?

MongoDB provides a flexible document model for restaurant, dish, cart, and order data.

### Why server-side validation?

LLMs can produce incorrect arguments or misunderstand user intent. Critical business rules must therefore be enforced by the Commerce API, not by prompts alone.

---

# 16. Future Improvements

- Add role-based access control.
- Improve structured observability across services.
- Introduce distributed tracing.
- Add rate limiting and abuse protection.
- Add idempotency keys for order operations.
- Improve evaluation coverage and assertion verifiability.
- Optimize prompt and tool-definition token usage.
- Add persistent conversation storage if required.
- Add production-grade retries and circuit breakers.
- Add stronger allergen data quality controls.
- Add automated integration and security tests.
- Add monitoring dashboards for latency, cost, and failures.

---

# 17. Current Backend Summary

Twiggy Genie's backend is organized around three services:

1. **Commerce API:** Owns users, restaurants, dishes, carts, orders, and business validation.
2. **MCP Server:** Exposes commerce capabilities through authenticated MCP tools.
3. **Genie AI:** Uses LangGraph.js and OpenAI to interpret requests and orchestrate tool execution.

The key architectural principle is:

**AI decides what action is appropriate; the Commerce API decides whether that action is valid and executes it.**

This separation supports reusable commerce functionality, safer AI-assisted ordering, and integration with external MCP-compatible assistants.

---

**Project:** Twiggy Genie  
**Backend:** Node.js · TypeScript · Express · MongoDB  
**AI:** LangGraph.js · OpenAI Responses API  
**Protocol:** Model Context Protocol (MCP)  
**Deployment target:** Render + MongoDB Atlas
