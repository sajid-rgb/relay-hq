# Relay HQ — Backend API & Data Access Engine

The backend for **Relay HQ** is an enterprise-grade RESTful API built on **Node.js, Express, and PostgreSQL**. It is engineered specifically for multi-outlet Food & Beverage (F&B) operations, providing atomic concurrency-safe sales checkouts, pessimistic row-level locking for inventory management, strictly sequential receipt generation, granular Role-Based Access Control (RBAC), and multi-tenant store scoping.

---

## Table of Contents

1. [Architecture & Design Principles](#1-architecture--design-principles)
2. [Database Schema & Entity Relationship](#2-database-schema--entity-relationship)
3. [Setup & Installation Instructions](#3-setup--installation-instructions)
4. [Environment Configuration](#4-environment-configuration)
5. [Automated Testing & Concurrency Verification](#5-automated-testing--concurrency-verification)
6. [API Endpoints Reference](#6-api-endpoints-reference)
7. [Scaling Strategy & Architectural Evolution](#7-scaling-strategy--architectural-evolution)
8. [Architectural Deep-Dive Documents](#8-architectural-deep-dive-documents)

---

## 1. Architecture & Design Principles

The backend adheres to a strict **Layered Architecture** with unidirectional data flow and clear separation of concerns:

```text
HTTP Request
     │
     ▼
[ Middlewares ] ──────── JWT Authentication (`authenticate`)
     │                   Role-Based Authorization (`authorize`)
     │                   Anti-IDOR Outlet Scoping (`scopeToOutlet`)
     │                   Zod Schema Validation (`validate`)
     ▼
[ Controllers ] ──────── Request parsing, parameter sanitization,
     │                   HTTP status code mapping, JSON serialization
     ▼
[ Services ] ─────────── Core business rules, pricing resolution,
     │                   password hashing (bcrypt), transaction orchestration
     ▼
[ Repositories ] ─────── Data Access Layer (DAL), parameterized SQL,
     │                   row-level pessimistic locking (`SELECT ... FOR UPDATE`),
     │                   composite indexing, and database check constraints
     ▼
[ PostgreSQL ] ──────── Relational Database (ACID compliance)
```

### Core Concurrency & Business Rules

#### 1. Deadlock-Free Pessimistic Row Locking

During multi-item sales checkout, multiple cashiers may order overlapping items simultaneously. To prevent negative stock without causing database deadlocks:

1. Items in the checkout payload are automatically sorted by `menu_item_id`.
2. Each inventory row is locked in sorted order using:
   ```sql
   SELECT current_stock FROM inventory
   WHERE outlet_id = $1 AND menu_item_id = $2
   FOR UPDATE;
   ```
3. If `current_stock < requested_quantity`, the transaction rolls back cleanly with `400 Bad Request`.
4. The database enforces an explicit check constraint as an impenetrable safety net:
   ```sql
   CHECK (current_stock >= 0)
   ```

#### 2. Monotonically Sequential Receipt Numbers Per Outlet

Receipt numbers must be strictly sequential per store (`OUT-DT-000001`, `OUT-DT-000002`) for tax and audit compliance:

- A dedicated `receipt_counters` table tracks `last_number` per outlet.
- Increments execute inside the checkout ACID transaction under pessimistic row locks:
  ```sql
  SELECT last_number FROM receipt_counters WHERE outlet_id = $1 FOR UPDATE;
  ```
- Guarantees zero sequence gaps and no duplicate receipt numbers even under heavy concurrent load.

#### 3. Dynamic Effective Pricing Resolution

Master items define global default base prices. When items are assigned to outlets with optional price overrides, effective pricing is computed dynamically:

```sql
COALESCE(omi.override_price, mmi.base_price) AS "effectivePrice"
```

#### 4. Multi-Tenant Scoping & Anti-IDOR Security

- `scopeToOutlet` middleware inspects `req.params.outletId` and `req.body.outletId`.
- Users with role `CASHIER` or `OUTLET_MANAGER` attempting to access or transact on an unauthorized outlet are instantly rejected with `403 Forbidden`.
- **HQ Admin Checkout Restriction**: `POST /api/orders` strictly authorizes `['OUTLET_MANAGER', 'CASHIER']`. HQ Admins operate in preview mode, preventing phantom sales and cash drawer reconciliation discrepancies.

---

## 2. Database Schema & Entity Relationship

```mermaid
erDiagram
    outlets ||--o{ users : "employs"
    outlets ||--o{ outlet_menu_items : "assigns"
    outlets ||--o{ inventory : "tracks"
    outlets ||--o{ orders : "records"
    outlets ||--o| receipt_counters : "maintains"

    master_menu_items ||--o{ outlet_menu_items : "assigned as"
    master_menu_items ||--o{ inventory : "stocked as"
    master_menu_items ||--o{ order_items : "ordered as"

    orders ||--|{ order_items : "contains"

    outlets {
        int id PK
        varchar code UK "e.g. OUT-DT"
        varchar name
        text address
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    users {
        int id PK
        varchar email UK
        varchar password_hash
        varchar name
        varchar role "HQ_ADMIN | OUTLET_MANAGER | CASHIER"
        int outlet_id FK "Nullable for HQ_ADMIN"
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    master_menu_items {
        int id PK
        varchar sku UK
        varchar name
        varchar category "Food | Sides | Beverage | Dessert"
        numeric base_price
        text description
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    outlet_menu_items {
        int id PK
        int outlet_id FK
        int menu_item_id FK
        numeric override_price "Nullable override"
        boolean is_available
        timestamp created_at
        timestamp updated_at
    }

    inventory {
        int id PK
        int outlet_id FK
        int menu_item_id FK
        int current_stock "CHECK >= 0"
        int safety_stock "CHECK >= 0"
        timestamp updated_at
    }

    orders {
        int id PK
        int outlet_id FK
        varchar receipt_number UK
        numeric subtotal
        numeric tax
        numeric total_amount
        varchar status "COMPLETED | REFUNDED | CANCELLED"
        timestamp created_at
    }

    order_items {
        int id PK
        int order_id FK
        int menu_item_id FK
        varchar item_name
        int quantity "CHECK > 0"
        numeric unit_price
        numeric subtotal
    }

    receipt_counters {
        int outlet_id PK, FK
        int last_number
        timestamp updated_at
    }
```

### Table Dictionary & Indexes

1. **`outlets`**: `id`, `code` (Unique), `name`, `address`, `is_active`, `created_at`, `updated_at`.
2. **`users`**: `id`, `email` (Unique index), `password_hash`, `name`, `role`, `outlet_id` (FK $\rightarrow$ `outlets.id`), `is_active`.
3. **`master_menu_items`**: `id`, `sku` (Unique index), `name`, `category`, `base_price`, `description`, `is_active`.
4. **`outlet_menu_items`**: `id`, `outlet_id` (FK), `menu_item_id` (FK), `override_price`, `is_available`. Unique composite index on `(outlet_id, menu_item_id)`.
5. **`inventory`**: `id`, `outlet_id` (FK), `menu_item_id` (FK), `current_stock`, `safety_stock`. Unique composite index on `(outlet_id, menu_item_id)`. Check constraint `current_stock >= 0`.
6. **`orders`**: `id`, `outlet_id` (FK), `receipt_number` (Unique index), `subtotal`, `tax`, `total_amount`, `status`, `created_at`. Indexed on `(outlet_id, created_at DESC)`.
7. **`order_items`**: `id`, `order_id` (FK $\rightarrow$ `orders.id` ON DELETE CASCADE), `menu_item_id` (FK), `item_name`, `quantity`, `unit_price`, `subtotal`. Indexed on `order_id` and `menu_item_id`.
8. **`receipt_counters`**: `outlet_id` (PK, FK), `last_number`, `updated_at`.

---

## 3. Setup & Installation Instructions

### Option A: Running with Docker (Recommended)

From the repository root:

```bash
docker compose up --build server
```

The server will start listening on port `5000` inside the container (mapped to `5001` on host).

---

### Option B: Running Locally

#### 1. Install Dependencies

```bash
cd server
npm install
```

#### 2. Configure Environment

```bash
cp .env.example .env
```

Ensure your PostgreSQL instance is running and update credentials in `.env`.

#### 3. Run Database Migrations

```bash
npm run migrate
```

Executes DDL scripts creating tables, foreign keys, unique constraints, check constraints, and performance indexes.

#### 4. Seed Database

```bash
npm run seed
```

Seeds 3 Outlets (Downtown Flagship, Airport Terminal 3, Westfield Mall), master catalog items, price overrides, stock levels, pre-configured users, and initial order transactions.

#### 5. Start Development Server

```bash
npm run dev
```

Launches server with `nodemon` live-reload on `http://localhost:5001`.

---

## 4. Environment Configuration

| Variable         | Required     | Default       | Description                                                            |
| ---------------- | ------------ | ------------- | ---------------------------------------------------------------------- |
| `PORT`           | Optional     | `5000`        | HTTP port the Express server listens on                                |
| `NODE_ENV`       | Optional     | `development` | Runtime environment (`development`, `production`, `test`)              |
| `DATABASE_URL`   | **Required** | —             | PostgreSQL connection string (`postgres://user:pass@host:5432/dbname`) |
| `DATABASE_SSL`   | Optional     | `false`       | Enable SSL for remote cloud databases (e.g. Neon, AWS RDS)             |
| `JWT_SECRET`     | **Required** | —             | Cryptographic secret for signing JSON Web Tokens                       |
| `JWT_EXPIRES_IN` | Optional     | `1d`          | Expiry duration for issued JWT tokens                                  |

---

## 5. Automated Testing & Concurrency Verification

The backend includes an end-to-end automated test suite verifying security, RBAC, and database concurrency:

```bash
npm test
```

### Verification Scenarios Tested:

1. **Authentication & Token Issuance**: Validates bcrypt password verification, JWT payload extraction, and rejection of invalid credentials (401).
2. **Users Directory & Privacy**: Confirms `password_hash` is never exposed in user queries.
3. **RBAC & Anti-IDOR Outlet Scoping**: Validates that Cashiers cannot access HQ Admin endpoints (403), and verifies that Downtown Cashiers are blocked from transacting on Airport outlets (403).
4. **Outlet Pricing Overrides**: Verifies that Airport outlets receive the overridden price while Downtown outlets retain the base price.
5. **High-Concurrency Race Condition Test**:
   - Initializes an inventory item with **5 units** of stock.
   - Fires **10 simultaneous concurrent order requests** asynchronously.
   - **Result**: Exactly 5 orders succeed, exactly 5 orders fail with `400 Insufficient Stock`, remaining stock is exactly 0, and all 5 generated receipts have strictly sequential, unique numbers.

---

## 6. API Endpoints Reference

All authenticated routes require `Authorization: Bearer <TOKEN>`.

### Authentication & Users (`/api/auth`, `/api/users`)

- `POST /api/auth/register` — Register new user account.
- `POST /api/auth/login` — Login with email/password; returns JWT token & user profile.
- `GET /api/auth/me` — Return current authenticated user profile.
- `GET /api/users` — List staff directory. Query params: `?page=`, `?limit=`, `?role=`, `?outletId=`, `?search=`, `?all=true`.
- `GET /api/users/:id` — Retrieve user by ID.

### Outlets (`/api/outlets`)

- `POST /api/outlets` _(HQ_ADMIN)_ — Register new store outlet (`code`, `name`, `address`).
- `GET /api/outlets` — List all outlets (`?all=true`, `?page=`, `?limit=`).
- `GET /api/outlets/:id` — Get outlet details.
- `PATCH /api/outlets/:id` _(HQ_ADMIN)_ — Update outlet name, address, or operational status (`isActive`).

### Menu & Catalog (`/api/menu`)

- `POST /api/menu/master` _(HQ_ADMIN)_ — Create master catalog item (`sku`, `name`, `category`, `basePrice`, `description`).
- `GET /api/menu/master` — List master catalog items (`?page=`, `?limit=`, `?category=`, `?search=`, `?all=true`).
- `POST /api/menu/outlets/:outletId/assign` _(HQ_ADMIN)_ — Assign master item to outlet (`menuItemId`, `overridePrice`, `isAvailable`).
- `DELETE /api/menu/outlets/:outletId/assign/:itemId` _(HQ_ADMIN)_ — Remove item assignment from outlet.
- `GET /api/menu/outlets/:outletId` _(Scoped Staff, HQ_ADMIN)_ — Retrieve assigned outlet menu with effective prices, stock, search, and category filters (`?search=`, `?category=`, `?availableOnly=true`, `?page=`, `?limit=`).

### Inventory (`/api/inventory`)

- `POST /api/inventory/outlets/:outletId` _(HQ_ADMIN, OUTLET_MANAGER)_ — Restock or adjust item stock (`menuItemId`, `currentStock`, `safetyStock`).
- `GET /api/inventory/outlets/:outletId` _(Scoped Staff, HQ_ADMIN)_ — View outlet stock with low-stock flags (`?page=`, `?limit=`, `?all=true`).

### Sales & Orders (`/api/orders`)

- `POST /api/orders` _(CASHIER, OUTLET_MANAGER)_ — Execute checkout. Validates stock, locks rows, generates sequential receipt, deducts inventory.
- `GET /api/orders/:id` — Get order detail and frozen historical line items.
- `GET /api/orders/outlet/:outletId` _(Scoped Staff, HQ_ADMIN)_ — List orders for outlet (`?page=`, `?limit=`, `?search=`, `?status=`, `?startDate=`, `?endDate=`).

### Analytics & Reports (`/api/reports`)

- `GET /api/reports/summary` _(HQ_ADMIN)_ — High-level metrics (chain gross revenue, total orders, low-stock alerts, active stores).
- `GET /api/reports/revenue` _(HQ_ADMIN)_ — Total revenue grouped by outlet (`?startDate=`, `?endDate=`).
- `GET /api/reports/top-items` — Top 5 selling items chain-wide (or scoped to user outlet).
- `GET /api/reports/top-items/:outletId` _(Scoped Staff, HQ_ADMIN)_ — Top 5 selling items by volume and revenue for specific outlet.
