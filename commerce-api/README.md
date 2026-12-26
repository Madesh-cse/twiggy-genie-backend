# Twiggy Genie – Commerce API

**Core Food Commerce Backend | REST API Documentation**

The Twiggy Genie Commerce API is the central business layer responsible for authentication, restaurant discovery, menu retrieval, cart management, and order processing.

It provides structured REST APIs consumed by the Next.js frontend and the MCP server.

The Commerce API owns all critical business rules. AI services can request commerce operations, but the API independently validates every operation before executing it.

---

## 1. Overview

### Technology Stack

| Technology | Responsibility |
|---|---|
| Node.js | Runtime |
| TypeScript | Type safety |
| Express.js | REST API framework |
| MongoDB Atlas | Database |
| Mongoose | ODM and database modeling |
| Zod | Request validation |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Helmet | HTTP security headers |
| CORS | Cross-origin access |
| dotenv | Environment configuration |

### Core Responsibilities

- User registration and login.
- JWT authentication.
- User profile management.
- Restaurant discovery.
- Menu and dish discovery.
- Dietary preference validation.
- Allergen restriction validation.
- Cart management.
- Order preview.
- Order confirmation.
- Order placement.
- Order tracking.
- Order cancellation.
- Evaluation-token generation.

---

## 2. Architecture

```mermaid
flowchart TB
    F[Next.js Frontend]
    M[MCP Server]

    F --> R[Express REST API]
    M --> R

    R --> AUTH[Authentication Middleware]
    AUTH --> VAL[Zod Validation]
    VAL --> ROUTER[Module Router]

    ROUTER --> A[Auth Module]
    ROUTER --> REST[Restaurant Module]
    ROUTER --> MENU[Menu Module]
    ROUTER --> CART[Cart Module]
    ROUTER --> ORDER[Order Module]

    A --> DB[(MongoDB Atlas)]
    REST --> DB
    MENU --> DB
    CART --> DB
    ORDER --> DB

    style R fill:#dbeafe,stroke:#2563eb
    style DB fill:#f3e8ff,stroke:#9333ea
```

### Request Lifecycle

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Express Router
    participant A as Auth Middleware
    participant V as Validation
    participant S as Service
    participant D as MongoDB

    C->>R: HTTP Request
    R->>A: Verify JWT if protected
    A-->>R: Authenticated user
    R->>V: Validate request
    V-->>R: Validated input
    R->>S: Execute business operation
    S->>D: Database operation
    D-->>S: Database result
    S-->>R: Business result
    R-->>C: JSON response
```

---

## 3. Project Structure

```text
commerce-api/
│
├── src/
│   ├── config/
│   │   └── database.ts
│   │
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   └── validation.middleware.ts
│   │
│   ├── models/
│   │   ├── user.model.ts
│   │   ├── restaurant.model.ts
│   │   ├── dish.model.ts
│   │   ├── cart.model.ts
│   │   └── order.model.ts
│   │
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.routes.ts
│   │   │   ├── auth.controller.ts
│   │   │   ├── auth.service.ts
│   │   │   └── auth.schema.ts
│   │   │
│   │   ├── restaurants/
│   │   │   ├── restaurant.routes.ts
│   │   │   ├── restaurant.controller.ts
│   │   │   ├── restaurant.service.ts
│   │   │   └── restaurant.schema.ts
│   │   │
│   │   ├── menu/
│   │   ├── cart/
│   │   └── orders/
│   │
│   ├── routes/
│   │   └── index.ts
│   │
│   ├── utils/
│   ├── app.ts
│   └── server.ts
│
├── package.json
├── tsconfig.json
└── .env
```

*Adjust filenames to match the actual source tree if your implementation uses different names.*

---

# 4. Authentication Module

## Purpose

The authentication module manages user identity and protects private endpoints.

### Features

- User registration.
- User login.
- Password hashing.
- JWT generation.
- JWT verification.
- Current-user profile retrieval.
- Evaluation-token generation.

### Registration Flow

```mermaid
sequenceDiagram
    participant U as User
    participant API as Auth API
    participant V as Zod
    participant DB as MongoDB

    U->>API: POST /auth/register
    API->>V: Validate registration
    V-->>API: Valid input
    API->>DB: Check existing email
    DB-->>API: Email availability
    API->>API: Hash password using bcryptjs
    API->>DB: Create user
    DB-->>API: Created user
    API->>API: Generate JWT
    API-->>U: User and token
```

### Login Flow

```mermaid
sequenceDiagram
    participant U as User
    participant API as Auth API
    participant DB as MongoDB

    U->>API: POST /auth/login
    API->>DB: Find user by email
    DB-->>API: User record
    API->>API: Compare password hash
    API->>API: Generate JWT
    API-->>U: Authentication response
```

### Authentication Middleware

The authentication middleware:

1. Reads the Bearer token.
2. Verifies the JWT signature.
3. Extracts the user ID from the token subject.
4. Loads the authenticated identity into the request context.
5. Rejects missing or invalid tokens.

The user identity must come from the verified token, not an arbitrary user ID supplied in request arguments.

### User Profile

The current-user endpoint returns the authenticated user's profile without exposing the password hash.

Example profile:

```json
{
  "diet": "veg",
  "allergens": ["peanut"],
  "city": "Bengaluru",
  "budget": 500
}
```

---

# 5. Restaurant Discovery Module

## Purpose

Allows users and AI assistants to search restaurants based on location, cuisine, rating, price, and dietary preferences.

### Supported Search Capabilities

- City filtering.
- Cuisine filtering.
- Vegetarian-friendly filtering.
- Minimum rating.
- Maximum price.
- Sorting.
- Pagination.

### Restaurant Search Architecture

```mermaid
flowchart TD
    A[GET Restaurants] --> B[Validate Query]
    B --> C[Build MongoDB Query]
    C --> D[City Filter]
    D --> E[Cuisine Filter]
    E --> F[Diet Filter]
    F --> G[Rating and Price]
    G --> H[Sorting]
    H --> I[Pagination]
    I --> J[Return Results]
```

### Example API Request

```http
GET /api/v1/restaurants?city=Bengaluru&isPureVeg=true&maxPrice=300&page=1&limit=10
```

### Search Parameters

| Parameter | Description |
|---|---|
| `city` | Restaurant city |
| `cuisine` | Cuisine filter |
| `isPureVeg` | Vegetarian restaurant filter |
| `minRating` | Minimum rating |
| `maxPrice` | Maximum restaurant price |
| `page` | Current page |
| `limit` | Results per page |
| `sortBy` | Rating, price, or name |
| `sortOrder` | Ascending or descending |

Use the actual Zod schema and route implementation as the source of truth for supported parameters.

---

# 6. Menu and Dish Module

## Purpose

Retrieves available dishes for a selected restaurant.

### Features

- Restaurant-specific menus.
- Dish retrieval.
- Dish filtering.
- Dietary classification.
- Allergen metadata.
- Spice information.
- Price and availability.

### Menu Workflow

```mermaid
flowchart TD
    A[Get Menu Request] --> B[Validate Restaurant ID]
    B --> C[Find Restaurant]
    C --> D{Exists?}
    D -->|No| E[Return 404]
    D -->|Yes| F[Find Restaurant Dishes]
    F --> G[Apply Filters]
    G --> H[Return Menu]
```

### Example Request

```http
GET /api/v1/menu/:restaurantId
```

### Dish Data Considerations

The menu data is important for safe AI recommendations.

The system should distinguish:

- Vegetarian dishes.
- Egg-containing dishes.
- Non-vegetarian dishes.
- Jain-friendly dishes.
- Dishes containing allergens.
- Spice level.
- Dish availability.

Allergen checks should use actual dish metadata rather than relying only on descriptions or LLM-generated explanations.

---

# 7. Dietary and Allergen Validation

## Purpose

Enforce user food restrictions before items enter the cart or an order is placed.

### Supported Dietary Preferences

| Diet | Allowed food categories |
|---|---|
| Vegetarian | Vegetarian dishes |
| Eggetarian | Vegetarian and egg-containing dishes |
| Jain | Vegetarian dishes explicitly marked Jain-friendly |
| Non-vegetarian | Eligible vegetarian and non-vegetarian dishes |

### Allergen Alias Normalization

Common aliases are normalized:

| Input | Normalized value |
|---|---|
| `peanuts` | `peanut` |
| `milk` | `dairy` |
| `eggs` | `egg` |
| `tree_nuts` | `tree_nut` |

### Validation Flow

```mermaid
flowchart TD
    A[Add Dish to Cart] --> B[Load User Profile]
    B --> C[Load Dish Metadata]
    C --> D{Diet Compatible?}
    D -->|No| E[Reject Operation]
    D -->|Yes| F{Allergen Conflict?}
    F -->|Yes| E
    F -->|No| G[Continue Cart Validation]
    G --> H[Add Item]
```

**Important:** AI instructions are not a replacement for backend validation. The Commerce API is responsible for enforcing dietary and allergen rules.

---

# 8. Cart Management Module

## Purpose

Allows authenticated users to manage their selected dishes.

### Features

- Add item.
- View cart.
- Update quantity.
- Remove item.
- Clear cart.
- Calculate subtotal.
- Calculate final total.
- Validate dietary restrictions.
- Validate allergens.
- Validate budget.
- Enforce one-restaurant-per-cart.

### Cart Workflow

```mermaid
flowchart TD
    A[Cart Request] --> B[JWT Authentication]
    B --> C[Find User Cart]
    C --> D{Operation}

    D -->|Add| E[Validate Dish]
    D -->|Update| F[Update Quantity]
    D -->|Remove| G[Remove Item]
    D -->|View| H[Return Cart]
    D -->|Clear| I[Clear Cart]

    E --> J[Validate Diet and Allergens]
    J --> K[Validate Restaurant]
    K --> L[Calculate Totals]
    F --> L
    G --> L
    L --> M[Save Cart]
    M --> N[Return Cart]
```

### Cart Business Rules

1. Each cart belongs to one authenticated user.
2. A cart supports items from one restaurant.
3. The dish must exist and be available.
4. Dietary restrictions must be respected.
5. Allergen restrictions must be respected.
6. Quantities must be valid.
7. Cart totals must be calculated by the backend.
8. `totalItems` must count total quantities.

### Example Cart Structure

```json
{
  "items": [
    {
      "dish": "dish_id",
      "name": "Paneer Biryani",
      "price": 220,
      "quantity": 2
    }
  ],
  "totalItems": 2,
  "subtotal": 440
}
```

This is an illustrative response shape; confirm exact field names against the implemented schema.

---

# 9. Order Management Module

## Purpose

Provides a controlled checkout lifecycle from order preview to final order placement.

### Features

- Order preview.
- Price calculation.
- Delivery information.
- Estimated delivery time.
- Confirmation ID.
- Confirmation expiration.
- High-value approval.
- Order placement.
- Order history.
- Order details.
- Order tracking.
- Order cancellation.

## 9.1 Order Preview

Before placing an order, the API generates a preview.

The preview includes:

- Restaurant.
- Selected dishes.
- Quantities.
- Price details.
- Delivery information.
- Estimated delivery time.
- Confirmation information.
- High-value approval requirement.

### Preview Workflow

```mermaid
flowchart TD
    A[Preview Order Request] --> B[Authenticate User]
    B --> C[Retrieve Cart]
    C --> D[Validate Cart]
    D --> E[Calculate Pricing]
    E --> F[Calculate Delivery Details]
    F --> G[Generate Confirmation ID]
    G --> H[Set Expiration]
    H --> I{Total Above ₹2000?}
    I -->|Yes| J[Require Additional Approval]
    I -->|No| K[Standard Approval]
    J --> L[Return Preview]
    K --> L
```

## 9.2 Order Confirmation

The order confirmation mechanism protects against accidental or unauthorized order placement.

Important properties:

- Confirmation must be valid.
- Confirmation must not be expired.
- Confirmation must not have been used already.
- Confirmation must belong to the authenticated user.
- Required approvals must be satisfied.

The current implementation uses a 10-minute confirmation expiry.

## 9.3 High-Value Orders

Orders exceeding ₹2,000 require additional approval.

```mermaid
flowchart TD
    A[Order Preview] --> B{Total > ₹2000?}
    B -->|No| C[Standard Approval]
    B -->|Yes| D[Standard Approval]
    D --> E[Additional High-Value Approval]
    C --> F[Validate Confirmation]
    E --> F
    F --> G[Place Order]
```

## 9.4 Place Order

The place-order operation must independently validate confirmation and approval state.

### Order Placement Workflow

```mermaid
sequenceDiagram
    participant U as User / AI
    participant API as Commerce API
    participant DB as MongoDB

    U->>API: Request order placement
    API->>API: Authenticate user
    API->>DB: Find confirmation
    DB-->>API: Confirmation record
    API->>API: Validate expiry and usage
    API->>API: Validate required approvals
    API->>DB: Claim confirmation
    API->>DB: Create order
    API->>DB: Clear cart
    DB-->>API: Order created
    API-->>U: Order response
```

The confirmation must be claimed safely so that concurrent or repeated requests cannot create duplicate orders. The order creation and cart clearing should preserve data consistency.

## 9.5 Order Status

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

`CANCELLED` is terminal. The simulator advances the order through its supported status lifecycle.

---

# 10. Evaluation Token Endpoint

## Purpose

Creates an isolated evaluation user with a supplied food profile.

This endpoint is used by the evaluation framework to test different dietary preferences, allergens, cities, and budgets.

### Endpoint

```http
POST /api/eval/token
```

### Request

```json
{
  "diet": "veg",
  "allergens": ["peanut"],
  "city": "Bengaluru",
  "budget": 500
}
```

### Response

```json
{
  "token": "<evaluation-jwt>"
}
```

### Evaluation Flow

```mermaid
sequenceDiagram
    participant E as Evaluation Runner
    participant API as Commerce API
    participant DB as MongoDB
    participant G as Genie AI

    E->>API: Create evaluation token
    API->>DB: Create evaluation user
    DB-->>API: User created
    API->>API: Sign JWT
    API-->>E: Evaluation token
    E->>G: Send test intent with token
    G->>API: Retrieve user profile
    API-->>G: Evaluation profile
    G-->>E: Assistant response and execution
```

Use a fresh token and isolated conversation for every test to avoid shared state.

---

# 11. API Endpoint Reference

The following table summarizes the API capabilities. Confirm exact HTTP methods, route prefixes, and payload fields against the actual Express route definitions before treating this as an exhaustive endpoint contract.

| Module | Endpoint | Responsibility |
|---|---|---|
| Health | `/api/health` | Health check |
| Auth | `/api/v1/auth/register` | Register user |
| Auth | `/api/v1/auth/login` | Login user |
| Auth | `/api/v1/auth/me` | Retrieve current user |
| Evaluation | `/api/eval/token` | Create evaluation token |
| Restaurants | `/api/v1/restaurants` | Search restaurants |
| Menu | `/api/v1/menu` | Discover menu |
| Cart | `/api/v1/cart` | Cart operations |
| Orders | `/api/v1/orders` | Order operations |

The exact nested routes for cart and order operations should be documented from their route files.

---

# 12. Database and Models

The Commerce API uses MongoDB Atlas with Mongoose.

### Core Models

| Model | Responsibility |
|---|---|
| User | Authentication and profile |
| Restaurant | Restaurant information |
| Dish | Menu and food metadata |
| Cart | Current user cart |
| Order | Submitted order |
| Confirmation | Order confirmation state, if stored separately |

### Data Relationship

```mermaid
erDiagram
    USER ||--o| CART : owns
    USER ||--o{ ORDER : places
    RESTAURANT ||--o{ DISH : offers
    RESTAURANT ||--o{ ORDER : receives
    CART ||--o{ CART_ITEM : contains
    DISH ||--o{ CART_ITEM : references
    ORDER ||--o{ ORDER_ITEM : contains
    DISH ||--o{ ORDER_ITEM : references
```

### Database Seeding

The initial dataset contains:

| Collection | Seed records |
|---|---:|
| Restaurants | 120 |
| Dishes | 3,000 |

The database validation process checks dish-to-restaurant references. The initial seed verification reported zero invalid dish references.

---

# 13. Error Handling and Validation

The Commerce API uses structured validation and centralized error handling.

### Validation Responsibilities

- Required fields.
- Valid IDs.
- Valid quantities.
- Valid enum values.
- Valid pagination.
- Valid price filters.
- Authenticated ownership.
- Cart consistency.
- Dietary restrictions.
- Allergen restrictions.
- Order confirmation state.

### Error Handling Flow

```mermaid
flowchart TD
    A[Incoming Request] --> B[Validation]
    B --> C{Valid?}
    C -->|No| D[Validation Error]
    C -->|Yes| E[Business Logic]
    E --> F{Business Rule Pass?}
    F -->|No| G[Business Error]
    F -->|Yes| H[Success Response]
    D --> I[Central Error Middleware]
    G --> I
    H --> J[Return JSON]
    I --> K[Standard Error Response]
```

Do not expose stack traces, database internals, passwords, or secret values in production error responses.

---

# 14. Environment Variables

Create a local `.env` file:

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=<your-mongodb-connection-string>
JWT_SECRET=<your-jwt-secret>
```

Use the exact variable names defined by the current application configuration.

Never commit `.env` files or real credentials.

---

# 15. Installation and Local Development

### Prerequisites

- Node.js.
- npm.
- MongoDB Atlas account or local MongoDB.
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

### Start Production Build

```bash
npm start
```

Use the scripts configured in `package.json` if they differ from these examples.

### Health Check

```http
GET /api/health
```

Expected health response should confirm that the Commerce API is running.

---

# 16. Dataset Structure

The backend dataset is stored in:

```text
dataset/
├── restaurants.json
├── dishes.json
├── intents.json
└── README.md
```

The supported cities are:

- Bengaluru
- Mumbai
- Delhi
- Hyderabad
- Pune
- Chennai

The evaluation intents contain a profile, natural-language request, and expected outcome.

Example structure:

```json
{
  "id": 1,
  "profile": {
    "diet": "veg",
    "allergens": ["peanut"],
    "city": "Bengaluru"
  },
  "text": "Order something spicy under 300",
  "expect": {}
}
```

The actual dataset's `expect` structure is the source of truth for evaluation assertions.

---

# 17. Problems Solved

| Problem | Solution |
|---|---|
| User authentication | JWT authentication |
| Password security | bcryptjs hashing |
| Invalid API inputs | Zod validation |
| Restaurant discovery | Structured filters and pagination |
| Menu retrieval | Restaurant-linked dish discovery |
| Dietary restrictions | Backend compatibility validation |
| Allergen restrictions | Dish metadata validation |
| Mixed-restaurant cart | One-restaurant-per-cart rule |
| Incorrect cart totals | Backend-side calculation |
| Accidental orders | Preview and approval workflow |
| Repeated order placement | Confirmation validation and claiming |
| High-value order safety | Additional approval requirement |
| Dataset consistency | Seed validation and reference checks |
| AI evaluation | Isolated evaluation tokens |

---

# 18. Future Improvements

- Add API rate limiting.
- Add idempotency keys for order placement.
- Add stronger transactional consistency for checkout.
- Add comprehensive integration tests.
- Add request correlation IDs.
- Add structured production logging.
- Add monitoring and alerting.
- Improve restaurant search performance with indexes.
- Add inventory and dish availability synchronization.
- Improve allergen metadata validation.
- Add automated API documentation.
- Add pagination and query-performance tests.

---

# 19. Final Summary

The Commerce API is the source of truth for Twiggy Genie's food-ordering operations.

It owns authentication, restaurant discovery, menu retrieval, cart management, dietary and allergen validation, order preview, approval, and order placement.

The MCP server exposes these capabilities to AI assistants, while Genie AI interprets natural-language requests and orchestrates tool usage.

**Core engineering principle:**

The AI can recommend and request an operation, but the Commerce API independently validates and controls whether that operation is allowed.

**Technology:** Node.js · TypeScript · Express.js · MongoDB Atlas · Mongoose · Zod · JWT

**Service:** Twiggy Genie Commerce API
