# RIMS — Phase 2: System Design

## 1. System Architecture

RIMS uses a **layered Clean Architecture** over a 3-tier client–server deployment. The PHP/LAN three-tier model from Ch. 4 is preserved in spirit but realised as a modern SPA + stateless REST API + document database.

```
┌──────────────────────────────────────────────────────────────┐
│  PRESENTATION TIER  — React 19 + TypeScript + Vite SPA         │
│  Tailwind · shadcn/ui · React Router · TanStack Query · RHF+Zod│
│  (Vercel)                                                      │
└───────────────▲──────────────────────────────────────────────┘
                │  HTTPS / JSON  (JWT in Authorization header)
┌───────────────┴──────────────────────────────────────────────┐
│  APPLICATION TIER — Node.js + Express + TypeScript (Render)    │
│                                                                │
│   Routes ─▶ Middleware ─▶ Controller ─▶ Service ─▶ Repository  │
│   (HTTP)    (auth/rbac/    (HTTP I/O)    (business   (data      │
│             validate/rate)              rules)      access)    │
│                                                                │
│   Cross-cutting: errors · logger · audit-log · transactions    │
└───────────────▲──────────────────────────────────────────────┘
                │  Mongoose ODM (TLS)
┌───────────────┴──────────────────────────────────────────────┐
│  DATA TIER — MongoDB Atlas (replica set → transactions)        │
└──────────────────────────────────────────────────────────────┘
```

**Layer responsibilities (dependency rule points inward):**
- **Routes** — declare endpoints, attach middleware. No logic.
- **Middleware** — `authenticate` (verify JWT), `authorize(...perms)` (RBAC), `validate(schema)` (Zod), `rateLimit`, `errorHandler`.
- **Controller (MVC-C)** — parse the validated request, call the service, shape the HTTP response via the `ApiResponse` envelope. No business rules.
- **Service** — the business-rule core (transactions, invariants like BR-1..BR-6). Depends on repositories via interfaces (DIP).
- **Repository** — the only place that talks to Mongoose models. Encapsulates queries (Repository pattern), keeping services persistence-agnostic.
- **Models** — Mongoose schemas: shape, validation, indexes, hooks.

This satisfies **SOLID**: SRP (one concern per layer), OCP/DIP (services depend on repository abstractions), LSP/ISP (narrow typed interfaces per module).

---

## 2. ER Diagram

```mermaid
erDiagram
    USER ||--o{ SALE : "records"
    USER ||--o{ PURCHASE : "records"
    USER ||--o{ ACTIVITY_LOG : "generates"
    USER ||--o{ INVENTORY_MOVEMENT : "performs"

    CUSTOMER ||--o{ SALE : "places"

    PRODUCT ||--|| INVENTORY : "has stock"
    PRODUCT ||--o{ SALE_ITEM : "sold as"
    PRODUCT ||--o{ INVENTORY_MOVEMENT : "moved in"

    SALE ||--|{ SALE_ITEM : "contains"

    SUPPLIER ||--o{ PURCHASE : "supplies"
    PURCHASE ||--|{ PURCHASE_ITEM : "contains"
    PRODUCT ||--o{ PURCHASE_ITEM : "restocked as"

    USER {
        ObjectId _id PK
        string username UK
        string passwordHash
        string fullName
        string email UK
        enum role
        boolean isActive
        int failedLoginAttempts
        date lockUntil
        string refreshTokenHash
    }
    PRODUCT {
        ObjectId _id PK
        string name
        string category
        string description
        number sellingPrice
        number costPrice
        string imageUrl
        int reorderLevel
        boolean isActive
    }
    INVENTORY {
        ObjectId _id PK
        ObjectId product FK
        int quantityInStock
        date lastUpdated
    }
    INVENTORY_MOVEMENT {
        ObjectId _id PK
        ObjectId product FK
        enum type
        int quantity
        int balanceAfter
        string reason
        ObjectId performedBy FK
    }
    SUPPLIER {
        ObjectId _id PK
        string companyName
        string contactPerson
        string phone
        string email
        string address
        boolean isActive
    }
    CUSTOMER {
        ObjectId _id PK
        string fullName
        string phone
        string email
        string address
        number creditBalance
        boolean isActive
    }
    SALE {
        ObjectId _id PK
        string receiptNo UK
        ObjectId customer FK
        ObjectId soldBy FK
        number subTotal
        number vatAmount
        number totalAmount
        enum paymentMethod
        date saleDate
    }
    SALE_ITEM {
        ObjectId _id PK
        ObjectId sale FK
        ObjectId product FK
        string productName
        int quantity
        number unitPrice
        number subtotal
    }
    PURCHASE {
        ObjectId _id PK
        ObjectId supplier FK
        ObjectId receivedBy FK
        number totalAmount
        date purchaseDate
    }
    PURCHASE_ITEM {
        ObjectId _id PK
        ObjectId purchase FK
        ObjectId product FK
        int quantity
        number unitCost
    }
    ACTIVITY_LOG {
        ObjectId _id PK
        ObjectId user FK
        enum action
        string description
        string entityType
        ObjectId entityId
        string ipAddress
        date createdAt
    }
```

> Modeling notes: `sale_items` and `purchase_items` are kept as **separate collections** (per PDR §8 `sale_items`), not embedded, to support line-item reporting (top-selling products) efficiently. `inventory` is 1:1 with `product` for fast stock reads; movement history is append-only.

---

## 3. MongoDB Database Design (overview)

Full schemas, indexes, and validation are implemented in `server/src/models/*` and detailed in Phase 3 docs. Summary:

| Collection | Purpose | Key indexes |
|---|---|---|
| `users` | accounts, roles, auth state | `username` (unique), `email` (unique, sparse) |
| `products` | catalogue + pricing | `name+category` (unique), text index on `name,category` |
| `inventory` | current stock per product | `product` (unique) |
| `inventorymovements` | append-only stock ledger | `product+createdAt` |
| `suppliers` | supplier contacts | `companyName`, text index |
| `customers` | customer records | `phone`, text index on `fullName,phone,email` |
| `sales` | sale headers | `receiptNo` (unique), `saleDate`, `customer` |
| `saleitems` | sale line items | `sale`, `product` |
| `purchases` / `purchaseitems` | restock transactions | `supplier`, `purchaseDate` |
| `activitylogs` | audit trail | `user+createdAt`, `action` |

---

## 4. API Architecture

REST, versioned under `/api/v1`. Uniform JSON envelope:

```jsonc
// success
{ "success": true, "message": "…", "data": { … }, "meta": { "page": 1, "limit": 20, "total": 57 } }
// error
{ "success": false, "message": "…", "errors": [ { "field": "price", "message": "must be positive" } ] }
```

| Resource | Method & Path | Min permission |
|---|---|---|
| Auth | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me` | public / authenticated |
| Users | `GET/POST /users`, `GET/PATCH/DELETE /users/:id` | `user:*` |
| Products | `GET/POST /products`, `GET/PATCH/DELETE /products/:id` | `product:*` |
| Inventory | `GET /inventory`, `POST /inventory/stock-in`, `POST /inventory/adjust`, `GET /inventory/movements`, `GET /inventory/low-stock` | `inventory:*` |
| Suppliers | `GET/POST /suppliers`, `GET/PATCH/DELETE /suppliers/:id` | `supplier:*` |
| Customers | `GET/POST /customers`, `GET/PATCH/DELETE /customers/:id`, `GET /customers/:id/history` | `customer:*` |
| Sales (POS) | `POST /sales`, `GET /sales`, `GET /sales/:id`, `GET /sales/:id/receipt` | `sale:create` / `sale:read` |
| Reports | `GET /reports/:type` (+ `?format=pdf|excel`) | `report:read` |
| Dashboard | `GET /dashboard/summary`, `GET /dashboard/charts` | authenticated |

---

## 5. Backend Folder Structure

```
server/src/
├── config/          env loading, DB connection
├── constants/       roles, permissions, role→permission matrix, enums
├── shared/          framework-agnostic cross-cutting code
│   ├── errors/      AppError + typed subclasses
│   ├── http/        ApiResponse envelope, httpStatus codes
│   ├── utils/       asyncHandler, logger, pagination
│   └── types/       Express Request augmentation
├── utils/           password (bcrypt), jwt (sign/verify)
├── models/          9 Mongoose models + barrel
├── middlewares/     authenticate, authorize, validate, rateLimit, error, notFound
├── modules/         one folder per domain (vertical slice)
│   └── <module>/    repository · service · controller · routes · validation
├── services/        cross-module services (audit logging)
├── routes/          API router (mounts every module under /api/v1)
├── database/        seed script
├── app.ts           Express app assembly
└── server.ts        bootstrap (connect DB, listen)
```

Each domain module is a **vertical slice** following the identical 5-file shape, so adding Products/Inventory/etc. is mechanical.

---

## 6. UI Architecture (Phase 5 blueprint)

```
client/src/
├── app/            router, providers (QueryClient, Theme, Auth)
├── components/ui/  shadcn primitives
├── components/     shared widgets (DataTable, StatCard, charts, EmptyState…)
├── features/       auth · dashboard · products · inventory · suppliers
│                   · customers · pos · reports · users  (each: api/ hooks/ pages/ components/)
├── lib/            axios client (token refresh interceptor), utils, zod schemas
├── layouts/        AppShell (responsive sidebar), AuthLayout
└── hooks/          useAuth, useTheme, useDebounce
```
- **State:** TanStack Query for server state; React context for auth/theme. No global store needed.
- **Forms:** React Hook Form + Zod (schemas shared in shape with backend DTOs).
- **Icons:** `react-icons` only (no emojis).
- **States:** every data view implements loading (skeleton), empty, and error states; mutations surface toast notifications.

---

## 7. Permission Matrix

Roles map to permissions via a fixed matrix (`constants/roles.ts`). `✓` = granted.

| Permission | Administrator | Sales Clerk | Inventory Clerk |
|---|:---:|:---:|:---:|
| `user:create` `user:read` `user:update` `user:delete` | ✓ | | |
| `product:create` `product:update` `product:delete` | ✓ | | ✓ |
| `product:read` | ✓ | ✓ | ✓ |
| `inventory:read` `inventory:manage` | ✓ | | ✓ |
| `supplier:create` `supplier:update` `supplier:delete` `supplier:read` | ✓ | | ✓ |
| `customer:create` `customer:update` `customer:read` | ✓ | ✓ | |
| `customer:delete` | ✓ | | |
| `sale:create` | ✓ | ✓ | |
| `sale:read` | ✓ | ✓ | |
| `report:read` | ✓ | ✓ (sales only) | ✓ (inventory only) |
| `dashboard:read` | ✓ | ✓ | ✓ |
| `settings:manage` | ✓ | | |

> The Administrator is granted the full permission set programmatically (superset), so new permissions are auto-inherited.
