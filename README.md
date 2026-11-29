# Relay HQ — Fullstack Multi-Outlet F&B Management System

Relay HQ is an enterprise-grade, fullstack Food & Beverage (F&B) management platform engineered for restaurant chains, franchises, and multi-branch food businesses. It provides centralized headquarters governance, localized outlet menu and pricing overrides, real-time inventory tracking with race-condition prevention, a high-throughput Point of Sale (POS) terminal, sequential audit-proof receipt generation, role-based access control (RBAC), and executive financial analytics.

---

## Table of Contents
1. [Architecture Overview](#1-architecture-overview)
2. [Database Schema Explanation](#2-database-schema-explanation)
3. [Setup & Installation Instructions](#3-setup--installation-instructions)
4. [API Endpoints Reference](#4-api-endpoints-reference)
5. [Scaling Strategy & Architectural Evolution](#5-scaling-strategy--architectural-evolution)
6. [Pre-Seeded Demo Accounts](#6-pre-seeded-demo-accounts)
7. [Repository Structure](#7-repository-structure)

---

## 1. Architecture Overview

Relay HQ is architected with strict separation of concerns, high-density operational ergonomics, and robust concurrency safety:

```
[ Browser / POS Terminal ] (React 18 + Vite SPA, RTK Query, React Router v6)
           │
           │ HTTP / REST (JWT Bearer Token)
           ▼
[ Reverse Proxy / API Gateway ] (Nginx / Express Port 5001)
           │
  ┌────────┴───────────────────────────────────────────────────────┐
  │ Backend Application Layer (Node.js + Express)                  │
  │                                                                │
  │  [ Middlewares ] ─── JWT Auth, Zod Validation, RBAC, Anti-IDOR │
  │        │                                                       │
  │  [ Controllers ] ─── HTTP Parsing & Status Code Mapping       │
  │        │                                                       │
  │  [ Services ] ────── Business Logic & Pricing Resolution       │
  │        │                                                       │
  │  [ Repositories ] ── DAL, Raw SQL, Pessimistic Row Locking     │
  └────────┬───────────────────────────────────────────────────────┘
           │
           │ pg pool / Transaction Runner (`withTransaction`)
           ▼
[ Relational Data Layer ] (PostgreSQL 16)
```

### Core Architectural Pillars:
1. **Clean Layered Backend (`server/src/`)**:
   - **Routes**: Declarative routing with `authenticate`, `authorize(roles...)`, and `scopeToOutlet` middlewares.
   - **Controllers**: Request validation, status code mapping (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), and JSON responses.
   - **Services**: Business rules, atomic transaction orchestration, pricing resolution, and password hashing (`bcrypt`).
   - **Repositories**: Data Access Layer (DAL) utilizing parameterized SQL, row-level pessimistic locking (`SELECT ... FOR UPDATE`), and index optimization.
2. **Concurrency Safety & Atomic Checkout**:
   - Order checkout runs in a single ACID transaction (`BEGIN ... COMMIT`).
   - Line items are sorted by `menu_item_id` before locking to **prevent database deadlocks**.
   - Inventory rows are locked using pessimistic locking (`SELECT ... FOR UPDATE`), preventing negative stock under simultaneous checkout requests.
   - Dedicated `receipt_counters` table generates gapless, monotonically increasing receipt numbers per outlet (`OUT-DT-000001`, `OUT-DT-000002`).
3. **Multi-Tenant Scoping & Anti-IDOR Security**:
   - Cashiers and Outlet Managers are strictly scoped to their assigned `outletId`.
   - The `scopeToOutlet` middleware prevents Insecure Direct Object References (IDOR): requests targeting unauthorized outlets are rejected with `403 Forbidden`.
   - **HQ Admin POS Restriction**: HQ Admins operate in preview mode on POS terminals; order checkout is strictly restricted to store-level Cashiers and Managers to preserve physical cash drawer balances and audit integrity.
4. **Modular Frontend (`client/src/`)**:
   - Organized into isolated public (`routes/public/`) and private (`routes/private/`) route modules.
   - All 9 application views are lazy-loaded via `React.lazy()` with `<Suspense>` chunk splitting.
   - Redux Toolkit Query (RTK Query) handles normalized caching and automated tag invalidation (`MenuItem`, `Inventory`, `Order`, `Report`, `Outlet`).

---

## 2. Database Schema Explanation

The database schema is designed in PostgreSQL with strong relational integrity, foreign key cascades, unique constraints, and check constraints.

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
        varchar code UK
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
        int outlet_id FK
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

### Schema Entities & Data Dictionary:
- **`outlets`**: Physical restaurant branches (e.g., Downtown Flagship, Airport Terminal 3). Contains unique short codes (`OUT-DT`, `OUT-AP`) used for receipt prefixes.
- **`users`**: User accounts with bcrypt password hashes and role definitions (`HQ_ADMIN`, `OUTLET_MANAGER`, `CASHIER`). Foreign key `outlet_id` is nullable for `HQ_ADMIN`, mandatory for store staff.
- **`master_menu_items`**: Universal catalog managed by HQ. Holds the global `base_price`, SKU, and classification (`Food`, `Beverage`, `Dessert`, `Sides`).
- **`outlet_menu_items`**: Junction table assigning master items to outlets. Allows per-outlet `override_price` (e.g., airport surcharge) and `is_available` toggling. Effective price is computed as:
  ```sql
  COALESCE(omi.override_price, mmi.base_price) AS effective_price
  ```
- **`inventory`**: Store-level stock counts. Features a database-level `CHECK (current_stock >= 0)` constraint guaranteeing that concurrent checkout race conditions can never induce negative stock.
- **`orders`**: Transaction header recording monotonic sequential `receipt_number`, totals, tax rate, and timestamps.
- **`order_items`**: Historical line items capturing the item name and unit price frozen at the exact time of sale.
- **`receipt_counters`**: High-concurrency sequence table tracking `last_number` per outlet under pessimistic locks (`FOR UPDATE`).

---

## 3. Setup & Installation Instructions

### Prerequisites
- **Docker & Docker Compose** (Recommended), OR
- **Node.js** (v18 or v20 LTS) and **PostgreSQL** (v14+)

---

### Option A: Running with Docker Compose (Recommended)

1. **Clone the repository**:
   ```bash
   git clone <repo-url>
   cd relay-hq
   ```

2. **Launch all services**:
   ```bash
   docker compose up --build
   ```
   *This starts the PostgreSQL database, runs migrations and seed data, starts the Express API server on port `5001`, and serves the React client via Nginx on port `3000`.*

3. **Access the application**:
   - **Frontend UI**: [http://localhost:3000](http://localhost:3000)
   - **Backend API**: [http://localhost:5001/api](http://localhost:5001/api)
   - **Database**: `localhost:5432` (`fnb_management`)

---

### Option B: Local Manual Setup (Without Docker)

#### 1. Install Dependencies
```bash
# Install root, server, and client dependencies:
npm run install:all
```

#### 2. Configure Environment Variables
Create `server/.env` (refer to `server/.env.example`):
```env
PORT=5001
NODE_ENV=development
DATABASE_URL=postgres://postgres:postgres123@localhost:5432/fnb_management
DATABASE_SSL=false
JWT_SECRET=super_secret_jwt_key_for_development_purposes_only_123456
JWT_EXPIRES_IN=1d
```

#### 3. Run Migrations & Seed Sample Data
```bash
# Creates tables, foreign keys, constraints, and indexes:
npm run migrate

# Seeds outlets, catalog items, pricing overrides, stock, users, and orders:
npm run seed
```

#### 4. Run Automated Concurrency Tests
```bash
npm run test
```
*Validates authentication, anti-IDOR scoping, pricing overrides, and runs **10 simultaneous concurrent checkout requests** to test race-condition safety and sequential receipt generation.*

#### 5. Start Development Servers
```bash
# Start both Backend (5001) and Frontend (3000) concurrently:
npm run dev
```

---

## 4. API Endpoints Reference

All authenticated endpoints require the header: `Authorization: Bearer <JWT_TOKEN>`.

### Authentication & Users
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register staff (`name, email, password, role, outletId`) |
| `POST` | `/api/auth/login` | Public | Authenticate user & receive JWT token |
| `GET` | `/api/auth/me` | Authenticated | Retrieve current authenticated user profile |
| `GET` | `/api/users` | Authenticated | User directory (supports `?page=&limit=&role=&outletId=&search=`) |
| `GET` | `/api/users/:id` | Authenticated | Get user details with assigned outlet metadata |

### Outlets Management
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/outlets` | `HQ_ADMIN` | Create new outlet (`code, name, address`) |
| `GET` | `/api/outlets` | Authenticated | List all outlets (supports `?all=true&page=&limit=`) |
| `GET` | `/api/outlets/:id` | Authenticated | Get outlet by ID |
| `PATCH` | `/api/outlets/:id` | `HQ_ADMIN` | Update outlet info / active operational status |

### Master Catalog & Outlet Menu
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/menu/master` | `HQ_ADMIN` | Create master catalog item (`sku, name, category, basePrice`) |
| `GET` | `/api/menu/master` | Authenticated | List master catalog items (supports `?category=&search=&page=&limit=`) |
| `POST` | `/api/menu/outlets/:outletId/assign` | `HQ_ADMIN` | Assign master item to outlet with optional `overridePrice` |
| `DELETE` | `/api/menu/outlets/:outletId/assign/:itemId` | `HQ_ADMIN` | Remove item assignment from outlet |
| `GET` | `/api/menu/outlets/:outletId` | Scoped Staff / `HQ_ADMIN` | Get outlet menu with effective pricing, stock, categories, search (`?category=&search=&page=&limit=`) |

### Inventory Control
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/inventory/outlets/:outletId` | `HQ_ADMIN`, Scoped `OUTLET_MANAGER` | Restock/adjust item inventory (`menuItemId, currentStock, safetyStock`) |
| `GET` | `/api/inventory/outlets/:outletId` | Scoped Staff / `HQ_ADMIN` | View outlet stock with low-stock warnings (`?all=true&page=&limit=`) |

### Sales & Orders
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/orders` | Scoped `CASHIER`, `OUTLET_MANAGER` | Execute multi-item checkout (Pessimistic stock deduction + receipt) |
| `GET` | `/api/orders/:id` | Authenticated | Get order details with frozen historical line items |
| `GET` | `/api/orders/outlet/:outletId` | Scoped Staff / `HQ_ADMIN` | List orders for outlet (supports `?search=&status=&startDate=&endDate=&page=&limit=`) |

### Reporting & Analytics
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/reports/summary` | `HQ_ADMIN` | Chain-wide summary (revenue, transaction count, low-stock alerts) |
| `GET` | `/api/reports/revenue` | `HQ_ADMIN` | Revenue grouped by outlet (supports `?startDate=&endDate=`) |
| `GET` | `/api/reports/top-items` | Authenticated | Top 5 selling items chain-wide (or scoped to user outlet) |
| `GET` | `/api/reports/top-items/:outletId` | Scoped Staff / `HQ_ADMIN` | Top 5 selling items by volume and revenue for specific outlet |

---

## 5. Scaling Strategy & Architectural Evolution

### Target: 10 Outlets & 100,000 Transactions / Month

```text
Monthly Transactions: 100,000  (~3,333 orders/day)
Peak Rush Hours (80/20 Rule):  20 to 40 TPS burst capacity across all outlets
Storage Growth:                ~65 MB / month  (~800 MB / year)
```

### 1. Database Scaling:
- **PgBouncer Connection Pooling**: Deploy PgBouncer in transaction mode. Retains a steady pool of 20–30 physical connections while serving hundreds of concurrent POS terminals and Express workers.
- **Read-Write Splitting**: Writes (`POST /api/orders`, stock deductions) execute on the Primary node. Reads (POS menu browsing, analytics queries) run against asynchronous Read Replicas.
- **Table Partitioning**: Range-partition the `orders` and `order_items` tables by month on `created_at`. Enables partition pruning for fast index lookups and simple archival of historical tax years.

### 2. Reporting & Caching Performance:
- **Materialized Views**: Pre-aggregate daily outlet metrics (`SUM`, `COUNT`, `AVG`) into `mv_daily_outlet_sales`. Concurrently refreshed every 5–15 minutes via background cron workers.
- **Redis In-Memory Caching**: Cache computed store menus (`outlet_menu:{id}`) in Redis with 1-hour TTL. Invalidated immediately upon HQ price override or availability changes.
- **Real-Time Rolling Counters**: Redis atomic `HINCRBYFLOAT` counters maintain live daily sales without scanning relational tables.

### 3. Microservices Evolution (Domain Decomposition):
When breaking apart the monolith, services decompose along Domain-Driven Design boundaries:
- **Catalog & Menu Service**: High read-to-write ratio ($1000:1$), heavily cached via CDN/Redis.
- **Inventory Service**: Write-intensive, highly concurrent row-level locks.
- **Order & POS Service**: Mission-critical $99.99\%$ uptime SLA; register checkout remains available even if analytics or catalog editing is offline.
- **Reporting & BI Service**: Decoupled asynchronous consumer running over OLAP/ClickHouse.
- **Distributed Consistency**: Coordinated via an **Orchestrated Saga Pattern** with synchronous gRPC stock reservations and asynchronous Apache Kafka event streaming.

### 4. Offline POS Mode & Local KDS Architecture:
- Each store operates a **Local In-Store Edge Hub** (embedded SQLite / Node.js).
- POS terminals and Kitchen Display Systems (KDS) communicate over the local LAN via WebSockets, ensuring zero dependency on the public internet during outages.
- Receipts use machine-scoped composite keys (`OUT-DT-POS1-000101`) to eliminate sequence collisions.
- Upon reconnection, orders are replayed to HQ in batches using client UUID idempotency keys to prevent duplicate transactions.

---

## 6. Pre-Seeded Demo Accounts

The database comes pre-seeded with accounts to easily test Role-Based Access Control and multi-tenant scoping. All accounts share the password: `password123`.

| Email | Role | Outlet Scope | Capabilities |
|---|---|---|---|
| **`admin@hq.com`** | `HQ_ADMIN` | Global (All Outlets) | Full access: Outlets, Master Catalog, Pricing Overrides, Staff Directory, Executive Analytics. (POS checkout restricted to preview mode). |
| **`manager.dt@fnb.com`** | `OUTLET_MANAGER` | Downtown Flagship (`#1`) | Manage Downtown inventory stock levels, view Downtown orders, reports, and execute POS sales. |
| **`cashier.dt@fnb.com`** | `CASHIER` | Downtown Flagship (`#1`) | POS terminal checkout and receipt printing for Downtown store only. Blocked from inventory and admin settings. |
| **`cashier.ap@fnb.com`** | `CASHIER` | Airport Terminal 3 (`#2`) | POS terminal checkout for Airport store. Multi-tenant isolation blocks cross-store data access. |

*Tip: The web client includes a **1-Click Profile Switcher** in the top navigation bar to test role restrictions without logging in and out.*

---

## 7. Repository Structure

```text
relay-hq/
├── client/                               # Frontend Application (React 18 + Vite)
│   ├── src/
│   │   ├── routes/                       # Modular Routing
│   │   │   ├── public/                   # PublicRoute guard & public routes (/login)
│   │   │   ├── private/                  # PrivateRoute guard & protected routes (/pos, etc.)
│   │   │   └── AppRoutes.jsx             # Top-level route tree with Suspense code-splitting
│   │   ├── pages/                        # 9 Lazy-Loaded Dashboard & POS Views
│   │   ├── components/                   # Reusable Common & Layout Components
│   │   ├── store/api/apiSlice.js         # Redux Toolkit RTK Query API Slice
│   │   └── utils/                        # PDF Generators (Thermal Receipt & Analytics)
│   ├── nginx.conf                        # Production Nginx reverse proxy configuration
│   ├── Dockerfile                        # Multi-stage production build container
│   └── package.json
│
├── server/                               # Backend Application (Node.js + Express)
│   ├── src/
│   │   ├── controllers/                  # HTTP parsing and response handlers
│   │   ├── services/                     # Business logic & transaction orchestration
│   │   ├── repositories/                 # Data Access Layer (DAL) & SQL queries
│   │   ├── middlewares/                  # Auth (JWT), RBAC, Outlet Scope, Error Handling
│   │   ├── routes/                       # Express route definitions
│   │   ├── scripts/                      # DB migration (`migrate.js`) & seed (`seed.js`)
│   │   └── config/                       # DB connection pool & transaction helper
│   ├── tests/                            # Automated Concurrency & RBAC Test Suite
│   ├── docs/                             # In-Depth Architectural Documentation
│   │   ├── ERD.md                        # Entity Relationship Diagram & Schema Dictionary
│   │   ├── SCALING_STRATEGY.md           # 10 Outlets / 100k Monthly Orders Scaling Plan
│   │   ├── MICROSERVICES_EVOLUTION.md    # Domain Decomposition & Saga Pattern Guide
│   │   └── OFFLINE_POS_STRATEGY.md       # Offline POS & KDS LAN Mesh Strategy
│   ├── Dockerfile                        # Production Node 20 container
│   └── package.json
│
├── docker-compose.yml                    # Unified PostgreSQL, Server, and Client Orchestration
├── package.json                          # Root scripts (`npm run dev`, `npm run test`, etc.)
└── README.md                             # Global Documentation
```
