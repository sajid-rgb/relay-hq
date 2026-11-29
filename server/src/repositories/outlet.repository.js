const { query } = require('../config/db');

const createOutlet = async ({ code, name, address }, dbClient = query) => {
  const sql = `
    INSERT INTO outlets (code, name, address)
    VALUES ($1, $2, $3)
    RETURNING id, code, name, address, is_active AS "isActive", created_at AS "createdAt";
  `;
  const result = await dbClient(sql, [code.toUpperCase().trim(), name.trim(), address]);
  return result.rows[0];
};

const getOutletById = async (id, dbClient = query) => {
  const sql = `
    SELECT id, code, name, address, is_active AS "isActive", created_at AS "createdAt"
    FROM outlets
    WHERE id = $1;
  `;
  const result = await dbClient(sql, [id]);
  return result.rows[0] || null;
};

const getOutletByCode = async (code, dbClient = query) => {
  const sql = `
    SELECT id, code, name, address, is_active AS "isActive", created_at AS "createdAt"
    FROM outlets
    WHERE code = $1;
  `;
  const result = await dbClient(sql, [code.toUpperCase().trim()]);
  return result.rows[0] || null;
};

const getAllOutlets = async (options = {}, dbClient = query) => {
  if (typeof options === 'function') {
    dbClient = options;
    options = {};
  }
  const { page, limit, search, isActive, all = false } = options;
  const isPaginated = !all && (page !== undefined || limit !== undefined);
  const pageNum = isPaginated ? Math.max(1, parseInt(page, 10) || 1) : null;
  const limitNum = isPaginated ? Math.min(100, Math.max(1, parseInt(limit, 10) || 20)) : null;
  const offset = isPaginated ? (pageNum - 1) * limitNum : null;

  let sql = `
    SELECT id, code, name, address, is_active AS "isActive", created_at AS "createdAt"
    ${isPaginated ? ', COUNT(*) OVER()::int AS total_count' : ''}
    FROM outlets
    WHERE 1=1
  `;
  const params = [];

  if (isActive !== undefined) {
    params.push(isActive === 'true' || isActive === true);
    sql += ` AND is_active = $${params.length}`;
  }

  if (search && search.trim()) {
    params.push(`%${search.trim().toLowerCase()}%`);
    sql += ` AND (LOWER(name) LIKE $${params.length} OR LOWER(code) LIKE $${params.length} OR LOWER(COALESCE(address, '')) LIKE $${params.length})`;
  }

  sql += ` ORDER BY id ASC`;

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
  const outlets = result.rows.map(row => {
    const { total_count, ...outlet } = row;
    return outlet;
  });

  return {
    outlets,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum) || 0
    }
  };
};

const updateOutlet = async (id, { name, address, isActive }, dbClient = query) => {
  const fields = [];
  const values = [];

  if (name !== undefined) {
    values.push(name.trim());
    fields.push(`name = $${values.length}`);
  }
  if (address !== undefined) {
    values.push(address);
    fields.push(`address = $${values.length}`);
  }
  if (isActive !== undefined) {
    values.push(isActive);
    fields.push(`is_active = $${values.length}`);
  }

  if (fields.length === 0) return await getOutletById(id, dbClient);

  fields.push('updated_at = CURRENT_TIMESTAMP');
  values.push(id);

  const sql = `
    UPDATE outlets
    SET ${fields.join(', ')}
    WHERE id = $${values.length}
    RETURNING id, code, name, address, is_active AS "isActive", updated_at AS "updatedAt";
  `;
  const result = await dbClient(sql, values);
  return result.rows[0] || null;
};

module.exports = {
  createOutlet,
  getOutletById,
  getOutletByCode,
  getAllOutlets,
  updateOutlet
};
