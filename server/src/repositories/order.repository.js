const { query } = require('../config/db');

const getNextSequentialReceiptNumber = async (outletId, outletCode, dbClient) => {
  await dbClient.query(
    `INSERT INTO receipt_counters (outlet_id, last_number, prefix)
     VALUES ($1, 0, $2)
     ON CONFLICT (outlet_id) DO NOTHING;`,
    [outletId, outletCode]
  );

  const lockSql = `
    SELECT last_number, prefix
    FROM receipt_counters
    WHERE outlet_id = $1
    FOR UPDATE;
  `;
  const lockResult = await dbClient.query(lockSql, [outletId]);
  const counter = lockResult.rows[0];

  const nextNumber = counter.last_number + 1;

  await dbClient.query(
    `UPDATE receipt_counters SET last_number = $1 WHERE outlet_id = $2;`,
    [nextNumber, outletId]
  );

  const formattedNumber = String(nextNumber).padStart(6, '0');
  return `${counter.prefix}-${formattedNumber}`;
};

const createOrder = async ({ outletId, receiptNumber, subtotal, tax, totalAmount, status = 'COMPLETED' }, dbClient) => {
  const sql = `
    INSERT INTO orders (outlet_id, receipt_number, subtotal, tax, total_amount, status)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING 
      id, 
      outlet_id AS "outletId", 
      receipt_number AS "receiptNumber", 
      subtotal, 
      tax, 
      total_amount AS "totalAmount", 
      status, 
      created_at AS "createdAt";
  `;
  const result = await dbClient.query(sql, [outletId, receiptNumber, subtotal, tax, totalAmount, status]);
  return result.rows[0];
};

/**
 * Insert Multiple Order Line Items
 */
const createOrderItems = async (orderId, items, dbClient) => {
  const insertedItems = [];
  for (const item of items) {
    const sql = `
      INSERT INTO order_items (order_id, menu_item_id, item_name, quantity, unit_price, subtotal)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING 
        id, 
        order_id AS "orderId", 
        menu_item_id AS "menuItemId", 
        item_name AS "itemName", 
        quantity, 
        unit_price AS "unitPrice", 
        subtotal;
    `;
    const result = await dbClient.query(sql, [
      orderId,
      item.menuItemId,
      item.itemName,
      item.quantity,
      item.unitPrice,
      item.subtotal
    ]);
    insertedItems.push(result.rows[0]);
  }
  return insertedItems;
};

const getOrderById = async (orderId, dbClient = query) => {
  const orderSql = `
    SELECT 
      o.id, 
      o.outlet_id AS "outletId", 
      outl.name AS "outletName",
      outl.code AS "outletCode",
      o.receipt_number AS "receiptNumber", 
      o.subtotal, 
      o.tax, 
      o.total_amount AS "totalAmount", 
      o.status, 
      o.created_at AS "createdAt"
    FROM orders o
    JOIN outlets outl ON o.outlet_id = outl.id
    WHERE o.id = $1;
  `;
  const orderResult = await dbClient(orderSql, [orderId]);
  if (!orderResult.rows[0]) return null;

  const itemsSql = `
    SELECT 
      id, 
      menu_item_id AS "menuItemId", 
      item_name AS "itemName", 
      quantity, 
      unit_price AS "unitPrice", 
      subtotal
    FROM order_items
    WHERE order_id = $1;
  `;
  const itemsResult = await dbClient(itemsSql, [orderId]);

  return {
    ...orderResult.rows[0],
    items: itemsResult.rows
  };
};

const getOrdersByOutlet = async (outletId, { page = 1, limit = 20, startDate, endDate, search, status } = {}, dbClient = query) => {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const offset = (pageNum - 1) * limitNum;

  let sql = `
    SELECT 
      o.id, 
      o.outlet_id AS "outletId", 
      o.receipt_number AS "receiptNumber", 
      o.subtotal, 
      o.tax, 
      o.tax AS "taxAmount",
      o.total_amount AS "totalAmount", 
      o.status, 
      o.created_at AS "createdAt",
      COALESCE(
        (SELECT json_agg(json_build_object(
          'id', oi.id,
          'itemName', oi.item_name,
          'quantity', oi.quantity,
          'unitPrice', oi.unit_price,
          'subtotal', oi.subtotal
        )) FROM order_items oi WHERE oi.order_id = o.id),
        '[]'::json
      ) AS items,
      COUNT(*) OVER()::int AS total_count
    FROM orders o
    WHERE o.outlet_id = $1
  `;
  const params = [outletId];

  if (startDate) {
    const formattedStart = startDate.length === 10 ? `${startDate} 00:00:00` : startDate;
    params.push(formattedStart);
    sql += ` AND o.created_at >= $${params.length}`;
  }
  if (endDate) {
    const formattedEnd = endDate.length === 10 ? `${endDate} 23:59:59.999` : endDate;
    params.push(formattedEnd);
    sql += ` AND o.created_at <= $${params.length}`;
  }
  if (status && status !== 'ALL') {
    params.push(status.toUpperCase().trim());
    sql += ` AND o.status = $${params.length}`;
  }
  if (search && search.trim()) {
    params.push(`%${search.trim().toLowerCase()}%`);
    sql += ` AND (
      LOWER(o.receipt_number) LIKE $${params.length} 
      OR LOWER(o.status) LIKE $${params.length}
      OR EXISTS (
        SELECT 1 FROM order_items oi 
        WHERE oi.order_id = o.id AND LOWER(oi.item_name) LIKE $${params.length}
      )
    )`;
  }

  sql += ` ORDER BY o.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
  params.push(limitNum, offset);

  const result = await dbClient(sql, params);
  const total = result.rows.length > 0 ? result.rows[0].total_count : 0;

  const orders = result.rows.map(row => {
    const { total_count, ...order } = row;
    return order;
  });

  return {
    orders,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 0
    }
  };
};

module.exports = {
  getNextSequentialReceiptNumber,
  createOrder,
  createOrderItems,
  getOrderById,
  getOrdersByOutlet
};
