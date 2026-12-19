const pool = require('../config/db');

const money = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

async function findUnit(qr) {
  const { rows } = await pool.query(
    `SELECT eu.id, eu.equipment_id, eu.serial_number, eu.qr_code_value,
            eu.status AS current_status, ei.base_daily_rate AS daily_rate,
            ri.reservation_id, r.customer_id, r.start_date, r.end_date
     FROM equipment_units eu
     JOIN equipment_items ei ON ei.id = eu.equipment_id
     LEFT JOIN reservation_items ri ON ri.equipment_unit_id = eu.id
     LEFT JOIN reservations r ON r.id = ri.reservation_id AND r.status IN ('Confirmed', 'Active')
     WHERE eu.qr_code_value = $1
     ORDER BY r.start_date DESC NULLS LAST
     LIMIT 1`,
    [qr]
  );
  return rows[0];
}

async function createHandover(data, files, userId) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');

    const unit = (
      await c.query('SELECT * FROM equipment_units WHERE qr_code_value = $1 FOR UPDATE', [data.qrCodeId])
    ).rows[0];
    if (!unit) throw Object.assign(new Error('QR code not found'), { status: 404 });
    if (!['available', 'reserved'].includes(unit.status)) {
      throw Object.assign(new Error(`Unit cannot be checked out while status is ${unit.status}`), { status: 409 });
    }

    const reservation = (
      await c.query(
        `SELECT * FROM reservations WHERE id = $1 AND customer_id = $2 AND status IN ('Confirmed', 'Active')`,
        [data.reservationId, data.customerId]
      )
    ).rows[0];
    if (!reservation) throw Object.assign(new Error('Active reservation not found for this customer'), { status: 404 });

    const h = (
      await c.query(
        `INSERT INTO handover_checklists(reservation_id, equipment_unit_id, customer_id, checked_out_by, checklist, notes)
         VALUES($1, $2, $3, $4, $5, $6) RETURNING *`,
        [reservation.id, unit.id, data.customerId, userId, JSON.stringify(data.checklist || {}), data.notes || null]
      )
    ).rows[0];

    for (const f of files) {
      await c.query('INSERT INTO condition_photos(handover_id, photo_url, caption) VALUES($1, $2, $3)', [
        h.id,
        `/uploads/${f.filename}`,
        f.originalname,
      ]);
    }

    await c.query(`UPDATE equipment_units SET status = 'rented', updated_at = NOW() WHERE id = $1`, [unit.id]);
    await c.query('COMMIT');
    return h;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}

async function createReturn(data, files, userId) {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');

    const h = (
      await c.query(
        `SELECT h.*, ei.base_daily_rate AS daily_rate, r.start_date, r.end_date
         FROM handover_checklists h
         JOIN equipment_units eu ON eu.id = h.equipment_unit_id
         JOIN equipment_items ei ON ei.id = eu.equipment_id
         JOIN reservations r ON r.id = h.reservation_id
         WHERE h.id = $1 FOR UPDATE`,
        [data.handoverId]
      )
    ).rows[0];
    if (!h) throw Object.assign(new Error('Handover record not found'), { status: 404 });

    const already = (await c.query('SELECT id FROM return_checklists WHERE handover_id = $1', [h.id])).rows[0];
    if (already) throw Object.assign(new Error('This handover has already been returned'), { status: 409 });

    const hasDamage = data.hasDamage === true || data.hasDamage === 'true' || data.hasDamage === '1';
    const ret = (
      await c.query(
        `INSERT INTO return_checklists(handover_id, equipment_unit_id, checked_in_by, checklist, notes, has_damage)
         VALUES($1, $2, $3, $4, $5, $6) RETURNING *`,
        [h.id, h.equipment_unit_id, userId, JSON.stringify(data.checklist || {}), data.notes || null, hasDamage]
      )
    ).rows[0];

    for (const f of files) {
      await c.query('INSERT INTO condition_photos(return_id, photo_url, caption) VALUES($1, $2, $3)', [
        ret.id,
        `/uploads/${f.filename}`,
        f.originalname,
      ]);
    }

    const now = new Date();
    const due = new Date(h.end_date);
    due.setHours(0, 0, 0, 0);
    const actual = new Date(now);
    actual.setHours(0, 0, 0, 0);

    const lateDays = Math.max(0, Math.ceil((actual - due) / 86400000));
    const rentalDays = Math.max(1, Math.ceil((due - new Date(h.start_date)) / 86400000) + 1);
    const rental = money(rentalDays * Number(h.daily_rate));
    const late = money(lateDays * Number(h.daily_rate) * Number(process.env.LATE_FEE_MULTIPLIER || 1.5));
    const deposit = Number(data.depositApplied || 0);
    const total = money(Math.max(0, rental + late - deposit));

    const inv = (
      await c.query(
        `INSERT INTO invoices(reservation_id, customer_id, handover_id, return_id, rental_days, daily_rate, rental_amount, late_days, late_fee, deposit_applied, total_amount)
         VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
        [h.reservation_id, h.customer_id, h.id, ret.id, rentalDays, h.daily_rate, rental, lateDays, late, deposit, total]
      )
    ).rows[0];

    await c.query(
      `UPDATE equipment_units SET status = $1, updated_at = NOW() WHERE id = $2`,
      [hasDamage ? 'damaged' : 'available', h.equipment_unit_id]
    );

    await c.query('COMMIT');
    return {
      returnRecord: ret,
      invoice: inv,
      calculation: {
        rentalDays,
        rentalAmount: rental,
        lateDays,
        lateFee: late,
        damageFee: 0,
        depositApplied: deposit,
        totalAmount: total,
      },
    };
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}

async function approveDamage(id, body, userId) {
  const status = body.approved ? 'Approved' : 'Rejected';
  const amount = body.approved ? Number(body.approvedAmount) : 0;
  const { rows } = await pool.query(
    `UPDATE damage_assessments
     SET status = $1, approved_amount = $2, approved_by = $3, approval_note = $4, approved_at = NOW()
     WHERE id = $5 RETURNING *`,
    [status, amount, userId, body.note || null, id]
  );
  if (!rows[0]) throw Object.assign(new Error('Damage assessment not found'), { status: 404 });

  if (body.approved) {
    await pool.query(
      `UPDATE invoices
       SET damage_fee = $1, total_amount = GREATEST(0, rental_amount + late_fee + $1 - deposit_applied)
       WHERE return_id = $2`,
      [amount, rows[0].return_id]
    );
  }
  return rows[0];
}

async function recordPayment(b) {
  const { rows } = await pool.query(
    `INSERT INTO payments(invoice_id, customer_id, payment_type, amount, method, reference, notes, received_by)
     VALUES($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
    [b.invoiceId || null, b.customerId, b.paymentType, b.amount, b.method || 'Cash', b.reference || null, b.notes || null, b.receivedBy || null]
  );

  if (b.invoiceId) {
    await pool.query(
      `UPDATE invoices i
       SET status = CASE
         WHEN (SELECT COALESCE(SUM(CASE WHEN payment_type = 'Refund' THEN -amount ELSE amount END), 0)
               FROM payments p WHERE p.invoice_id = i.id) >= i.total_amount
         THEN 'Paid' ELSE 'Unpaid'
       END
       WHERE i.id = $1`,
      [b.invoiceId]
    );
  }
  return rows[0];
}

module.exports = {
  findUnit,
  createHandover,
  createReturn,
  approveDamage,
  recordPayment,
};
