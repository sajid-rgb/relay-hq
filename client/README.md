# Relay HQ — Central Multi-Outlet Operations Console (Frontend)

The frontend for **Relay HQ** is a modern, high-density Single Page Application (SPA) built with **React 18, Vite, and Redux Toolkit Query (RTK Query)**. It provides a responsive, role-tailored dashboard designed for daily operational use by central HQ executives, store managers, and front-line cashiers.

---

## Table of Contents
1. [Design Philosophy & Ergonomics](#1-design-philosophy--ergonomics)
2. [Architecture & Code Organization](#2-architecture--code-organization)
3. [Routing, Route Guards & Code Splitting](#3-routing-route-guards--code-splitting)
4. [Core Operational Modules](#4-core-operational-modules)
5. [Setup & Installation Instructions](#5-setup--installation-instructions)
6. [State Management & API Integration](#6-state-management--api-integration)

---

## 1. Design Philosophy & Ergonomics

- **Operational Density**: Uses clean 1px borders, compact spacing, high-contrast status badges, and monospace fonts for SKUs, monetary amounts, and sequential receipts (`OUT-DT-000003`).
- **Grounded Enterprise Aesthetics**: Avoids distracting neon gradients, heavy animations, or bubbly shapes in favor of an ergonomic, reliable operational tool.
- **Fast Keyboard & Touch Interaction**: Optimized for point-of-sale registers with instant category switching, responsive search, and clear out-of-stock indicators.
- **1-Click Profile Switcher**: A persistent testing bar in the top navigation allows evaluators to seamlessly toggle between `HQ_ADMIN`, `OUTLET_MANAGER`, and `CASHIER` roles without logging in and out.

---

## 2. Architecture & Code Organization

The client application is organized into modular layers:

```text
client/src/
├── routes/                       # Dedicated Routing Layer
│   ├── public/                   # PublicRoute guard & public route declarations (/login)
│   ├── private/                  # PrivateRoute guard & protected dashboard routes
│   ├── AppRoutes.jsx             # Combined route tree wrapped in React.Suspense
│   └── index.js                  # Barrel export
├── pages/                        # 9 Lazy-Loaded Feature Modules
│   ├── auth/                     # LoginPage with password viewer toggle
│   ├── overview/                 # Executive KPIs, chain revenue table, quick ops
│   ├── pos/                      # POS Register, server-filtered catalog, cart drawer
│   ├── outlets/                  # Outlets directory & create/edit modals
│   ├── catalog/                  # Master Catalog SKUs, categories, base pricing
│   ├── outlet-menu/              # Store menu assignments, overrides, availability
│   ├── inventory/                # Stock balances, restock dialogs, safety alerts
│   ├── orders/                   # Receipts audit log with search, filters & thermal PDF
│   ├── reports/                  # Analytics, revenue bars, top items & executive PDF
│   └── staff/                    # User accounts directory & staff registration
├── components/                   # Reusable Components
│   ├── common/                   # Card, DataTable, OutletSelector, ReceiptModal
│   └── layout/                   # Header, Sidebar, Layout wrapper
├── context/                      # AuthContext (JWT storage, login/logout, role helpers)
├── store/                        # Redux Store & RTK Query API Slice (`apiSlice.js`)
├── utils/                        # Formatters, 80mm thermal receipt & report PDF generators
└── styles/                       # CSS design system (tokens, layout, typography)
```

---

## 3. Routing, Route Guards & Code Splitting

### Modular Route Separation
All routes are decoupled into dedicated public and private modules inside `src/routes/`:
- **`PublicRoute` Guard ([`src/routes/public/PublicRoute.jsx`](./src/routes/public/PublicRoute.jsx))**: Prevents already-authenticated users from seeing the `/login` page by redirecting them to their active session or requested destination.
- **`PrivateRoute` Guard ([`src/routes/private/PrivateRoute.jsx`](./src/routes/private/PrivateRoute.jsx))**:
  - Validates authentication state, redirecting unauthenticated users to `/login`.
  - Enforces `ROLE_ALLOWED_ROUTES` lookup: users navigating to routes outside their permission scope are redirected to their default landing dashboard (`RoleDefaultRedirect`: `/pos` for Cashier, `/inventory` for Manager, `/overview` for HQ Admin).
  - Wraps the route with the persistent `<Layout />` (Sidebar + Header).

### Lazy-Loading & Code-Splitting
All page components are imported dynamically using `React.lazy()`:
```javascript
const PosPage = lazy(() => import('../../pages/pos/PosPage').then(m => ({ default: m.PosPage })));
```
Vite compiles each page into an independent, lightweight bundle:
- `LoginPage`: **4.9 kB**
- `OverviewPage`: **6.2 kB**
- `OrdersPage`: **7.2 kB**
- `StaffPage`: **8.3 kB**
- `MasterCatalogPage`: **7.8 kB**
- `OutletsPage`: **8.4 kB**
- `InventoryPage`: **11.2 kB**
- `OutletMenuPage`: **11.8 kB**
- `PosPage`: **15.7 kB**
- `ReportsPage`: **44.4 kB**

Inside `Layout.jsx`, `<Outlet />` is wrapped in `<Suspense fallback={<PageLoader />}>`. When switching between tabs, the sidebar and header remain fixed and steady without flickering.

---

## 4. Core Operational Modules

### A. POS Terminal Register (`/pos`)
- **Server-Side Catalog Filtering**: Sends `category`, `search` (300ms debounced), `page`, and `limit` to the backend.
- **Dynamic Categories Bar**: Queries distinct categories assigned to the outlet so filter tabs remain populated regardless of the active filter.
- **Real-Time Stock Flags**: Displays available stock units and disables out-of-stock items.
- **HQ Admin Preview Mode**: When an `HQ_ADMIN` views the POS register, the checkout button is replaced with an informational banner:
  > 🛡️ *HQ Admin Preview Mode — Point-of-sale checkout is restricted to outlet cashiers and managers.*
- **Thermal Receipt Modal**: Immediately upon cashier checkout, an 80mm monospace thermal receipt modal renders with print/download actions.

### B. Receipts & Order History (`/orders`)
- **Multi-Parameter Server Filtering**: Filter transactions by text search (receipt number or item name), order status (`COMPLETED`, `REFUNDED`, `CANCELLED`), and date ranges (`startDate` to `endDate`).
- **80mm Thermal Receipt Generator**: Instant download of client-generated PDF receipts styled as authentic thermal slips (80mm width, dashed dividers, monospace font).

### C. Financial Analytics & Reports (`/reports`)
- **Revenue Distribution**: Comparative bar visualizer comparing sales across all outlets.
- **Top 5 Best-Selling Items**: Ranked by sales volume and gross revenue per outlet.
- **Executive PDF Exporter**: One-click generation of a branded executive analytics PDF report containing chain revenue summaries, top items, and date filters.

### D. Master Catalog & Outlet Pricing (`/master-catalog`, `/outlet-menu`)
- **HQ Master Catalog**: Global register of food, beverages, sides, and desserts with base prices.
- **Outlet Overrides**: Assign master items to individual stores, configure custom price overrides (e.g., airport markup), or toggle availability on/off.

### E. Inventory & Restock Control (`/inventory`)
- Real-time stock counts per item at each outlet.
- Visual warning badges when stock falls below safety stock threshold (`current_stock <= safety_stock`).
- Restock modal allowing managers to adjust stock counts.

### F. Staff Directory & RBAC Security (`/staff`)
- User directory with role filtering and outlet assignment.
- Staff registration form with role selection (`HQ_ADMIN`, `OUTLET_MANAGER`, `CASHIER`) and password visibility toggle (`Eye` / `EyeOff`).

---

## 5. Setup & Installation Instructions

### Option A: Running with Docker (Recommended)
From the repository root:
```bash
docker compose up --build client
```
Builds the multi-stage Nginx container and serves the app on `http://localhost:3000`.

---

### Option B: Running Locally

#### 1. Install Dependencies
```bash
cd client
npm install
```

#### 2. Start Development Server
```bash
npm run dev
```
Starts the Vite dev server on `http://localhost:3000`. API requests to `/api` are automatically proxied to the backend on `http://localhost:5001`.

#### 3. Production Build
```bash
npm run build
```
Compiles code-split chunks and assets into `client/dist`.

#### 4. Preview Production Build Locally
```bash
npm run preview
```

---

## 6. State Management & API Integration

The application uses **Redux Toolkit Query (RTK Query)** in [`src/store/api/apiSlice.js`](./src/store/api/apiSlice.js) for normalized caching, deduplication, and automated cache tag invalidation:

| Tag Type | Invalidation Trigger | Endpoints Re-fetched |
|---|---|---|
| **`MenuItem`** | Master item created, item assigned/unassigned, price override modified | `getMasterMenu`, `getOutletMenu` |
| **`Inventory`** | Stock adjusted/restocked, order checked out | `getOutletInventory` |
| **`Order`** | New sale completed on POS | `getOrdersByOutlet`, `getOrderById` |
| **`Report`** | Order checked out | `getHqSummaryReport`, `getRevenueByOutlet`, `getTopItemsByOutlet` |
| **`Outlet`** | Outlet created, outlet status toggled | `getOutlets`, `getOutletById` |

### Authentication State & LocalStorage
- User token is stored in `localStorage` under `relay_token`.
- Axios/fetch requests inject `Authorization: Bearer <token>` automatically via `prepareHeaders` in RTK Query.
- 401 Unauthorized responses trigger automatic cleanup and redirect to `/login`.
