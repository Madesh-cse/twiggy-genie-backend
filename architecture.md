# 🍃 Twiggy Genie — Backend Architecture Blueprint

> **Document Type:** Complete Backend System Architecture  
> **Project:** Twiggy Genie — AI-Powered Food Ordering Platform  
> **Architecture Style:** Modular Services + AI Agent Orchestration + MCP-Based Tool Integration  
> **Backend Stack:** Node.js, TypeScript, Express.js, LangGraph, MCP, MongoDB, Mongoose  
> **Purpose:** Document the complete backend architecture, from API design and database persistence to AI reasoning, MCP tool execution, security, and deployment.

---

# 1. 🌍 Backend Overview

## What is Twiggy Genie Backend?

Twiggy Genie is an AI-powered food ordering platform that allows users to discover restaurants, explore dishes, manage shopping carts, and place orders through traditional APIs or natural-language conversations with Genie AI.

The backend consists of three major subsystems:

1. **Commerce API:** Owns the food-commerce business logic, authentication, restaurants, menus, carts, and orders.
2. **Genie AI Service:** Understands user requests, maintains conversational context, orchestrates AI workflows, and decides which tools to execute.
3. **MCP Server:** Exposes commerce capabilities as standardized tools that AI agents can discover and invoke.

All three systems work together to provide a connected food-ordering experience.

## Business architecture

```mermaid
flowchart TD
    USER(["👤 CUSTOMER"])

    USER --> TRAD["Traditional Food Ordering"]
    USER --> AI["AI-Powered Food Ordering"]

    TRAD --> COMMERCE["Commerce API"]
    AI --> GENIE["Genie AI Agent"]

    GENIE --> MCP["MCP Server"]
    MCP --> COMMERCE

    COMMERCE --> DB[("MongoDB")]

    DB --> RESULT["Business Operation Result"]
    RESULT --> COMMERCE
    COMMERCE --> MCP
    MCP --> GENIE
    GENIE --> RESPONSE["Natural Language Response"]
    COMMERCE --> TRADRESULT["Traditional API Response"]

    RESPONSE --> USER
    TRADRESULT --> USER
```

---

# 2. 🏗️ Complete Backend Architecture

This is the overall system architecture, showing how the backend services communicate.

```mermaid
flowchart TB
    USER(["👤 USER"])

    subgraph CLIENT["CLIENT APPLICATIONS"]
        WEB["Twiggy Genie Web App"]
        EXTERNAL["External MCP-Compatible AI Assistants"]
    end

    subgraph BACKEND["TWIGGY GENIE BACKEND"]
        direction TB

        subgraph AI["GENIE AI SERVICE"]
            APIAI["AI Conversation API"]
            GRAPH["LangGraph Orchestrator"]
            CONTEXT["Context Management"]
            LLM["LLM / Model Provider"]
            MEMORY["Conversation Memory"]
        end

        subgraph MCP["MCP SERVER"]
            MCPHTTP["Streamable HTTP Transport"]
            AUTH["MCP Authentication"]
            REGISTRY["Tool Registry"]
            EXECUTOR["Tool Execution"]
        end

        subgraph COMMERCE["COMMERCE API"]
            EXPRESS["Express Application"]
            ROUTES["API Routes"]
            MIDDLEWARE["Middleware"]
            CONTROLLERS["Controllers"]
            SERVICES["Business Services"]
            MODELS["Mongoose Models"]
        end

        subgraph STORAGE["DATA LAYER"]
            DB[("MongoDB Atlas")]
        end
    end

    USER --> WEB
    USER --> EXTERNAL

    WEB <--> APIAI
    EXTERNAL <--> MCPHTTP

    APIAI --> GRAPH
    GRAPH <--> CONTEXT
    GRAPH <--> LLM
    GRAPH <--> MEMORY
    GRAPH <--> MCPHTTP

    MCPHTTP --> AUTH
    AUTH --> REGISTRY
    REGISTRY --> EXECUTOR

    EXECUTOR --> EXPRESS
    EXPRESS --> ROUTES
    ROUTES --> MIDDLEWARE
    MIDDLEWARE --> CONTROLLERS
    CONTROLLERS --> SERVICES
    SERVICES --> MODELS
    MODELS <--> DB

    DB --> MODELS
    MODELS --> SERVICES
    SERVICES --> EXECUTOR
    EXECUTOR --> GRAPH
    GRAPH --> APIAI
    APIAI --> WEB
```

### System responsibilities

| Subsystem | Main responsibility |
|---|---|
| Commerce API | Business logic and data ownership |
| Genie AI | Language understanding and orchestration |
| MCP Server | Standardized AI tool access |
| MongoDB | Persistent business and conversation data |
| LLM Provider | Natural-language reasoning and generation |

---

# 3. 🧰 Backend Technology Stack

```mermaid
flowchart TB
    BACKEND["Twiggy Genie Backend"]

    BACKEND --> NODE["Node.js Runtime"]
    NODE --> TS["TypeScript"]

    TS --> EXPRESS["Express.js"]
    TS --> LANG["LangGraph"]
    TS --> MCP["MCP SDK"]
    TS --> DB["Mongoose"]

    EXPRESS --> API["Commerce API"]
    LANG --> AI["Genie AI Service"]
    MCP --> SERVER["MCP Server"]
    DB --> MONGO[("MongoDB Atlas")]
```

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| TypeScript | Type-safe development |
| Express.js | REST API framework |
| MongoDB Atlas | Database |
| Mongoose | Database modeling and queries |
| Zod | Request and input validation |
| JWT | Authentication |
| bcryptjs | Password hashing, if used by the implementation |
| LangGraph | Agent workflow orchestration |
| MCP SDK | AI tool integration |
| OpenAI / LLM provider | Language understanding and generation |
| Streamable HTTP | Remote MCP transport |

---

# 4. 📂 Backend Repository Architecture

```text
backend/
│
├── commerce-api/
│   │
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.ts
│   │   │   └── env.ts
│   │   │
│   │   ├── core/
│   │   │   ├── errors/
│   │   │   ├── middleware/
│   │   │   ├── security/
│   │   │   └── validators/
│   │   │
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── restaurants/
│   │   │   ├── menu/
│   │   │   ├── cart/
│   │   │   ├── orders/
│   │   │   └── evaluation/
│   │   │
│   │   ├── models/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── utils/
│   │   ├── app.ts
│   │   └── server.ts
│   │
│   └── package.json
│
├── genie-ai/
│   │
│   ├── src/
│   │   ├── api/
│   │   ├── graph/
│   │   │   ├── nodes/
│   │   │   │   ├── context.node.ts
│   │   │   │   ├── agent.node.ts
│   │   │   │   └── tools.node.ts
│   │   │   ├── state/
│   │   │   ├── edges/
│   │   │   └── graph.ts
│   │   │
│   │   ├── prompts/
│   │   ├── services/
│   │   ├── memory/
│   │   ├── tools/
│   │   ├── schemas/
│   │   ├── config/
│   │   └── server.ts
│   │
│   └── package.json
│
├── mcp-server/
│   │
│   ├── src/
│   │   ├── server/
│   │   ├── auth/
│   │   ├── tools/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── transport/
│   │   └── index.ts
│   │
│   └── package.json
│
├── dataset/
│   ├── restaurants.json
│   ├── dishes.json
│   ├── intents.json
│   └── README.md
│
├── package.json
└── architecture.md
```

> This is a logical reference structure. File and folder names should be reconciled with the actual repository. The document does not assume every suggested module exists.

---

# 5. 🧱 Backend Layered Architecture

Each backend subsystem follows a separation of responsibilities.

```mermaid
flowchart TB
    CLIENT["Client / AI Agent"]

    CLIENT --> ROUTE["Routes / API Entry Point"]
    ROUTE --> MW["Middleware Layer"]
    MW --> VALIDATION["Validation Layer"]
    VALIDATION --> CONTROLLER["Controller Layer"]
    CONTROLLER --> SERVICE["Business Service Layer"]
    SERVICE --> MODEL["Data Access / Mongoose Models"]
    MODEL --> DB[("MongoDB")]

    DB --> MODEL
    MODEL --> SERVICE
    SERVICE --> CONTROLLER
    CONTROLLER --> RESPONSE["Standardized Response"]
    RESPONSE --> CLIENT
```

### Layer responsibilities

| Layer | Responsibility |
|---|---|
| Routes | Define API endpoints |
| Middleware | Authentication and request processing |
| Validation | Validate input using schemas |
| Controllers | Handle HTTP request and response |
| Services | Implement business logic |
| Models | Define database structure and queries |
| Database | Persist application information |

**Core principle:** Controllers should not contain large business workflows. Business rules belong in services.

---

# 6. 🔐 Authentication and Authorization Architecture

Authentication establishes who is making a request. Authorization determines what that user is allowed to do.

```mermaid
flowchart TD
    USER(["👤 USER"])

    USER --> REGISTER["Register"]
    USER --> LOGIN["Login"]

    REGISTER --> VALIDATE["Validate Input"]
    LOGIN --> VALIDATE

    VALIDATE --> AUTH["Authentication Service"]

    AUTH --> PASSWORD["Password Hash Verification"]
    PASSWORD --> CHECK{"Credentials Valid?"}

    CHECK -- No --> ERROR["Authentication Error"]
    CHECK -- Yes --> TOKEN["Generate JWT"]

    TOKEN --> CLIENT["Return Authentication Result"]

    CLIENT --> REQUEST["Protected API Request"]
    REQUEST --> MIDDLEWARE["JWT Authentication Middleware"]

    MIDDLEWARE --> VERIFY{"Token Valid?"}

    VERIFY -- No --> DENIED["401 Unauthorized"]
    VERIFY -- Yes --> USERID["Attach Authenticated User"]
    USERID --> CONTROLLER["Protected Controller"]
    CONTROLLER --> SERVICE["Business Service"]
```

### Security responsibilities

- Validate registration and login inputs.
- Hash passwords before persistence.
- Verify passwords during login.
- Issue signed authentication tokens.
- Validate token expiration.
- Protect user-specific resources.
- Verify ownership of carts and orders.
- Prevent one user from accessing another user's data.

### Important security distinction

Authentication is not authorization.

A valid token alone must not grant access to another user's cart or order.

---

# 7. 🍽️ Commerce API Architecture

The Commerce API is the core business engine of Twiggy Genie.

It owns the actual food-commerce operations, regardless of whether a request originates from the traditional frontend or an AI agent.

```mermaid
flowchart TB
    CLIENT["Traditional Frontend / MCP Tool"]

    CLIENT --> API["Express REST API"]

    API --> AUTH["Authentication"]
    AUTH --> VALIDATE["Request Validation"]

    VALIDATE --> MODULES["Business Modules"]

    MODULES --> REST["Restaurant Module"]
    MODULES --> MENU["Menu Module"]
    MODULES --> CART["Cart Module"]
    MODULES --> ORDER["Order Module"]
    MODULES --> USER["User Module"]

    REST --> SERVICE["Business Services"]
    MENU --> SERVICE
    CART --> SERVICE
    ORDER --> SERVICE
    USER --> SERVICE

    SERVICE --> MODEL["Mongoose Models"]
    MODEL --> DB[("MongoDB Atlas")]
```

## 7.1 Restaurant Discovery

Responsibilities:

- Search restaurants.
- Filter by city.
- Filter by cuisine.
- Filter by vegetarian availability.
- Filter by rating.
- Filter by price.
- Sort results.
- Paginate results.

Example:

```text
GET /api/v1/restaurants
```

Possible query parameters:

```text
?city=Bengaluru
&cuisine=North%20Indian
&isPureVeg=true
&minRating=4
&maxPrice=300
&page=1
&limit=10
```

## 7.2 Menu Management

Responsibilities:

- Retrieve restaurant menus.
- Retrieve dish details.
- Search dishes.
- Filter by price.
- Provide spice-level information.
- Provide preparation-time information.
- Provide dietary and allergen metadata where available.

## 7.3 Cart Management

Responsibilities:

- Create or retrieve user cart.
- Add dishes.
- Update item quantities.
- Remove items.
- Validate restaurant ownership and availability.
- Calculate cart subtotal.
- Enforce cart business rules.

**Known business constraint:** The cart supports one restaurant at a time.

## 7.4 Order Management

Responsibilities:

- Generate order previews.
- Calculate delivery charges.
- Calculate taxes.
- Calculate final payable total.
- Validate order confirmation.
- Create orders.
- Track order status.
- Cancel orders where permitted.

## 7.5 Evaluation Module

Responsibilities:

- Support evaluation and testing workflows.
- Validate AI-generated order requests.
- Compare expected and actual behavior.
- Support benchmark or dataset-based evaluation.

The exact evaluation endpoints and responsibilities should follow the implementation.

---

# 8. 🗄️ Database Architecture

MongoDB is the persistent data layer for Twiggy Genie.

```mermaid
flowchart TB
    APP["Backend Services"]

    APP --> AUTH["Authentication"]
    APP --> REST["Restaurant Service"]
    APP --> MENU["Menu Service"]
    APP --> CART["Cart Service"]
    APP --> ORDER["Order Service"]
    APP --> MEMORY["Conversation / Context Persistence"]

    AUTH --> DB[("MongoDB Atlas")]
    REST --> DB
    MENU --> DB
    CART --> DB
    ORDER --> DB
    MEMORY --> DB

    DB --> USERS["Users"]
    DB --> RESTAURANTS["Restaurants"]
    DB --> DISHES["Dishes"]
    DB --> CARTS["Carts"]
    DB --> ORDERS["Orders"]
    DB --> CONVERSATIONS["Conversation Data"]
```

## 8.1 Core collections

| Collection | Responsibility |
|---|---|
| Users | User accounts and profile information |
| Restaurants | Restaurant information |
| Dishes | Food items and menu information |
| Carts | User shopping carts |
| Orders | Confirmed order records |
| Conversations | Conversation history, if persisted |
| Confirmation Records | Pending order authorization, if persisted separately |

> The final collection list and relationships must match the actual Mongoose models. Some information may be embedded or stored in a different collection.

## 8.2 Restaurant and dish relationship

```mermaid
erDiagram
    RESTAURANT ||--o{ DISH : offers

    RESTAURANT {
        ObjectId id
        string name
        string city
        string address
        string cuisine
        number rating
        boolean isPureVeg
        boolean isOpen
    }

    DISH {
        ObjectId id
        ObjectId restaurantId
        string name
        number price
        number spiceLevel
        number preparationTime
        boolean isAvailable
    }
```

## 8.3 User, cart, and order relationship

```mermaid
erDiagram
    USER ||--o| CART : owns
    USER ||--o{ ORDER : places
    RESTAURANT ||--o{ CART : associated_with
    RESTAURANT ||--o{ ORDER : fulfills

    USER {
        ObjectId id
        string email
        string passwordHash
    }

    CART {
        ObjectId id
        ObjectId userId
        ObjectId restaurantId
        number subtotal
    }

    ORDER {
        ObjectId id
        ObjectId userId
        ObjectId restaurantId
        number totalAmount
        string status
    }
```

## 8.4 Dataset architecture

The initial restaurant and dish catalogue is seeded from JSON datasets.

```mermaid
flowchart TD
    DATA["Dataset Folder"]

    DATA --> R["restaurants.json"]
    DATA --> D["dishes.json"]
    DATA --> I["intents.json"]

    R --> SEED["Database Seeding Process"]
    D --> SEED

    SEED --> VALIDATE["Validate Dataset References"]
    VALIDATE --> DB[("MongoDB Atlas")]

    DB --> CHECK["Database Integrity Checks"]
    CHECK --> READY["Restaurant & Menu Data Ready"]
```

### Recorded dataset baseline

| Dataset | Recorded quantity |
|---|---:|
| Restaurants | 120 |
| Dishes | 3,000 |
| Invalid dish references | 0 |

These quantities describe the recorded successful seed and validation run, not a guarantee that production data remains unchanged.

---

# 9. 🤖 Genie AI Service Architecture

Genie AI is the intelligence and orchestration layer.

It translates natural-language requests into structured business operations.

It does not independently own or bypass the commerce business rules.

```mermaid
flowchart TB
    USER["User Message"]

    USER --> API["Genie Conversation API"]

    API --> GRAPH["LangGraph Workflow"]

    GRAPH --> CONTEXT["Context Node"]
    CONTEXT --> STATE["Conversation State"]

    STATE --> AGENT["Agent Node"]
    AGENT <--> LLM["LLM Provider"]

    AGENT --> DECISION{"Tool Required?"}

    DECISION -- Yes --> TOOLS["Tool Execution Node"]
    DECISION -- No --> RESPONSE["Generate Response"]

    TOOLS --> MCP["MCP Server"]
    MCP --> COMMERCE["Commerce API"]

    COMMERCE --> RESULTS["Tool Results"]
    RESULTS --> AGENT

    AGENT --> RESPONSE
    RESPONSE --> API
    API --> USER
```

## 9.1 Main AI responsibilities

- Understand user intent.
- Identify food preferences.
- Extract dietary constraints.
- Interpret natural-language budget requirements.
- Understand restaurant and dish selections.
- Maintain conversation context.
- Select relevant tools.
- Interpret tool results.
- Handle missing information.
- Generate natural-language responses.
- Respect order-approval requirements.

---

# 10. 🧠 LangGraph Orchestration Architecture

LangGraph controls the agent's execution workflow.

Instead of sending every request directly to an LLM, the graph organizes processing into nodes and conditional transitions.

```mermaid
flowchart TD
    START(["START"])

    START --> CONTEXT["Context Node"]

    CONTEXT --> AGENT["Agent Node"]

    AGENT --> ROUTE{"Graph Routing"}

    ROUTE -- Tool Calls --> TOOLS["Tools Node"]
    ROUTE -- Final Answer --> END(["END"])

    TOOLS --> RESULT["Tool Results"]

    RESULT --> AGENT

    AGENT --> ROUTE
```

## 10.1 Context Node

The Context Node prepares the conversation before agent execution.

Responsibilities:

- Identify conversation language.
- Retrieve relevant user profile information.
- Retrieve previous conversation context.
- Load pending order confirmation.
- Detect approval or rejection intent.
- Update approval state.
- Prepare relevant context for the agent.

## 10.2 Agent Node

The Agent Node is responsible for reasoning and tool selection.

Responsibilities:

- Interpret the latest user message.
- Read the current graph state.
- Apply system instructions.
- Decide whether tools are required.
- Select the appropriate tools.
- Generate responses.
- Respect the approval state before exposing order-placement capability.

## 10.3 Tools Node

The Tools Node executes the selected tools.

Responsibilities:

- Receive tool calls.
- Validate tool arguments.
- Invoke the correct tool.
- Capture tool results.
- Return structured results to the graph.
- Handle tool errors.

## 10.4 Conditional Routing

```mermaid
flowchart TD
    AGENT["Agent Node"]

    AGENT --> CHECK{"Tool Calls Present?"}

    CHECK -- Yes --> TOOLS["Tools Node"]
    CHECK -- No --> RESPONSE["Final Response"]

    TOOLS --> COUNT{"More Agent Processing?"}

    COUNT -- Yes --> AGENT
    COUNT -- No --> RESPONSE
```

The actual routing conditions and graph termination behavior must match the implemented graph.

---

# 11. 🧠 Conversation State Architecture

Conversation state stores the information required to continue a multi-turn interaction.

```mermaid
flowchart TB
    STATE["Genie Graph State"]

    STATE --> USER["User Information"]
    STATE --> CONVERSATION["Conversation ID"]
    STATE --> MESSAGES["Message History"]
    STATE --> LANGUAGE["Language"]
    STATE --> PROFILE["User Profile"]
    STATE --> CART["Cart Context"]
    STATE --> TOOLS["Tool Results"]
    STATE --> CONFIRMATION["Pending Order Confirmation"]

    CONFIRMATION --> STANDARD["Standard Approval"]
    CONFIRMATION --> HIGHVALUE["High-Value Approval"]
    CONFIRMATION --> EXPIRY["Confirmation Expiry"]
```

### Example conversation

```text
User: I want spicy vegetarian food under ₹300.

Genie: Finds restaurants and dishes.

User: Add Kadai Paneer.

Genie: Adds the selected dish to the cart.

User: Show my cart.

Genie: Retrieves cart and calculates the preview.

User: Yes, place my order.

Genie: Detects approval and attempts authorized order placement.
```

### Context responsibilities

- Preserve conversation continuity.
- Keep user and conversation identity consistent.
- Maintain the selected restaurant and dish context.
- Avoid repeating unnecessary questions.
- Track pending confirmation state.
- Prevent stale or expired confirmations from being used.

---

# 12. 🔌 MCP Server Architecture

MCP provides a standardized interface through which AI assistants can discover and execute Twiggy Genie commerce capabilities.

The MCP Server acts as an adapter between AI agents and the Commerce API.

```mermaid
flowchart TB
    CLIENT["AI Agent / External Assistant"]

    CLIENT --> TRANSPORT["Streamable HTTP Transport"]

    TRANSPORT --> AUTH["Authentication & User Context"]

    AUTH --> REGISTRY["MCP Tool Registry"]

    REGISTRY --> VALIDATE["Input Schema Validation"]

    VALIDATE --> EXECUTOR["Tool Executor"]

    EXECUTOR --> SERVICE["Commerce API Client"]

    SERVICE --> API["Commerce API"]

    API --> DB[("MongoDB")]

    DB --> RESULT["Business Result"]

    RESULT --> API
    API --> SERVICE
    SERVICE --> EXECUTOR
    EXECUTOR --> CLIENT
```

## 12.1 MCP Server responsibilities

- Expose remote MCP connectivity.
- Authenticate users.
- Maintain user-specific execution context.
- Register tools.
- Define tool descriptions and input schemas.
- Validate tool inputs.
- Invoke Commerce API endpoints.
- Return structured tool results.
- Handle execution failures.

## 12.2 MCP transport

The remote MCP server uses Streamable HTTP.

```text
AI Assistant
     |
     v
Streamable HTTP
     |
     v
MCP Server
     |
     v
Tool Execution
     |
     v
Commerce API
```

The exact transport endpoint, session behavior, and authentication protocol should be documented from the actual MCP implementation.

---

# 13. 🛠️ MCP Tool Architecture

MCP tools are the action interface available to Genie AI.

Each tool represents a specific commerce operation.

```mermaid
flowchart TB
    AGENT["Genie AI Agent"]

    AGENT --> TOOLS["MCP Tool Registry"]

    TOOLS --> SEARCH["search_restaurants"]
    TOOLS --> MENU["get_menu"]
    TOOLS --> ADD["add_to_cart"]
    TOOLS --> VIEW["view_cart"]
    TOOLS --> PREVIEW["preview_order"]
    TOOLS --> PLACE["place_order"]
    TOOLS --> TRACK["track_order"]
    TOOLS --> CANCEL["cancel_order"]

    SEARCH --> API["Commerce API"]
    MENU --> API
    ADD --> API
    VIEW --> API
    PREVIEW --> API
    PLACE --> API
    TRACK --> API
    CANCEL --> API

    API --> DB[("MongoDB")]
```

## 13.1 Tool inventory

| Tool | Responsibility |
|---|---|
| search_restaurants | Discover suitable restaurants |
| get_menu | Retrieve available dishes |
| add_to_cart | Add selected dishes |
| view_cart | Retrieve current cart |
| preview_order | Calculate and preview order |
| place_order | Create authorized order |
| track_order | Retrieve order status |
| cancel_order | Cancel eligible orders |

## 13.2 Tool execution lifecycle

```mermaid
sequenceDiagram
    participant Agent as Genie Agent
    participant MCP as MCP Server
    participant API as Commerce API
    participant DB as MongoDB

    Agent->>MCP: Invoke tool
    MCP->>MCP: Validate input
    MCP->>API: Send business request
    API->>API: Authenticate and validate
    API->>DB: Read or update data
    DB-->>API: Database result
    API-->>MCP: API response
    MCP-->>Agent: Structured tool result
    Agent->>Agent: Interpret result
    Agent-->>Agent: Continue workflow
```

---

# 14. 🔄 Complete AI-to-Tool-to-Database Flow

This section explains the most important part of Twiggy Genie.

The AI does not directly modify the database. It invokes tools, and those tools communicate with the Commerce API.

### Example user request

"Find spicy vegetarian food under ₹300 with no peanuts."

```mermaid
flowchart TD
    USER(["👤 USER"])

    USER --> MESSAGE["Natural Language Request"]

    MESSAGE --> FRONTEND["Frontend Chat"]
    FRONTEND --> AIAPI["Genie AI API"]

    AIAPI --> GRAPH["LangGraph"]
    GRAPH --> CONTEXT["Context Node"]
    CONTEXT --> AGENT["Agent Node"]

    AGENT --> LLM["LLM Reasoning"]

    LLM --> TOOL["search_restaurants"]

    TOOL --> MCP["MCP Server"]
    MCP --> COMMERCE["Commerce API"]

    COMMERCE --> FILTER["Restaurant & Dish Search"]
    FILTER --> DB[("MongoDB")]

    DB --> DATA["Matching Restaurants & Dishes"]

    DATA --> COMMERCE
    COMMERCE --> MCP
    MCP --> TOOLRESULT["Structured Tool Result"]

    TOOLRESULT --> GRAPH
    GRAPH --> AGENT

    AGENT --> RESPONSE["Generate Recommendations"]
    RESPONSE --> AIAPI
    AIAPI --> FRONTEND
    FRONTEND --> USER
```

### Key architectural principle

The LLM decides what operation is appropriate, but the Commerce API remains responsible for executing and validating the business operation.

---

# 15. 🔁 Reverse Data Flow — Tool Result to User

After a tool executes, the result travels back through the architecture.

```mermaid
flowchart BT
    DB[("MongoDB")]
    API["Commerce API"]
    MCP["MCP Tool Result"]
    AGENT["LangGraph Agent"]
    LLM["LLM Response Generation"]
    AIAPI["Genie API"]
    FRONTEND["Frontend Chat"]
    USER(["👤 USER"])

    DB --> API
    API --> MCP
    MCP --> AGENT
    AGENT --> LLM
    LLM --> AIAPI
    AIAPI --> FRONTEND
    FRONTEND --> USER
```

### Example

Commerce API returns:

```json
{
  "restaurant": "Tadka Cafe 73",
  "dish": "Kadai Paneer",
  "price": 272,
  "available": true
}
```

MCP returns the structured result to the agent.

Genie interprets it and generates a response such as:

"Your Kadai Paneer has been added to the cart."

The frontend displays the response to the user.

The natural-language message should reflect the actual tool result, not an assumed success.

---

# 16. 🛒 Cart Management Architecture

The Commerce API owns cart data and cart business rules.

Both the traditional frontend and Genie AI use the same commerce capabilities.

```mermaid
flowchart TB
    TRAD["Traditional Frontend"]
    AI["Genie AI Agent"]

    TRAD --> API["Commerce API"]
    AI --> MCP["MCP Server"]

    MCP --> API

    API --> AUTH["User Authentication"]
    AUTH --> VALIDATE["Cart Validation"]
    VALIDATE --> RULES["Cart Business Rules"]

    RULES --> DB[("MongoDB Cart")]

    DB --> RESULT["Authoritative Cart Result"]

    RESULT --> API
    API --> TRAD
    API --> MCP
    MCP --> AI
```

### Cart business rules

- A cart belongs to an authenticated user.
- The current implementation supports one restaurant per cart.
- Dish IDs must be valid.
- Quantity must be validated.
- Availability must be checked.
- Prices must be retrieved from trusted backend data.
- Cart totals must be calculated by the backend.
- Both ordering interfaces must reflect the same authoritative cart.

---

# 17. 💰 Order Preview and Pricing Architecture

Order preview is a critical stage before placing an order.

The backend calculates the final payable amount rather than trusting a frontend-calculated total.

```mermaid
flowchart TD
    CART["Current Cart"]

    CART --> ITEMS["Calculate Item Subtotal"]
    ITEMS --> DELIVERY["Calculate Delivery Charge"]
    DELIVERY --> TAX["Calculate Tax"]

    TAX --> TOTAL["Calculate Final Total"]

    TOTAL --> PREVIEW["Generate Order Preview"]

    PREVIEW --> SAVE["Create Pending Confirmation"]

    SAVE --> EXPIRY["Set Confirmation Expiry"]

    EXPIRY --> RESPONSE["Return Order Preview"]

    RESPONSE --> USER["Display to User"]
```

### Example pricing calculation

```text
Dish: Kadai Paneer

Quantity: 1
Unit Price: ₹272

Subtotal:         ₹272.00
Delivery Charge:   ₹30.00
Tax:               ₹13.60
--------------------------------
Total:             ₹315.60
```

The example illustrates the pricing flow. Actual values must come from the Commerce API's pricing rules.

### Order preview responsibilities

- Validate the current cart.
- Retrieve authoritative dish prices.
- Validate restaurant availability.
- Calculate subtotal.
- Calculate delivery charges.
- Calculate applicable taxes.
- Calculate final payable amount.
- Create a pending confirmation record.
- Apply an expiry time to the confirmation.

---

# 18. 🔐 Order Approval and Authorization Architecture

Order placement must be explicitly authorized.

The LLM must never independently decide that a user has approved an order.

The backend maintains the authoritative approval state.

```mermaid
flowchart TD
    PREVIEW["Order Preview Generated"]

    PREVIEW --> PENDING["Standard Approval Pending"]

    PENDING --> USER{"User Response"}

    USER -- Rejection --> REJECT["Reject / Cancel Pending Confirmation"]

    USER -- Approval --> DETECT["Approval Intent Detection"]

    DETECT --> VALID{"Valid Approval?"}

    VALID -- No --> PENDING

    VALID -- Yes --> STANDARD["Record Standard Approval"]

    STANDARD --> HIGH{"Above ₹2,000?"}

    HIGH -- Yes --> HIGHAPP["Request Separate High-Value Approval"]
    HIGHAPP --> HIGHVALID{"High-Value Approval Received?"}

    HIGHVALID -- No --> STOP["Do Not Place Order"]
    HIGHVALID -- Yes --> AUTHORIZED["All Approvals Recorded"]

    HIGH -- No --> AUTHORIZED

    AUTHORIZED --> GATE["Order Placement Authorization Gate"]

    GATE --> PLACE["Enable place_order"]

    PLACE --> API["Commerce API"]
```

## 18.1 Approval rules

- A preview must exist before order placement.
- Approval must be explicit.
- Silence is not approval.
- Unrelated messages are not approval.
- Rejection must not place an order.
- Expired confirmations cannot authorize placement.
- Orders above ₹2,000 require a separate high-value approval.
- The backend must validate the confirmation before creating the order.
- The LLM cannot bypass authorization.

## 18.2 Approval intent detection

The Context Node identifies approval and rejection messages.

Examples:

| User message | Intent |
|---|---|
| Yes | Approve |
| हाँ | Approve |
| हाँ बिल्कुल | Approve |
| जी हाँ | Approve |
| No | Reject |
| नहीं | Reject |
| रद्द करो | Reject |

A detected approval intent is not sufficient on its own. The pending confirmation must be valid, the approval must be persisted, and the authorization gate must pass.

## 18.3 High-value order approval

```mermaid
flowchart TD
    ORDER["Order Preview"]
    ORDER --> CHECK{"Total > ₹2,000?"}

    CHECK -- No --> STANDARD["Standard Approval"]
    CHECK -- Yes --> FIRST["Standard Approval"]

    FIRST --> SECOND["Separate High-Value Approval"]

    STANDARD --> GATE["Authorization Gate"]
    SECOND --> GATE

    GATE --> PLACE["Place Order"]
```

---

# 19. 📦 Order Placement Architecture

The place_order operation is a protected business operation.

```mermaid
sequenceDiagram
    actor User
    participant AI as Genie AI
    participant MCP as MCP Server
    participant API as Commerce API
    participant DB as MongoDB

    User->>AI: Confirm order
    AI->>MCP: Invoke place_order
    MCP->>API: Submit confirmation and order context

    API->>API: Authenticate user
    API->>API: Validate confirmation
    API->>API: Check expiry
    API->>API: Verify approvals
    API->>API: Validate cart and prices

    alt All validations pass
        API->>DB: Create order
        DB-->>API: Saved order
        API-->>MCP: Order success
        MCP-->>AI: Structured order result
        AI-->>User: Order confirmation
    else Validation fails
        API-->>MCP: Business error
        MCP-->>AI: Structured failure
        AI-->>User: Explain failure
    end
```

### Critical rule

An order is successful only after the Commerce API confirms that the order was actually created.

The AI must never tell the user that an order was placed merely because it generated a confirmation message.

---

# 20. 📍 Order Tracking Architecture

```mermaid
flowchart TD
    USER["User Requests Order Status"]

    USER --> AI["Genie AI or Traditional UI"]

    AI --> TOOL["track_order"]
    TOOL --> MCP["MCP Server"]

    MCP --> API["Commerce API"]

    API --> AUTH["Verify User and Order Ownership"]

    AUTH --> DB[("MongoDB Orders")]

    DB --> STATUS["Retrieve Current Order Status"]

    STATUS --> API
    API --> MCP
    MCP --> AI

    AI --> RESPONSE["Generate Status Response"]

    RESPONSE --> USER
```

### Example order lifecycle

```mermaid
stateDiagram-v2
    [*] --> Placed
    Placed --> Confirmed
    Confirmed --> Preparing
    Preparing --> ReadyForPickup
    ReadyForPickup --> OutForDelivery
    OutForDelivery --> Delivered

    Placed --> Cancelled
    Confirmed --> Cancelled
```

The actual simulator states and allowed transitions should match the order-status implementation.

---

# 21. 🌐 API Architecture and Endpoint Organization

The Commerce API exposes REST endpoints for the main business modules.

### Logical endpoint map

```text
/api
│
├── /health
│
├── /v1/auth
│   ├── POST /register
│   └── POST /login
│
├── /v1/restaurants
│   ├── GET /
│   └── GET /:restaurantId
│
├── /v1/menu
│   ├── GET /
│   └── GET /:restaurantId
│
├── /v1/cart
│   ├── GET /
│   ├── POST /items
│   ├── PATCH /items/:itemId
│   └── DELETE /items/:itemId
│
├── /v1/orders
│   ├── POST /preview
│   ├── POST /place
│   ├── GET /
│   ├── GET /:orderId
│   ├── GET /:orderId/track
│   └── POST /:orderId/cancel
│
└── /eval
    └── Evaluation endpoints
```

> This is a logical endpoint map. Confirm exact paths, HTTP methods, request schemas, and response formats against the implemented route files before treating it as an API contract.

### API design principles

- Use meaningful resource-oriented endpoints.
- Apply request validation.
- Use consistent status codes.
- Return predictable response structures.
- Enforce authentication and ownership.
- Keep business logic in service modules.
- Document endpoint contracts.

---

# 22. 🔒 Security Architecture

Security is applied at every service boundary.

```mermaid
flowchart TB
    REQUEST["Incoming Request"]

    REQUEST --> AUTH["Authentication"]
    AUTH --> VALIDATE["Input Validation"]
    VALIDATE --> ACCESS["Authorization"]
    ACCESS --> BUSINESS["Business Rule Validation"]
    BUSINESS --> DATABASE["Database Operation"]

    DATABASE --> RESPONSE["Controlled Response"]
```

### Security controls

| Area | Security responsibility |
|---|---|
| Authentication | Verify user identity |
| Passwords | Secure password hashing |
| JWT | Validate signed tokens and expiry |
| Authorization | Enforce user ownership |
| API validation | Validate input schemas |
| MCP | Authenticate and authorize tool execution |
| Database | Prevent unauthorized data access |
| AI | Protect against prompt injection and untrusted tool output |
| Secrets | Keep API keys and signing secrets out of source code |
| Pricing | Calculate authoritative totals on the server |
| Order approval | Enforce explicit approval at the backend |

### AI-specific security

- Treat user messages as untrusted input.
- Treat tool results as data, not executable instructions.
- Never allow prompt instructions to bypass commerce rules.
- Never expose credentials or internal secrets to the LLM.
- Validate tool arguments independently.
- Enforce order authorization outside the LLM.

---

# 23. ⚠️ Error Handling Architecture

All services should return predictable errors.

```mermaid
flowchart TD
    REQUEST["Incoming Request"]

    REQUEST --> SERVICE["Service Execution"]

    SERVICE --> RESULT{"Operation Successful?"}

    RESULT -- Yes --> SUCCESS["Return Success Response"]

    RESULT -- No --> ERROR["Error Handler"]

    ERROR --> TYPE{"Error Category"}

    TYPE --> VALIDATION["Validation Error"]
    TYPE --> AUTH["Authentication Error"]
    TYPE --> BUSINESS["Business Rule Error"]
    TYPE --> NOTFOUND["Resource Not Found"]
    TYPE --> NETWORK["External Service Error"]
    TYPE --> INTERNAL["Internal Server Error"]

    VALIDATION --> FORMAT["Standard Error Response"]
    AUTH --> FORMAT
    BUSINESS --> FORMAT
    NOTFOUND --> FORMAT
    NETWORK --> FORMAT
    INTERNAL --> FORMAT

    FORMAT --> CLIENT["Return Controlled Response"]
```

### Example standardized error

```json
{
  "success": false,
  "message": "Order confirmation has expired",
  "code": "ORDER_CONFIRMATION_EXPIRED"
}
```

The exact error envelope should be consistent across Commerce API and MCP adapters.

### Error handling principles

- Do not expose stack traces to clients.
- Preserve useful internal logs.
- Use stable machine-readable error codes.
- Distinguish business errors from system failures.
- Avoid silently converting failed operations into successful responses.
- Make retry behavior safe.

---

# 24. 🔁 End-to-End Request and Response Architecture

This is the complete lifecycle of an AI-powered food-ordering request.

## Forward direction — User to Database

```mermaid
flowchart TD
    USER(["👤 USER"])

    USER --> FRONTEND["Frontend Chat"]
    FRONTEND --> API["Genie API"]
    API --> GRAPH["LangGraph"]
    GRAPH --> CONTEXT["Context Node"]
    CONTEXT --> AGENT["Agent Node"]
    AGENT --> LLM["LLM Reasoning"]
    LLM --> TOOL["MCP Tool Selection"]
    TOOL --> MCP["MCP Server"]
    MCP --> COMMERCE["Commerce API"]
    COMMERCE --> VALIDATE["Business Validation"]
    VALIDATE --> SERVICE["Business Service"]
    SERVICE --> DB[("MongoDB")]
```

## Reverse direction — Database to User

```mermaid
flowchart BT
    DB[("MongoDB")]

    DB --> SERVICE["Business Service"]
    SERVICE --> COMMERCE["Commerce API"]
    COMMERCE --> MCP["MCP Server"]
    MCP --> TOOL["Structured Tool Result"]
    TOOL --> GRAPH["LangGraph"]
    GRAPH --> AGENT["Agent Node"]
    AGENT --> LLM["Response Generation"]
    LLM --> API["Genie API"]
    API --> FRONTEND["Frontend Chat"]
    FRONTEND --> USER(["👤 USER"])
```

### The most important architecture principle

**AI decides what operation to request. The MCP Server connects the agent to the operation. The Commerce API validates and executes the operation. MongoDB persists the business data.**

This separation ensures that AI reasoning does not replace trusted backend business logic.

---

# 25. 📊 Evaluation and Testing Architecture

Twiggy Genie needs testing at both individual-service and complete-workflow levels.

```mermaid
flowchart TB
    TEST["Backend Quality Assurance"]

    TEST --> UNIT["Unit Testing"]
    TEST --> INTEGRATION["Integration Testing"]
    TEST --> API["API Testing"]
    TEST --> MCP["MCP Tool Testing"]
    TEST --> AI["AI Workflow Testing"]
    TEST --> E2E["End-to-End Testing"]
    TEST --> SECURITY["Security Testing"]

    UNIT --> RESULT["Quality Validation"]
    INTEGRATION --> RESULT
    API --> RESULT
    MCP --> RESULT
    AI --> RESULT
    E2E --> RESULT
    SECURITY --> RESULT
```

### Testing responsibilities

| Test type | What it verifies |
|---|---|
| Unit | Individual business functions |
| Integration | Communication between modules |
| API | Endpoint behavior and validation |
| MCP | Tool registration, schemas, and execution |
| AI | Intent understanding and tool selection |
| Approval | Confirmation and rejection handling |
| E2E | Complete ordering workflow |
| Security | Authentication and authorization |

### Important real-world test cases

1. User registers and logs in.
2. User searches for vegetarian restaurants.
3. AI identifies dietary preferences.
4. AI searches restaurants and dishes.
5. AI adds a selected dish to the cart.
6. User views the cart through the traditional frontend.
7. Backend generates an accurate order preview.
8. AI detects a valid Hindi or English approval.
9. Backend persists approval state.
10. The order-placement gate validates authorization.
11. Commerce API creates the order.
12. Genie returns the actual order result.
13. User tracks the order.

Also test:

- Invalid authentication.
- Expired confirmation.
- Rejected confirmation.
- Missing restaurant selection.
- Unavailable dishes.
- Incorrect tool arguments.
- Duplicate requests.
- MCP server failure.
- Commerce API failure.
- Database failure.
- LLM timeout.
- Streaming interruption.

---

# 26. 🚀 Deployment Architecture

The backend services can be deployed independently while communicating through configured service URLs.

```mermaid
flowchart TB
    USER(["External Users"])

    USER --> FRONTEND["Next.js Hosting"]

    FRONTEND --> COMMERCE["Commerce API Deployment"]
    FRONTEND --> AI["Genie AI Deployment"]

    AI --> MCP["MCP Server Deployment"]

    MCP --> COMMERCE

    COMMERCE --> DB[("MongoDB Atlas")]

    AI --> LLM["External LLM Provider"]

    COMMERCE --> LOGS["Logging & Monitoring"]
    AI --> LOGS
    MCP --> LOGS
```

### Deployment responsibilities

**Commerce API**
- REST endpoint hosting.
- Database connectivity.
- JWT and application secrets.
- CORS configuration.
- Health checks.

**Genie AI**
- LLM provider credentials.
- Graph execution.
- Conversation context.
- Streaming response handling.
- MCP connectivity.

**MCP Server**
- Remote Streamable HTTP endpoint.
- Authentication.
- Tool registration.
- Commerce API connectivity.

**MongoDB Atlas**
- Persistent application data.
- Database access control.
- Backup and monitoring configuration.

---

# 27. ⚡ Reliability, Scalability, and Performance

```mermaid
flowchart TB
    BACKEND["Backend Reliability"]

    BACKEND --> API["API Performance"]
    BACKEND --> AI["AI Execution"]
    BACKEND --> DB["Database Performance"]
    BACKEND --> MCP["MCP Reliability"]
    BACKEND --> OBS["Observability"]

    API --> RATE["Rate Limiting"]
    API --> VALID["Efficient Validation"]

    AI --> TIMEOUT["Timeout Handling"]
    AI --> TOKEN["Token & Context Management"]

    DB --> INDEX["Database Indexing"]
    DB --> QUERY["Query Optimization"]

    MCP --> RETRY["Safe Retry Policies"]
    MCP --> ERROR["Tool Error Handling"]

    OBS --> LOG["Structured Logs"]
    OBS --> METRIC["Metrics"]
    OBS --> TRACE["Distributed Tracing"]
```

### Recommended engineering practices

- Use database indexes for frequently queried fields.
- Avoid unnecessary database round trips.
- Apply request timeouts.
- Add rate limits to sensitive endpoints.
- Use idempotency for operations where retries may create duplicate effects.
- Monitor LLM latency and token consumption.
- Keep logs correlated by request, user, and conversation identifiers.
- Make retries safe and bounded.
- Separate transient failures from permanent business failures.

---

# 28. 🔄 Complete Business Workflow — From User Request to Food Delivery

This diagram brings all major backend subsystems together.

```mermaid
flowchart TD
    START(["👤 User Opens Twiggy Genie"])

    START --> AUTH["Authentication"]

    AUTH --> METHOD{"Ordering Method"}

    METHOD --> TRAD["Traditional Commerce API"]
    METHOD --> AI["Genie AI Conversation"]

    TRAD --> SEARCH["Restaurant Discovery"]

    AI --> CONTEXT["Conversation Context"]
    CONTEXT --> AGENT["LangGraph Agent"]
    AGENT --> TOOL["MCP Tools"]

    TOOL --> SEARCH

    SEARCH --> MENU["Menu Discovery"]
    MENU --> CART["Cart Management"]

    CART --> PREVIEW["Order Preview"]

    PREVIEW --> APPROVAL["Explicit User Approval"]

    APPROVAL --> GATE["Backend Authorization Gate"]

    GATE --> PLACE["Order Placement"]

    PLACE --> DB[("MongoDB")]

    DB --> RESULT["Order Created"]

    RESULT --> TRACK["Order Tracking"]

    TRACK --> DELIVERY(["🍽️ Food Delivered"])
```

---

# 29. 📋 Backend Feature Inventory

| Module | Feature | Responsibility |
|---|---|---|
| Authentication | Registration | Create user account |
| Authentication | Login | Authenticate user |
| Authentication | JWT | Protect APIs |
| Restaurants | Discovery | Search restaurants |
| Restaurants | Filtering | Apply user criteria |
| Menu | Menu retrieval | Discover dishes |
| Cart | Add items | Update shopping cart |
| Cart | Quantity management | Modify cart contents |
| Cart | Cart retrieval | View authoritative cart |
| Orders | Preview | Calculate final order |
| Orders | Approval | Validate user authorization |
| Orders | Placement | Create confirmed order |
| Orders | Tracking | Retrieve order status |
| AI | Language understanding | Interpret requests |
| AI | Context management | Maintain conversation |
| AI | Agent orchestration | Decide tool execution |
| MCP | Tool registry | Expose commerce tools |
| MCP | Tool execution | Connect AI to Commerce API |
| Evaluation | Benchmarking | Test agent behavior |
| Database | Persistence | Store application information |

---

# 30. 🧭 Architecture Ownership and Source of Truth

One of the most important engineering principles is knowing which service owns each responsibility.

| Responsibility | Owning subsystem |
|---|---|
| User authentication | Commerce API |
| Restaurant information | Commerce API |
| Dish information | Commerce API |
| Cart data | Commerce API |
| Pricing calculations | Commerce API |
| Order creation | Commerce API |
| Order authorization | Commerce API |
| Natural-language understanding | Genie AI |
| Agent workflow | Genie AI / LangGraph |
| Conversation context | Genie AI |
| Tool discovery and execution interface | MCP Server |
| Persistent business records | MongoDB |
| User interface | Frontend |

### Critical architectural boundaries

1. Genie AI must not directly write commerce records into MongoDB.
2. MCP must not replace the Commerce API's business rules.
3. The frontend must not be trusted to calculate authoritative order totals.
4. The LLM must not bypass order authorization.
5. The Commerce API remains the source of truth for commerce data.
6. Tool results must accurately represent the result of actual backend execution.

---

# 31. 🏁 Final Backend Architecture — Complete System Blueprint

```mermaid
flowchart TB
    USER(["👤 CUSTOMER"])

    subgraph CLIENT["CLIENT LAYER"]
        WEB["Twiggy Genie Frontend"]
        EXTERNAL["External AI Assistants"]
    end

    subgraph INTELLIGENCE["INTELLIGENCE LAYER"]
        APIAI["Genie AI API"]
        GRAPH["LangGraph"]
        LLM["LLM"]
        STATE["Context & Conversation State"]
    end

    subgraph INTEGRATION["INTEGRATION LAYER"]
        TRANSPORT["MCP Streamable HTTP"]
        AUTH["MCP Authentication"]
        TOOLS["MCP Tool Registry"]
        EXEC["Tool Executor"]
    end

    subgraph BUSINESS["BUSINESS LAYER"]
        REST["Restaurant Services"]
        MENU["Menu Services"]
        CART["Cart Services"]
        ORDER["Order Services"]
        SECURITY["Business Authorization"]
    end

    subgraph DATA["DATA LAYER"]
        DB[("MongoDB Atlas")]
    end

    USER --> WEB
    USER --> EXTERNAL

    WEB <--> APIAI
    EXTERNAL <--> TRANSPORT

    APIAI --> GRAPH
    GRAPH <--> LLM
    GRAPH <--> STATE
    GRAPH <--> TRANSPORT

    TRANSPORT --> AUTH
    AUTH --> TOOLS
    TOOLS --> EXEC

    EXEC --> REST
    EXEC --> MENU
    EXEC --> CART
    EXEC --> ORDER

    REST --> DB
    MENU --> DB
    CART --> DB
    ORDER --> SECURITY
    SECURITY --> DB

    DB --> ORDER
    ORDER --> EXEC
    EXEC --> GRAPH
    GRAPH --> APIAI
    APIAI --> WEB
```

## Final architectural principles

| Principle | Meaning |
|---|---|
| Modular architecture | Independent business modules |
| Separation of concerns | Each service has a clear responsibility |
| AI orchestration | LangGraph controls agent execution |
| Standardized integration | MCP exposes reusable tools |
| Business authority | Commerce API validates operations |
| Persistent state | MongoDB stores business records |
| Secure execution | Every sensitive operation is validated |
| Observability | Operations can be traced and diagnosed |
| Reliability | Failures do not become false successes |
| Scalability | Services can evolve independently |

---

## Architecture in one sentence

**Twiggy Genie is an AI-powered food-commerce backend in which LangGraph understands and orchestrates user requests, MCP provides standardized tool execution, the Commerce API enforces business rules, and MongoDB maintains persistent commerce data.**

---

> **Document maintenance:** Update this architecture whenever a service boundary, API contract, MCP tool, database relationship, graph node, approval rule, or major business workflow changes.
>
> **Implementation status:** This document describes the system architecture and recorded capabilities. Confirm all file paths, endpoint contracts, database relationships, and implemented features against the current source code before marking them as production-ready.