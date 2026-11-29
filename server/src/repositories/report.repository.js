const { query } = require('../config/db');

const getRevenueByOutlet = async ({ startDate, endDate } = {}, dbClient = query) => {
  let sql = `
    SELECT 
      outl.id AS "outletId",
      outl.code AS "outletCode",
      outl.name AS "outletName",
      COUNT(o.id)::int AS "totalTransactions",
      COALESCE(SUM(o.total_amount), 0.00)::numeric(12, 2) AS "totalRevenue",
      COALESCE(AVG(o.total_amount), 0.00)::numeric(10, 2) AS "averageOrderValue"
    FROM outlets outl
    LEFT JOIN orders o ON outl.id = o.outlet_id
  `;
  const params = [];
  const conditions = [];

  if (startDate) {
    params.push(startDate);
    conditions.push(`o.created_at >= $${params.length}`);
  }
  if (endDate) {
    params.push(endDate);
    conditions.push(`o.created_at <= $${params.length}`);
  }

  if (conditions.length > 0) {
    sql += ` AND (${conditions.join(' AND ')})`;
  }

  sql += `
    GROUP BY outl.id, outl.code, outl.name
    ORDER BY "totalRevenue" DESC;
  `;

  const result = await dbClient(sql, params);
  return result.rows;
};

const getTopSellingItemsByOutlet = async (outletId, limit = 5, { startDate, endDate } = {}, dbClient = query) => {
  let sql = `
    SELECT 
      oi.menu_item_id AS "menuItemId",
      mmi.sku,
      oi.item_name AS "itemName",
      mmi.category,
      SUM(oi.quantity)::int AS "totalQuantitySold",
      SUM(oi.subtotal)::numeric(12, 2) AS "totalRevenueGenerated"
    FROM order_items oi
    JOIN orders o ON oi.order_id = o.id
    JOIN master_menu_items mmi ON oi.menu_item_id = mmi.id
    WHERE o.outlet_id = $1
  `;
  const params = [outletId];

  if (startDate) {
    params.push(startDate);
    sql += ` AND o.created_at >= $${params.length}`;
  }
  if (endDate) {
    params.push(endDate);
    sql += ` AND o.created_at <= $${params.length}`;
  }

  params.push(limit);
  sql += `
    GROUP BY oi.menu_item_id, mmi.sku, oi.item_name, mmi.category
    ORDER BY "totalQuantitySold" DESC, "totalRevenueGenerated" DESC
    LIMIT $${params.length};
  `;

  const result = await dbClient(sql, params);
  return result.rows;
};

const getHqSummaryReport = async ({ startDate, endDate } = {}, dbClient = query) => {
  let orderFilter = '';
  const params = [];

  if (startDate) {
    params.push(startDate);
    orderFilter += ` AND created_at >= $${params.length}`;
  }
  if (endDate) {
    params.push(endDate);
    orderFilter += ` AND created_at <= $${params.length}`;
  }

  const sql = `
    SELECT 
      (SELECT COUNT(*)::int FROM outlets WHERE is_active = true) AS "activeOutletsCount",
      (SELECT COUNT(*)::int FROM master_menu_items WHERE is_active = true) AS "masterMenuItemsCount",
      (SELECT COUNT(*)::int FROM orders WHERE 1=1 ${orderFilter}) AS "totalTransactions",
      (SELECT COALESCE(SUM(total_amount), 0)::numeric(12, 2) FROM orders WHERE 1=1 ${orderFilter}) AS "totalCompanyRevenue",
      (SELECT COUNT(*)::int FROM inventory WHERE current_stock <= safety_stock) AS "lowStockAlertsCount"
  `;

  const result = await dbClient(sql, params);
  return result.rows[0];
};

const getAllOutletsTopSellingItems = async (limit = 5, { startDate, endDate, outletId } = {}, dbClient = query) => {
  let whereClauses = [];
  const params = [];

  if (outletId) {
    params.push(outletId);
    whereClauses.push(`o.outlet_id = $${params.length}`);
  }
  if (startDate) {
    params.push(startDate);
    whereClauses.push(`o.created_at >= $${params.length}`);
  }
  if (endDate) {
    params.push(endDate);
    whereClauses.push(`o.created_at <= $${params.length}`);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  params.push(limit);
  const limitParamIndex = params.length;

  const sql = `
    WITH RankedItems AS (
      SELECT 
        o.outlet_id AS "outletId",
        outl.code AS "outletCode",
        outl.name AS "outletName",
        oi.menu_item_id AS "menuItemId",
        mmi.sku,
        oi.item_name AS "itemName",
        mmi.category,
        SUM(oi.quantity)::int AS "totalQuantitySold",
        SUM(oi.subtotal)::numeric(12, 2) AS "totalRevenueGenerated",
        ROW_NUMBER() OVER (
          PARTITION BY o.outlet_id 
          ORDER BY SUM(oi.quantity) DESC, SUM(oi.subtotal) DESC
        ) AS rank
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      JOIN outlets outl ON o.outlet_id = outl.id
      JOIN master_menu_items mmi ON oi.menu_item_id = mmi.id
      ${whereSql}
      GROUP BY o.outlet_id, outl.code, outl.name, oi.menu_item_id, mmi.sku, oi.item_name, mmi.category
    )
    SELECT * 
    FROM RankedItems 
    WHERE rank <= $${limitParamIndex}
    ORDER BY "outletId" ASC, rank ASC;
  `;

  const result = await dbClient(sql, params);
  return result.rows;
};

module.exports = {
  getRevenueByOutlet,
  getTopSellingItemsByOutlet,
  getAllOutletsTopSellingItems,
  getHqSummaryReport
};
