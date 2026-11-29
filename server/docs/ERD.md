# Entity Relationship Diagram (ERD) & Schema Documentation

## 1. Visual Entity Relationship Diagram

```mermaid
erDiagram
    OUTLET ||--o{ OUTLET_MENU_ITEM : "assigns"
    OUTLET ||--o{ INVENTORY : "tracks stock"
    OUTLET ||--o{ ORDERS : "generates sales"
    OUTLET ||--|| RECEIPT_COUNTER : "maintains sequence"

    MASTER_MENU_ITEM ||--o{ OUTLET_MENU_ITEM : "distributed to"
    MASTER_MENU_ITEM ||--o{ INVENTORY : "stocked in"
    MASTER_MENU_ITEM ||--o{ ORDER_ITEM : "sold in"

    ORDERS ||--|{ ORDER_ITEM : "contains"

    OUTLET {
        int id PK
        string code UK "Unique business code (e.g. OUT-DT)"
        string name "Outlet display name"
        text address "Physical location"
        boolean is_active "Operational status"
        timestamp created_at
        timestamp updated_at
    }

    MASTER_MENU_ITEM {
        int id PK
        string sku UK "Unique Stock Keeping Unit"
        string name "Item Name"
        text description
        string category "Food, Beverage, Dessert, etc."
        numeric base_price "HQ standard price >= 0"
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }

    OUTLET_MENU_ITEM {
        int id PK
        int outlet_id FK "References outlets(id)"
        int menu_item_id FK "References master_menu_items(id)"
        numeric override_price "Nullable: outlet override price"
        boolean is_available "Item availability at this outlet"
        timestamp created_at
        timestamp updated_at
    }

    INVENTORY {
        int id PK
        int outlet_id FK "References outlets(id)"
        int menu_item_id FK "References master_menu_items(id)"
        int current_stock "Non-negative: CHECK (current_stock >= 0)"
        int safety_stock "Threshold for low-stock alerts"
        timestamp updated_at
    }

    RECEIPT_COUNTER {
        int outlet_id PK, FK "References outlets(id)"
        int last_number "Monotonically increasing integer"
        string prefix "Receipt prefix (e.g. OUT-DT)"
    }

    ORDERS {
        int id PK
        int outlet_id FK "References outlets(id)"
        string receipt_number "Unique per outlet: e.g. OUT-DT-000042"
        numeric subtotal "Sum of line item subtotals"
        numeric tax "Tax amount"
        numeric total_amount "subtotal + tax"
        string status "COMPLETED, CANCELLED, REFUNDED"
        timestamp created_at
    }

    ORDER_ITEM {
        int id PK
        int order_id FK "References orders(id)"
        int menu_item_id FK "References master_menu_items(id)"
        string item_name "Snapshot of name at time of purchase"
        int quantity "Must be > 0"
        numeric unit_price "Snapshot of effective price at purchase"
        numeric subtotal "quantity * unit_price"
    }
```

---

## 2. Relational Schema Data Dictionary

### `outlets`
Stores physical outlet locations managed by central HQ.
- **`id`** (`SERIAL PRIMARY KEY`): Unique internal identifier.
- **`code`** (`VARCHAR(30) UNIQUE NOT NULL`): Short alphanumeric code (e.g. `OUT-DT`, `OUT-AP`).
- **`name`** (`VARCHAR(150) NOT NULL`): Outlet name.
- **`is_active`** (`BOOLEAN DEFAULT true`): Whether the outlet can currently trade.

### `master_menu_items`
Central catalog managed exclusively by HQ.
- **`id`** (`SERIAL PRIMARY KEY`): Unique identifier.
- **`sku`** (`VARCHAR(50) UNIQUE NOT NULL`): Central product code.
- **`base_price`** (`NUMERIC(10, 2) NOT NULL CHECK (base_price >= 0)`): Default retail price.
- **`category`** (`VARCHAR(50) NOT NULL`): Menu grouping (Food, Beverage, Sides, etc.).

### `outlet_menu_items`
Assigns catalog items to specific outlets with optional price overrides.
- **`outlet_id`**, **`menu_item_id`**: Foreign keys with `ON DELETE CASCADE`.
- **`override_price`** (`NUMERIC(10, 2) CHECK (override_price >= 0)`): If present, takes precedence over `master_menu_items.base_price`.
- **`UNIQUE(outlet_id, menu_item_id)`**: Ensures an item can only be assigned once per outlet.
- **Effective Price Calculation**:
  ```sql
  COALESCE(omi.override_price, mmi.base_price) AS effective_price
  ```

### `inventory`
Tracks stock quantity per item per outlet.
- **`current_stock`** (`INT NOT NULL DEFAULT 0 CHECK (current_stock >= 0)`): Database check constraint strictly guarantees stock cannot go negative.
- **`safety_stock`** (`INT NOT NULL DEFAULT 5`): Alert threshold.
- **`UNIQUE(outlet_id, menu_item_id)`**: One inventory record per outlet-item pair.

### `receipt_counters`
Maintains gap-free, sequential receipt counters per outlet under concurrent loads.
- **`outlet_id`** (`PRIMARY KEY`): Dedicated counter row per outlet.
- **`last_number`** (`INT NOT NULL DEFAULT 0`): Incremented atomically within transactions using `FOR UPDATE`.

### `orders` & `order_items`
- **`UNIQUE(outlet_id, receipt_number)`**: Enforces uniqueness per outlet.
- **Immutable Financial Snapshots**: `order_items` stores historical `item_name`, `unit_price`, and `subtotal` at time of sale so future master menu price updates never alter past receipts.

---

## 3. Database Indexes

| Index Name | Table | Columns | Purpose |
|---|---|---|---|
| **Outlets & Locations** | | | |
| `idx_outlets_is_active` | `outlets` | `(is_active)` | Fast filtering of trading stores vs suspended kiosks in HQ summaries |
| **Master Catalog** | | | |
| `idx_master_menu_category` | `master_menu_items` | `(LOWER(category))` | Fast filtering of menu items by category (e.g. 'Food', 'Beverage') |
| `idx_master_menu_category_active` | `master_menu_items` | `(LOWER(category), is_active)` | Composite index for active item category browsing |
| `idx_master_menu_is_active` | `master_menu_items` | `(is_active)` | Fast retrieval of active catalog items |
| `idx_master_menu_name` | `master_menu_items` | `(name)` | Accelerates alphabetical ordering and search on master catalog |
| **Outlet Menus** | | | |
| `idx_outlet_menu_outlet_id` | `outlet_menu_items` | `(outlet_id)` | Fast lookup when outlet fetches its assigned menu |
| `idx_outlet_menu_item_id` | `outlet_menu_items` | `(menu_item_id)` | Foreign key reverse lookup & ON DELETE CASCADE optimization |
| `idx_outlet_menu_available` | `outlet_menu_items` | `(outlet_id, is_available)` | High-performance POS menu queries filtering active sales items |
| **Inventory & Stock** | | | |
| `idx_inventory_lookup` | `inventory` | `(outlet_id, menu_item_id)` | Fast lock acquisition (`FOR UPDATE`) during multi-item checkouts |
| `idx_inventory_menu_item_id` | `inventory` | `(menu_item_id)` | Foreign key reverse lookup for master menu deletions & cascades |
| `idx_inventory_outlet_stock` | `inventory` | `(outlet_id, current_stock)` | Fast range checks and shelf inventory sorting |
| `idx_inventory_low_stock` | `inventory` | `(current_stock, safety_stock)` | Instant evaluation of chain-wide low-stock alerts without full table scan |
| **Orders & Transactions** | | | |
| `idx_orders_outlet_created` | `orders` | `(outlet_id, created_at DESC)` | Primary pagination index for outlet order history and receipts |
| `idx_orders_created_at` | `orders` | `(created_at DESC)` | Global date-range filtering for chain-wide executive reports |
| `idx_orders_created_amount` | `orders` | `(created_at, total_amount)` | Covering index for high-speed gross revenue calculations |
| `idx_orders_receipt_number` | `orders` | `(receipt_number)` | Chain-wide lookup of transactions by receipt number |
| `idx_orders_status` | `orders` | `(status)` | Filter orders by operational status (`COMPLETED`, `CANCELLED`) |
| **Order Line Items** | | | |
| `idx_order_items_order_id` | `order_items` | `(order_id)` | Fast join when loading order receipts and transaction details |
| `idx_order_items_menu_item_id`| `order_items` | `(menu_item_id)` | Optimizes Top 5 selling items aggregation across all outlets |
| `idx_order_items_order_menu` | `order_items` | `(order_id, menu_item_id)` | Composite index for order line item verification |
| `idx_order_items_sales_perf` | `order_items` | `(menu_item_id, quantity, subtotal)` | Index-only scan optimization for product performance aggregations |
| **Users & RBAC** | | | |
| `idx_users_lower_email` | `users` | `(LOWER(email))` | Functional index for instant case-insensitive login lookups |
| `idx_users_outlet_id` | `users` | `(outlet_id)` | Foreign key index for multi-tenant outlet user lookups |
| `idx_users_role` | `users` | `(role)` | Filter staff directory by role (`HQ_ADMIN`, `OUTLET_MANAGER`, `CASHIER`) |
| `idx_users_role_outlet` | `users` | `(role, outlet_id)` | Composite index for scoped staff directory lookups |
