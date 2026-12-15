const pool = require('../config/db');

// --- CATEGORIES ---
const getCategories = async (req, res, next) => {
  try {
    const result = await pool.query('SELECT * FROM equipment_categories ORDER BY name ASC');
    res.json({ categories: result.rows });
  } catch (err) {
    next(err);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name) return res.status(400).json({ message: 'Category name is required.' });

    const result = await pool.query(
      'INSERT INTO equipment_categories (name, description) VALUES ($1, $2) RETURNING *',
      [name.trim(), description || null]
    );
    res.status(201).json({ category: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// --- EQUIPMENT CATALOG ---
const getAllEquipment = async (req, res, next) => {
  try {
    const { search = '', category_id, sort = 'newest', page = 1, limit = 10 } = req.query;
    const offset = (Math.max(Number(page), 1) - 1) * Math.max(Number(limit), 1);

    const conditions = ['e.is_active = TRUE'];
    const params = [];

    if (search.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(e.name ILIKE $${params.length} OR e.brand ILIKE $${params.length} OR e.model ILIKE $${params.length})`);
    }

    if (category_id) {
      params.push(Number(category_id));
      conditions.push(`e.category_id = $${params.length}`);
    }

    const sortMap = {
      newest: 'e.created_at DESC',
      price_asc: 'e.base_daily_rate ASC',
      price_desc: 'e.base_daily_rate DESC',
      name_asc: 'e.name ASC',
    };
    const orderBy = sortMap[sort] || 'e.created_at DESC';

    const whereClause = `WHERE ${conditions.join(' AND ')}`;

    const countQuery = await pool.query(`SELECT COUNT(*) FROM equipment_items e ${whereClause}`, params);
    const total = Number(countQuery.rows[0].count);

    params.push(Number(limit), offset);
    const dataQuery = await pool.query(
      `SELECT
         e.*,
         c.name AS category_name,
         COALESCE(
           (SELECT p.image_url FROM equipment_photos p WHERE p.equipment_id = e.id ORDER BY p.is_primary DESC, p.id ASC LIMIT 1),
           ''
         ) AS primary_image,
         (SELECT COUNT(*) FROM equipment_units u WHERE u.equipment_id = e.id) AS total_units,
         (SELECT COUNT(*) FROM equipment_units u WHERE u.equipment_id = e.id AND u.status = 'available') AS available_units
       FROM equipment_items e
       JOIN equipment_categories c ON e.category_id = c.id
       ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({
      equipment: dataQuery.rows,
      pagination: {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit) || 1),
      },
    });
  } catch (err) {
    next(err);
  }
};

const getEquipmentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const itemRes = await pool.query(
      `SELECT e.*, c.name AS category_name
       FROM equipment_items e
       JOIN equipment_categories c ON e.category_id = c.id
       WHERE e.id = $1`,
      [id]
    );

    if (itemRes.rows.length === 0) {
      return res.status(404).json({ message: 'Equipment item not found.' });
    }

    const photosRes = await pool.query(
      'SELECT * FROM equipment_photos WHERE equipment_id = $1 ORDER BY is_primary DESC, id ASC',
      [id]
    );

    const unitsRes = await pool.query(
      'SELECT * FROM equipment_units WHERE equipment_id = $1 ORDER BY serial_number ASC',
      [id]
    );

    res.json({
      equipment: itemRes.rows[0],
      photos: photosRes.rows,
      units: unitsRes.rows,
    });
  } catch (err) {
    next(err);
  }
};

const createEquipment = async (req, res, next) => {
  try {
    const {
      category_id,
      name,
      brand,
      model,
      specifications,
      base_daily_rate,
      security_deposit_amount = 0,
    } = req.body;

    if (!category_id || !name || base_daily_rate === undefined) {
      return res.status(400).json({ message: 'category_id, name, and base_daily_rate are required.' });
    }

    const result = await pool.query(
      `INSERT INTO equipment_items
        (category_id, name, brand, model, specifications, base_daily_rate, security_deposit_amount)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        Number(category_id),
        name.trim(),
        brand || null,
        model || null,
        specifications || null,
        Number(base_daily_rate),
        Number(security_deposit_amount),
      ]
    );

    res.status(201).json({ equipment: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

const updateEquipment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      category_id,
      name,
      brand,
      model,
      specifications,
      base_daily_rate,
      security_deposit_amount,
      is_active,
    } = req.body;

    const result = await pool.query(
      `UPDATE equipment_items
       SET category_id = COALESCE($1, category_id),
           name = COALESCE($2, name),
           brand = COALESCE($3, brand),
           model = COALESCE($4, model),
           specifications = COALESCE($5, specifications),
           base_daily_rate = COALESCE($6, base_daily_rate),
           security_deposit_amount = COALESCE($7, security_deposit_amount),
           is_active = COALESCE($8, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $9
       RETURNING *`,
      [
        category_id ? Number(category_id) : null,
        name ?? null,
        brand ?? null,
        model ?? null,
        specifications ?? null,
        base_daily_rate !== undefined ? Number(base_daily_rate) : null,
        security_deposit_amount !== undefined ? Number(security_deposit_amount) : null,
        is_active !== undefined ? Boolean(is_active) : null,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Equipment item not found.' });
    }

    res.json({ equipment: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

const deleteEquipment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM equipment_items WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Equipment item not found.' });
    }
    res.json({ message: 'Equipment item deleted', id: Number(id) });
  } catch (err) {
    next(err);
  }
};

// --- EQUIPMENT PHOTOS ---
const uploadEquipmentPhoto = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { caption, is_primary = false } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'Image file is required (field name: photo).' });
    }

    const imageUrl = `/uploads/${req.file.filename}`;
    const primaryFlag = String(is_primary) === 'true';

    if (primaryFlag) {
      await pool.query('UPDATE equipment_photos SET is_primary = FALSE WHERE equipment_id = $1', [id]);
    }

    const result = await pool.query(
      `INSERT INTO equipment_photos (equipment_id, image_url, caption, is_primary)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [id, imageUrl, caption || null, primaryFlag]
    );

    res.status(201).json({ photo: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

// --- INDIVIDUAL SERIAL-NUMBER UNITS ---
const getUnitsByEquipment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT * FROM equipment_units WHERE equipment_id = $1 ORDER BY id DESC',
      [id]
    );
    res.json({ units: result.rows });
  } catch (err) {
    next(err);
  }
};

const createUnit = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { serial_number, qr_code_value, condition_notes, purchase_date } = req.body;

    if (!serial_number) {
      return res.status(400).json({ message: 'serial_number is required.' });
    }

    const cleanSerial = serial_number.trim().toUpperCase();
    const qrValue = (qr_code_value || `UNIT-${cleanSerial}`).trim();

    const result = await pool.query(
      `INSERT INTO equipment_units (equipment_id, serial_number, qr_code_value, status, condition_notes, purchase_date)
       VALUES ($1, $2, $3, 'available', $4, $5)
       RETURNING *`,
      [id, cleanSerial, qrValue, condition_notes || null, purchase_date || null]
    );

    res.status(201).json({ unit: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

const updateUnitStatus = async (req, res, next) => {
  try {
    const { unitId } = req.params;
    const { status, condition_notes } = req.body;
    const allowedStatuses = ['available', 'reserved', 'rented', 'maintenance', 'damaged', 'retired'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Allowed: ${allowedStatuses.join(', ')}` });
    }

    const result = await pool.query(
      `UPDATE equipment_units
       SET status = $1,
           condition_notes = COALESCE($2, condition_notes),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [status, condition_notes ?? null, unitId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Equipment unit not found.' });
    }

    res.json({ unit: result.rows[0] });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getCategories,
  createCategory,
  getAllEquipment,
  getEquipmentById,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  uploadEquipmentPhoto,
  getUnitsByEquipment,
  createUnit,
  updateUnitStatus,
};
