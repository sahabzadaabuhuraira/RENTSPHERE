const pool = require('../config/db');

const ALLOWED_TRANSITIONS = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Active', 'Cancelled'],
  Active: ['Completed', 'Cancelled'],
  Completed: [],
  Cancelled: [],
};

const STAFF_ROLES = new Set(['admin', 'staff', 'manager', 'operator']);

function isStaffUser(user) {
  return STAFF_ROLES.has(String(user?.role || '').toLowerCase());
}

function calcDays(startDate, endDate) {
  const s = new Date(startDate);
  const e = new Date(endDate);
  s.setHours(0, 0, 0, 0);
  e.setHours(0, 0, 0, 0);
  return Math.max(1, Math.floor((e - s) / 86400000) + 1);
}

async function resolveCustomerId(user) {
  if (!user?.email) {
    throw Object.assign(new Error('Authenticated user email is required'), { statusCode: 401 });
  }

  const existing = await pool.query(
    'SELECT id FROM customers WHERE LOWER(email) = LOWER($1) LIMIT 1',
    [user.email]
  );
  if (existing.rows[0]) return existing.rows[0].id;

  const fullName = user.full_name || user.name || user.email.split('@')[0];
  const created = await pool.query(
    `INSERT INTO customers (full_name, email, phone)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [fullName, user.email, user.phone || null]
  );
  return created.rows[0].id;
}

async function listReservations({ status, customerId } = {}) {
  const conditions = [];
  const params = [];

  if (status) {
    params.push(status);
    conditions.push(`r.status = $${params.length}`);
  }
  if (customerId) {
    params.push(customerId);
    conditions.push(`r.customer_id = $${params.length}`);
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows } = await pool.query(
    `SELECT r.*,
            c.full_name AS customer_name,
            c.email AS customer_email,
            COALESCE(
              json_agg(
                json_build_object(
                  'id', ri.id,
                  'equipment_id', ri.equipment_id,
                  'equipment_name', ei.name,
                  'equipment_unit_id', ri.equipment_unit_id,
                  'serial_number', eu.serial_number,
                  'quantity', COALESCE(ri.quantity, 1),
                  'daily_rate', ri.daily_rate,
                  'subtotal', ri.subtotal
                )
              ) FILTER (WHERE ri.id IS NOT NULL),
              '[]'
            ) AS items
     FROM reservations r
     LEFT JOIN customers c ON c.id = r.customer_id
     LEFT JOIN reservation_items ri ON ri.reservation_id = r.id
     LEFT JOIN equipment_items ei ON ei.id = ri.equipment_id
     LEFT JOIN equipment_units eu ON eu.id = ri.equipment_unit_id
     ${where}
     GROUP BY r.id, c.full_name, c.email
     ORDER BY r.created_at DESC`,
    params
  );

  return rows;
}

async function getReservationById(id) {
  const { rows } = await pool.query(
    `SELECT r.*,
            c.full_name AS customer_name,
            c.email AS customer_email,
            c.phone AS customer_phone,
            COALESCE(
              json_agg(
                json_build_object(
                  'id', ri.id,
                  'equipment_id', ri.equipment_id,
                  'equipment_name', ei.name,
                  'equipment_unit_id', ri.equipment_unit_id,
                  'serial_number', eu.serial_number,
                  'qr_code_value', eu.qr_code_value,
                  'quantity', COALESCE(ri.quantity, 1),
                  'daily_rate', ri.daily_rate,
                  'subtotal', ri.subtotal
                )
              ) FILTER (WHERE ri.id IS NOT NULL),
              '[]'
            ) AS items
     FROM reservations r
     LEFT JOIN customers c ON c.id = r.customer_id
     LEFT JOIN reservation_items ri ON ri.reservation_id = r.id
     LEFT JOIN equipment_items ei ON ei.id = ri.equipment_id
     LEFT JOIN equipment_units eu ON eu.id = ri.equipment_unit_id
     WHERE r.id = $1
     GROUP BY r.id, c.full_name, c.email, c.phone`,
    [id]
  );
  return rows[0] || null;
}

function calculateRefundRule(reservation) {
  const deposit = Number(reservation.deposit_amount || 0);
  const total = Number(reservation.total_estimated || 0);
  const daysUntilStart = Math.ceil(
    (new Date(reservation.start_date) - new Date()) / 86400000
  );

  if (reservation.status === 'Pending') {
    return { rate: 1, amount: deposit, reason: 'Full deposit refund (Pending booking)' };
  }
  if (daysUntilStart >= 3) {
    return { rate: 1, amount: deposit, reason: 'Full deposit refund (3+ days before start)' };
  }
  if (daysUntilStart >= 1) {
    return { rate: 0.5, amount: Math.round(deposit * 0.5 * 100) / 100, reason: '50% deposit refund (1-2 days notice)' };
  }
  return { rate: 0, amount: 0, reason: `No deposit refund (late cancellation; est. total PKR ${total})` };
}

async function createReservation(payload, user) {
  const { start_date, end_date, deposit_amount = 0, notes = null, items = [] } = payload;

  if (!start_date || !end_date) {
    throw Object.assign(new Error('Please select both start and end dates.'), { statusCode: 400 });
  }

  const start = new Date(`${start_date}T00:00:00`);
  const end = new Date(`${end_date}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw Object.assign(new Error('Please select valid start and end dates.'), { statusCode: 400 });
  }
  if (end < start) {
    throw Object.assign(
      new Error('End date cannot be earlier than the start date.'),
      { statusCode: 400 }
    );
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw Object.assign(new Error('At least one equipment item is required'), { statusCode: 400 });
  }

  const staff = isStaffUser(user);
  const customerId = staff && payload.customer_id
    ? payload.customer_id
    : await resolveCustomerId(user);

  const days = calcDays(start_date, end_date);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    let totalEstimated = 0;
    const preparedItems = [];

    for (const item of items) {
      const equipRes = await client.query(
        'SELECT id, base_daily_rate FROM equipment_items WHERE id = $1',
        [item.equipment_id]
      );
      if (!equipRes.rows[0]) {
        throw Object.assign(new Error(`Equipment item ${item.equipment_id} not found`), { statusCode: 404 });
      }

      const unitId = item.equipment_unit_id || null;
      if (unitId) {
        const conflict = await client.query(
          `SELECT r.id
           FROM reservation_items ri
           JOIN reservations r ON r.id = ri.reservation_id
           WHERE ri.equipment_unit_id = $1
             AND r.status IN ('Pending', 'Confirmed', 'Active')
             AND NOT (r.end_date < $2::date OR r.start_date > $3::date)
           LIMIT 1`,
          [unitId, start_date, end_date]
        );
        if (conflict.rows[0]) {
          throw Object.assign(
            new Error(`Unit ${unitId} is already booked for overlapping dates`),
            { statusCode: 409 }
          );
        }
      }

      const rate = Number(item.daily_rate ?? equipRes.rows[0].base_daily_rate ?? 0);
      const qty = Math.max(1, Number(item.quantity || 1));
      const subtotal = Math.round(rate * qty * days * 100) / 100;
      totalEstimated += subtotal;

      preparedItems.push({
        equipment_id: item.equipment_id,
        equipment_unit_id: unitId,
        quantity: qty,
        daily_rate: rate,
        subtotal,
      });
    }

    const resInsert = await client.query(
      `INSERT INTO reservations (customer_id, start_date, end_date, status, total_estimated, deposit_amount, notes)
       VALUES ($1, $2::date, $3::date, 'Pending', $4, $5, $6)
       RETURNING *`,
      [customerId, start_date, end_date, totalEstimated, Number(deposit_amount) || 0, notes]
    );
    const reservation = resInsert.rows[0];

    for (const p of preparedItems) {
      await client.query(
        `INSERT INTO reservation_items (reservation_id, equipment_id, equipment_unit_id, quantity, daily_rate, subtotal)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [reservation.id, p.equipment_id, p.equipment_unit_id, p.quantity, p.daily_rate, p.subtotal]
      );
    }

    await client.query('COMMIT');
    return getReservationById(reservation.id);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err.code === '23514' && err.constraint === 'reservations_check') {
      throw Object.assign(
        new Error('End date must be on or after the start date.'),
        { statusCode: 400 }
      );
    }
    throw err;
  } finally {
    client.release();
  }
}

async function updateReservationStatus(id, nextStatus, user) {
  const staff = isStaffUser(user);
  const actorName = user?.full_name || user?.email || 'User';
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const currentRes = await client.query('SELECT * FROM reservations WHERE id = $1 FOR UPDATE', [id]);
    const current = currentRes.rows[0];
    if (!current) {
      throw Object.assign(new Error('Reservation not found'), { statusCode: 404 });
    }

    if (!staff) {
      const myCustomerId = await resolveCustomerId(user);
      if (String(current.customer_id) !== String(myCustomerId)) {
        throw Object.assign(new Error('Forbidden'), { statusCode: 403 });
      }
      if (nextStatus !== 'Cancelled' || current.status !== 'Pending') {
        throw Object.assign(
          new Error('Customers can only cancel their own Pending reservations'),
          { statusCode: 403 }
        );
      }
    }

    const allowed = ALLOWED_TRANSITIONS[current.status] || [];
    if (!allowed.includes(nextStatus)) {
      throw Object.assign(
        new Error(`Cannot transition reservation from ${current.status} to ${nextStatus}`),
        { statusCode: 409 }
      );
    }

    if (nextStatus === 'Cancelled') {
      const refund = calculateRefundRule(current);
      await client.query(
        `UPDATE reservations
         SET status = $1,
             refund_amount = $2,
             refund_reason = $3,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $4`,
        [nextStatus, refund.amount, refund.reason, id]
      );
    } else {
      await client.query(
        `UPDATE reservations
         SET status = $1, updated_at = CURRENT_TIMESTAMP
         WHERE id = $2`,
        [nextStatus, id]
      );
    }

    if (nextStatus === 'Confirmed') {
      await client.query(
        `UPDATE equipment_units
         SET status = 'reserved', updated_at = NOW()
         WHERE id IN (
           SELECT equipment_unit_id FROM reservation_items
           WHERE reservation_id = $1 AND equipment_unit_id IS NOT NULL
         ) AND status = 'available'`,
        [id]
      );
    }

    if (nextStatus === 'Cancelled') {
      await client.query(
        `UPDATE equipment_units
         SET status = 'available', updated_at = NOW()
         WHERE id IN (
           SELECT equipment_unit_id FROM reservation_items
           WHERE reservation_id = $1 AND equipment_unit_id IS NOT NULL
         ) AND status = 'reserved'`,
        [id]
      );
    }

    await client.query(
      `INSERT INTO audit_logs (user_name, action, target, target_id, old_status, new_status, details)
       VALUES ($1, 'STATUS_CHANGE', 'Reservation', $2, $3, $4, $5)`,
      [actorName, id, current.status, nextStatus, `Reservation #${id} changed to ${nextStatus}`]
    ).catch(() => {});

    await client.query('COMMIT');
    return getReservationById(id);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getUnitAvailability(unitId) {
  const { rows } = await pool.query(
    `SELECT r.id AS reservation_id, r.start_date, r.end_date, r.status
     FROM reservation_items ri
     JOIN reservations r ON r.id = ri.reservation_id
     WHERE ri.equipment_unit_id = $1
       AND r.status IN ('Pending', 'Confirmed', 'Active')
     ORDER BY r.start_date ASC`,
    [unitId]
  );
  return rows;
}

async function extendReservation(id, newEndDate, user) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const resRow = await client.query('SELECT * FROM reservations WHERE id = $1 FOR UPDATE', [id]);
    const current = resRow.rows[0];
    if (!current) throw Object.assign(new Error('Reservation not found'), { statusCode: 404 });

    if (!isStaffUser(user)) {
      const myCustomerId = await resolveCustomerId(user);
      if (String(current.customer_id) !== String(myCustomerId)) {
        throw Object.assign(new Error('Forbidden'), { statusCode: 403 });
      }
    }

    if (!['Pending', 'Confirmed', 'Active'].includes(current.status)) {
      throw Object.assign(new Error('Only active or upcoming bookings can be extended'), { statusCode: 409 });
    }

    if (new Date(newEndDate) < new Date(current.end_date)) {
      throw Object.assign(new Error('New end date must be on or after current end date'), { statusCode: 400 });
    }

    const itemsRes = await client.query(
      'SELECT id, equipment_unit_id, daily_rate, COALESCE(quantity, 1) AS quantity FROM reservation_items WHERE reservation_id = $1',
      [id]
    );

    for (const item of itemsRes.rows) {
      if (!item.equipment_unit_id) continue;
      const conflict = await client.query(
        `SELECT r.id
         FROM reservation_items ri
         JOIN reservations r ON r.id = ri.reservation_id
         WHERE ri.equipment_unit_id = $1
           AND r.id <> $2
           AND r.status IN ('Pending', 'Confirmed', 'Active')
           AND NOT (r.end_date < $3::date OR r.start_date > $4::date)
         LIMIT 1`,
        [item.equipment_unit_id, id, current.start_date, newEndDate]
      );
      if (conflict.rows[0]) {
        throw Object.assign(
          new Error(`Unit #${item.equipment_unit_id} has a conflict during the extended dates`),
          { statusCode: 409 }
        );
      }
    }

    const days = calcDays(current.start_date, newEndDate);
    let newTotal = 0;

    for (const item of itemsRes.rows) {
      const subtotal = Math.round(Number(item.daily_rate) * Number(item.quantity || 1) * days * 100) / 100;
      newTotal += subtotal;
      await client.query('UPDATE reservation_items SET subtotal = $1 WHERE id = $2', [subtotal, item.id]);
    }

    await client.query(
      `UPDATE reservations
       SET end_date = $1::date,
           total_estimated = $2,
           extended_count = COALESCE(extended_count, 0) + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [newEndDate, newTotal, id]
    );

    await client.query('COMMIT');
    return getReservationById(id);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function getDocument(id, type) {
  const res = await getReservationById(id);
  if (!res) return null;
  const contractNumber = res.contract_number || `RS-${new Date().getFullYear()}-${String(res.id).padStart(5, '0')}`;
  return {
    type,
    contract_number: contractNumber,
    issued_at: new Date().toISOString(),
    reservation: res,
  };
}

module.exports = {
  isStaffUser,
  resolveCustomerId,
  listReservations,
  getReservationById,
  createReservation,
  updateReservationStatus,
  getUnitAvailability,
  extendReservation,
  calculateRefundRule,
  getDocument,
};
