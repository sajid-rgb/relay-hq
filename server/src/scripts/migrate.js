const { withTransaction } = require('../config/db');

const migrate = async () => {
  console.log('Running database migrations for F&B Management System...');

  const schemaSql = `
    -- 1. Outlets Table
    CREATE TABLE IF NOT EXISTS outlets (
      id SERIAL PRIMARY KEY,
      code VARCHAR(30) UNIQUE NOT NULL,
      name VARCHAR(150) NOT NULL,
      address TEXT,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    -- 2. Master Menu Items Table (HQ Master Catalog)
    CREATE TABLE IF NOT EXISTS master_menu_items (
      id SERIAL PRIMARY KEY,
      sku VARCHAR(50) UNIQUE NOT NULL,
      name VARCHAR(150) NOT NULL,
      description TEXT,
      category VARCHAR(50) NOT NULL,
      base_price NUMERIC(10, 2) NOT NULL CHECK (base_price >= 0),
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    -- 3. Outlet Menu Items Table (HQ assigns items to outlet with optional price override)
    CREATE TABLE IF NOT EXISTS outlet_menu_items (
      id SERIAL PRIMARY KEY,
      outlet_id INT NOT NULL REFERENCES outlets(id) ON DELETE CASCADE,
      menu_item_id INT NOT NULL REFERENCES master_menu_items(id) ON DELETE CASCADE,
      override_price NUMERIC(10, 2) CHECK (override_price IS NULL OR override_price >= 0),
      is_available BOOLEAN DEFAULT true,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT uq_outlet_menu_item UNIQUE (outlet_id, menu_item_id)
    );

    -- 4. Inventory Table (Stock tracked per outlet per menu item, preventing negative stock)
    CREATE TABLE IF NOT EXISTS inventory (
      id SERIAL PRIMARY KEY,
      outlet_id INT NOT NULL REFERENCES outlets(id) ON DELETE CASCADE,
      menu_item_id INT NOT NULL REFERENCES master_menu_items(id) ON DELETE CASCADE,
      current_stock INT NOT NULL DEFAULT 0 CHECK (current_stock >= 0),
      safety_stock INT NOT NULL DEFAULT 5 CHECK (safety_stock >= 0),
      updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT uq_outlet_inventory UNIQUE (outlet_id, menu_item_id)
    );

    -- 5. Receipt Counters Table (Strict sequential receipts per outlet under concurrency)
    CREATE TABLE IF NOT EXISTS receipt_counters (
      outlet_id INT PRIMARY KEY REFERENCES outlets(id) ON DELETE CASCADE,
      last_number INT NOT NULL DEFAULT 0,
      prefix VARCHAR(20) NOT NULL DEFAULT 'REC'
    );

    -- 6. Sales Orders Table
    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      outlet_id INT NOT NULL REFERENCES outlets(id) ON DELETE RESTRICT,
      receipt_number VARCHAR(60) NOT NULL,
      subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
      tax NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (tax >= 0),
      total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
      status VARCHAR(20) NOT NULL DEFAULT 'COMPLETED',
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT uq_outlet_receipt_num UNIQUE (outlet_id, receipt_number)
    );

    -- 7. Order Line Items Table
    CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      menu_item_id INT NOT NULL REFERENCES master_menu_items(id) ON DELETE RESTRICT,
      item_name VARCHAR(150) NOT NULL,
      quantity INT NOT NULL CHECK (quantity > 0),
      unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
      subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0)
    );

    -- 8. Users Table 
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(30) NOT NULL CHECK (role IN ('HQ_ADMIN', 'OUTLET_MANAGER', 'CASHIER')),
      outlet_id INT REFERENCES outlets(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
    );

    -- =======================================================
    -- ENTERPRISE PERFORMANCE DATABASE INDEXES
    -- =======================================================

    -- 1. Outlets Indexes
    CREATE INDEX IF NOT EXISTS idx_outlets_is_active ON outlets(is_active);

    -- 2. Master Menu Items Indexes
    CREATE INDEX IF NOT EXISTS idx_master_menu_category ON master_menu_items(LOWER(category));
    CREATE INDEX IF NOT EXISTS idx_master_menu_category_active ON master_menu_items(LOWER(category), is_active);
    CREATE INDEX IF NOT EXISTS idx_master_menu_is_active ON master_menu_items(is_active);
    CREATE INDEX IF NOT EXISTS idx_master_menu_name ON master_menu_items(name);

    -- 3. Outlet Menu Items Indexes
    CREATE INDEX IF NOT EXISTS idx_outlet_menu_outlet_id ON outlet_menu_items(outlet_id);
    CREATE INDEX IF NOT EXISTS idx_outlet_menu_item_id ON outlet_menu_items(menu_item_id);
    CREATE INDEX IF NOT EXISTS idx_outlet_menu_available ON outlet_menu_items(outlet_id, is_available);

    -- 4. Inventory Indexes
    CREATE INDEX IF NOT EXISTS idx_inventory_lookup ON inventory(outlet_id, menu_item_id);
    CREATE INDEX IF NOT EXISTS idx_inventory_menu_item_id ON inventory(menu_item_id);
    CREATE INDEX IF NOT EXISTS idx_inventory_outlet_stock ON inventory(outlet_id, current_stock);
    CREATE INDEX IF NOT EXISTS idx_inventory_low_stock ON inventory(current_stock, safety_stock);

    -- 5. Orders Indexes
    CREATE INDEX IF NOT EXISTS idx_orders_outlet_created ON orders(outlet_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_orders_created_amount ON orders(created_at, total_amount);
    CREATE INDEX IF NOT EXISTS idx_orders_receipt_number ON orders(receipt_number);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

    -- 6. Order Line Items Indexes
    CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_order_items_menu_item_id ON order_items(menu_item_id);
    CREATE INDEX IF NOT EXISTS idx_order_items_order_menu ON order_items(order_id, menu_item_id);
    CREATE INDEX IF NOT EXISTS idx_order_items_sales_perf ON order_items(menu_item_id, quantity, subtotal);

    -- 7. Users & RBAC Indexes
    CREATE INDEX IF NOT EXISTS idx_users_lower_email ON users(LOWER(email));
    CREATE INDEX IF NOT EXISTS idx_users_outlet_id ON users(outlet_id);
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
    CREATE INDEX IF NOT EXISTS idx_users_role_outlet ON users(role, outlet_id);
  `;

  try {
    await withTransaction(async (client) => {
      await client.query(schemaSql);
    });
    console.log('Database schema migrations completed successfully.');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
};

if (require.main === module) {
  migrate().then(() => process.exit(0)).catch(() => process.exit(1));
}

module.exports = migrate;
