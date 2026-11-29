const { query } = require('../config/db');

const getInventoryByOutletAndItem = async (outletId, menuItemId, dbClient = query) => {
  const sql = `
    SELECT 
      id, 
      outlet_id AS "outletId", 
      menu_item_id AS "menuItemId", 
      current_stock AS "currentStock", 
      safety_stock AS "safetyStock", 
      updated_at AS "updatedAt"
    FROM inventory
    WHERE outlet_id = $1 AND menu_item_id = $2;
  `;
  const result = await dbClient(sql, [outletId, menuItemId]);
  return result.rows[0] || null;
};

const getInventoryForUpdate = async (outletId, menuItemId, dbClient) => {
  const sql = `
    SELECT 
      id, 
      outlet_id AS "outletId", 
      menu_item_id AS "menuItemId", 
      current_stock AS "currentStock", 
      safety_stock AS "safetyStock"
    FROM inventory
    WHERE outlet_id = $1 AND menu_item_id = $2
    FOR UPDATE;
  `;
  const result = await dbClient.query(sql, [outletId, menuItemId]);
  return result.rows[0] || null;
};

const upsertStock = async ({ outletId, menuItemId, currentStock, safetyStock = 5 }, dbClient = query) => {
  const sql = `
    INSERT INTO inventory (outlet_id, menu_item_id, current_stock, safety_stock)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (outlet_id, menu_item_id)
    DO UPDATE SET 
      current_stock = EXCLUDED.current_stock,
      safety_stock = EXCLUDED.safety_stock,
      updated_at = CURRENT_TIMESTAMP
    RETURNING 
      id, 
      outlet_id AS "outletId", 
      menu_item_id AS "menuItemId", 
      current_stock AS "currentStock", 
      safety_stock AS "safetyStock", 
      updated_at AS "updatedAt";
  `;
  const result = await dbClient(sql, [outletId, menuItemId, currentStock, safetyStock]);
  return result.rows[0];
};

const deductStock = async (outletId, menuItemId, quantity, dbClient) => {
  const sql = `
    UPDATE inventory
    SET 
      current_stock = current_stock - $1,
      updated_at = CURRENT_TIMESTAMP
    WHERE outlet_id = $2 AND menu_item_id = $3 AND current_stock >= $1
    RETURNING 
      id, 
      outlet_id AS "outletId", 
      menu_item_id AS "menuItemId", 
      current_stock AS "currentStock";
  `;
  const result = await dbClient.query(sql, [quantity, outletId, menuItemId]);
  return result.rows[0] || null;
};

const getOutletInventory = async (outletId, options = {}, dbClient = query) => {
  if (typeof options === 'function') {
    dbClient = options;
    options = {};
  }
  const { page, limit, search, isLowStock, all = false } = options;
  const isPaginated = !all && (page !== undefined || limit !== undefined);
  const pageNum = isPaginated ? Math.max(1, parseInt(page, 10) || 1) : null;
  const limitNum = isPaginated ? Math.min(100, Math.max(1, parseInt(limit, 10) || 20)) : null;
  const offset = isPaginated ? (pageNum - 1) * limitNum : null;

  let sql = `
    SELECT 
      inv.id,
      inv.outlet_id AS "outletId",
      inv.menu_item_id AS "menuItemId",
      mmi.name AS "itemName",
      mmi.sku,
      mmi.category,
      inv.current_stock AS "currentStock",
      inv.safety_stock AS "safetyStock",
      (inv.current_stock <= inv.safety_stock) AS "isLowStock",
      inv.updated_at AS "updatedAt"
      ${isPaginated ? ', COUNT(*) OVER()::int AS total_count' : ''}
    FROM inventory inv
    JOIN master_menu_items mmi ON inv.menu_item_id = mmi.id
    WHERE inv.outlet_id = $1
  `;
  const params = [outletId];

  if (isLowStock === 'true' || isLowStock === true) {
    sql += ` AND inv.current_stock <= inv.safety_stock`;
  }

  if (search && search.trim()) {
    params.push(`%${search.trim().toLowerCase()}%`);
    sql += ` AND (LOWER(mmi.name) LIKE $${params.length} OR LOWER(mmi.sku) LIKE $${params.length} OR LOWER(mmi.category) LIKE $${params.length})`;
  }

  sql += ` ORDER BY (inv.current_stock <= inv.safety_stock) DESC, mmi.name ASC`;

  if (isPaginated) {
    sql += ` LIMIT $${params.length + 1} OFFSET $${params.length + 2};`;
    params.push(limitNum, offset);
  } else {
    sql += `;`;
  }

  const result = await dbClient(sql, params);

  if (!isPaginated) {
    return result.rows;
  }

  const total = result.rows.length > 0 ? result.rows[0].total_count : 0;
  const inventory = result.rows.map(row => {
    const { total_count, ...item } = row;
    return item;
  });

  return {
    inventory,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 0
    }
  };
};

module.exports = {
  getInventoryByOutletAndItem,
  getInventoryForUpdate,
  upsertStock,
  deductStock,
  getOutletInventory
};
