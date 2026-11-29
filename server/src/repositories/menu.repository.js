const { query } = require('../config/db');

const createMasterMenuItem = async ({ sku, name, description, category, basePrice }, dbClient = query) => {
  const sql = `
    INSERT INTO master_menu_items (sku, name, description, category, base_price)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING 
      id, sku, name, description, category, 
      base_price AS "basePrice", 
      is_active AS "isActive", 
      created_at AS "createdAt";
  `;
  const result = await dbClient(sql, [sku.toUpperCase().trim(), name.trim(), description, category.trim(), basePrice]);
  return result.rows[0];
};

const getMasterMenuItemById = async (id, dbClient = query) => {
  const sql = `
    SELECT 
      id, sku, name, description, category, 
      base_price AS "basePrice", 
      is_active AS "isActive", 
      created_at AS "createdAt"
    FROM master_menu_items
    WHERE id = $1;
  `;
  const result = await dbClient(sql, [id]);
  return result.rows[0] || null;
};

const getAllMasterMenuItems = async ({ category, isActive, search, page, limit, all = false } = {}, dbClient = query) => {
  const isPaginated = !all && (page !== undefined || limit !== undefined);
  const pageNum = isPaginated ? Math.max(1, parseInt(page, 10) || 1) : null;
  const limitNum = isPaginated ? Math.min(100, Math.max(1, parseInt(limit, 10) || 20)) : null;
  const offset = isPaginated ? (pageNum - 1) * limitNum : null;

  let sql = `
    SELECT 
      id, sku, name, description, category, 
      base_price AS "basePrice", 
      is_active AS "isActive", 
      created_at AS "createdAt"
      ${isPaginated ? ', COUNT(*) OVER()::int AS total_count' : ''}
    FROM master_menu_items
    WHERE 1=1
  `;
  const params = [];

  if (category) {
    params.push(category.toLowerCase());
    sql += ` AND LOWER(category) = $${params.length}`;
  }
  if (isActive !== undefined) {
    params.push(isActive === 'true' || isActive === true);
    sql += ` AND is_active = $${params.length}`;
  }
  if (search && search.trim()) {
    params.push(`%${search.trim().toLowerCase()}%`);
    sql += ` AND (LOWER(name) LIKE $${params.length} OR LOWER(sku) LIKE $${params.length} OR LOWER(category) LIKE $${params.length} OR LOWER(COALESCE(description, '')) LIKE $${params.length})`;
  }

  sql += ' ORDER BY id ASC';

  if (isPaginated) {
    sql += ` LIMIT $${params.length + 1} OFFSET $${params.length + 2};`;
    params.push(limitNum, offset);
  } else {
    sql += ';';
  }

  const result = await dbClient(sql, params);

  if (!isPaginated) {
    return result.rows;
  }

  const total = result.rows.length > 0 ? result.rows[0].total_count : 0;
  const items = result.rows.map(row => {
    const { total_count, ...item } = row;
    return item;
  });

  return {
    items,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 0
    }
  };
};

const assignMenuItemToOutlet = async ({ outletId, menuItemId, overridePrice = null, isAvailable = true }, dbClient = query) => {
  const sql = `
    INSERT INTO outlet_menu_items (outlet_id, menu_item_id, override_price, is_available)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (outlet_id, menu_item_id)
    DO UPDATE SET 
      override_price = EXCLUDED.override_price,
      is_available = EXCLUDED.is_available,
      updated_at = CURRENT_TIMESTAMP
    RETURNING 
      id, 
      outlet_id AS "outletId", 
      menu_item_id AS "menuItemId", 
      override_price AS "overridePrice", 
      is_available AS "isAvailable", 
      updated_at AS "updatedAt";
  `;
  const result = await dbClient(sql, [outletId, menuItemId, overridePrice, isAvailable]);
  return result.rows[0];
};

const removeMenuItemFromOutlet = async (outletId, menuItemId, dbClient = query) => {
  const sql = `
    DELETE FROM outlet_menu_items
    WHERE outlet_id = $1 AND menu_item_id = $2
    RETURNING id;
  `;
  const result = await dbClient(sql, [outletId, menuItemId]);
  return result.rowCount > 0;
};

const getOutletMenuCategories = async (outletId, dbClient = query) => {
  const sql = `
    SELECT DISTINCT mmi.category
    FROM outlet_menu_items omi
    JOIN master_menu_items mmi ON omi.menu_item_id = mmi.id
    WHERE omi.outlet_id = $1 AND mmi.is_active = true
    ORDER BY mmi.category;
  `;
  const result = await dbClient(sql, [outletId]);
  return result.rows.map((r) => r.category);
};

const getOutletMenu = async (outletId, options = {}, dbClient = query) => {
  if (typeof options === 'function') {
    dbClient = options;
    options = {};
  }
  const { category, search, availableOnly, page, limit } = options;

  const isPaginated = page !== undefined || limit !== undefined;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const offset = (pageNum - 1) * limitNum;

  let sql = `
    SELECT 
      ${isPaginated ? 'COUNT(*) OVER()::int AS total_count,' : ''}
      mmi.id AS "menuItemId",
      mmi.sku,
      mmi.name,
      mmi.description,
      mmi.category,
      mmi.base_price AS "basePrice",
      omi.override_price AS "overridePrice",
      COALESCE(omi.override_price, mmi.base_price) AS "effectivePrice",
      omi.is_available AS "isAvailable",
      COALESCE(inv.current_stock, 0) AS "currentStock"
    FROM outlet_menu_items omi
    JOIN master_menu_items mmi ON omi.menu_item_id = mmi.id
    LEFT JOIN inventory inv ON inv.outlet_id = omi.outlet_id AND inv.menu_item_id = mmi.id
    WHERE omi.outlet_id = $1 AND mmi.is_active = true
  `;
  const params = [outletId];

  if (availableOnly === true || availableOnly === 'true') {
    sql += ` AND omi.is_available = true`;
  }

  if (category && category !== 'ALL') {
    params.push(category.toLowerCase());
    sql += ` AND LOWER(mmi.category) = $${params.length}`;
  }

  if (search && search.trim()) {
    params.push(`%${search.trim().toLowerCase()}%`);
    sql += ` AND (LOWER(mmi.name) LIKE $${params.length} OR LOWER(mmi.sku) LIKE $${params.length} OR LOWER(COALESCE(mmi.description, '')) LIKE $${params.length})`;
  }

  sql += ` ORDER BY mmi.category, mmi.name;`;

  if (isPaginated) {
    sql = sql.replace(/;\s*$/, '');
    params.push(limitNum);
    sql += ` LIMIT $${params.length}`;
    params.push(offset);
    sql += ` OFFSET $${params.length};`;

    const result = await dbClient(sql, params);
    const total = result.rows[0]?.total_count || 0;
    const items = result.rows.map(({ total_count, ...rest }) => rest);

    return {
      items,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum))
      }
    };
  }

  const result = await dbClient(sql, params);
  return result.rows;
};


const getOutletMenuItemPricing = async (outletId, menuItemId, dbClient = query) => {
  const sql = `
    SELECT 
      mmi.id,
      mmi.name,
      mmi.sku,
      mmi.base_price AS "basePrice",
      omi.override_price AS "overridePrice",
      COALESCE(omi.override_price, mmi.base_price) AS "effectivePrice",
      omi.is_available AS "isAvailable",
      mmi.is_active AS "isMasterActive"
    FROM outlet_menu_items omi
    JOIN master_menu_items mmi ON omi.menu_item_id = mmi.id
    WHERE omi.outlet_id = $1 AND omi.menu_item_id = $2;
  `;
  const result = await dbClient(sql, [outletId, menuItemId]);
  return result.rows[0] || null;
};

module.exports = {
  createMasterMenuItem,
  getMasterMenuItemById,
  getAllMasterMenuItems,
  assignMenuItemToOutlet,
  removeMenuItemFromOutlet,
  getOutletMenu,
  getOutletMenuCategories,
  getOutletMenuItemPricing
};
