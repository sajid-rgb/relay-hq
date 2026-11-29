const { query } = require('../config/db');

const createUser = async ({ name, email, passwordHash, role, outletId = null }, dbClient = query) => {
  const sql = `
    INSERT INTO users (name, email, password_hash, role, outlet_id)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, name, email, role, outlet_id AS "outletId", created_at AS "createdAt";
  `;
  const result = await dbClient(sql, [name.trim(), email.toLowerCase().trim(), passwordHash, role, outletId]);
  return result.rows[0];
};

const getUserByEmail = async (email, dbClient = query) => {
  const sql = `
    SELECT 
      u.id, 
      u.name, 
      u.email, 
      u.password_hash AS "passwordHash", 
      u.role, 
      u.outlet_id AS "outletId",
      outl.name AS "outletName",
      outl.code AS "outletCode",
      u.created_at AS "createdAt"
    FROM users u
    LEFT JOIN outlets outl ON u.outlet_id = outl.id
    WHERE LOWER(u.email) = $1;
  `;
  const result = await dbClient(sql, [email.toLowerCase().trim()]);
  return result.rows[0] || null;
};

const getUserById = async (id, dbClient = query) => {
  const sql = `
    SELECT 
      u.id, 
      u.name, 
      u.email, 
      u.role, 
      u.outlet_id AS "outletId",
      outl.name AS "outletName",
      outl.code AS "outletCode",
      u.created_at AS "createdAt"
    FROM users u
    LEFT JOIN outlets outl ON u.outlet_id = outl.id
    WHERE u.id = $1;
  `;
  const result = await dbClient(sql, [id]);
  return result.rows[0] || null;
};

const getAllUsers = async ({ role, outletId, search, page, limit, all = false } = {}, dbClient = query) => {
  const isPaginated = !all && (page !== undefined || limit !== undefined);
  const pageNum = isPaginated ? Math.max(1, parseInt(page, 10) || 1) : null;
  const limitNum = isPaginated ? Math.min(100, Math.max(1, parseInt(limit, 10) || 20)) : null;
  const offset = isPaginated ? (pageNum - 1) * limitNum : null;

  let sql = `
    SELECT 
      u.id, 
      u.name, 
      u.email, 
      u.role, 
      u.outlet_id AS "outletId",
      outl.name AS "outletName",
      outl.code AS "outletCode",
      u.created_at AS "createdAt"
      ${isPaginated ? ', COUNT(*) OVER()::int AS total_count' : ''}
    FROM users u
    LEFT JOIN outlets outl ON u.outlet_id = outl.id
    WHERE 1=1
  `;
  const params = [];

  if (role) {
    params.push(role);
    sql += ` AND u.role = $${params.length}`;
  }

  if (outletId) {
    params.push(parseInt(outletId, 10));
    sql += ` AND u.outlet_id = $${params.length}`;
  }

  if (search && search.trim()) {
    params.push(`%${search.trim().toLowerCase()}%`);
    sql += ` AND (LOWER(u.name) LIKE $${params.length} OR LOWER(u.email) LIKE $${params.length} OR LOWER(COALESCE(outl.name, '')) LIKE $${params.length} OR LOWER(COALESCE(outl.code, '')) LIKE $${params.length})`;
  }

  sql += ` ORDER BY u.id ASC`;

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
  const users = result.rows.map(row => {
    const { total_count, ...u } = row;
    return u;
  });

  return {
    users,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 0
    }
  };
};

module.exports = {
  createUser,
  getUserByEmail,
  getUserById,
  getAllUsers
};
