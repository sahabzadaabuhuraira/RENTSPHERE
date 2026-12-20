const { Router } = require('express');
const pool = require('../config/db');
const { asyncHandler } = require('../middleware/errorMiddleware');
const authMiddleware = require('../middleware/authMiddleware');

const router = Router();
router.use(authMiddleware);

router.get(
  '/predictive-maintenance',
  asyncHandler(async (_req, res) => {
    const { rows } = await pool.query(`
      SELECT
        ei.id AS equipment_id,
        ei.name AS equipment_name,
        ei.base_daily_rate,
        COUNT(wo.id)::int AS repair_count,
        COALESCE(SUM(wo.repair_cost), 0)::numeric(12,2) AS total_repair_cost,
        MAX(wo.reported_date) AS last_repair_date,
        CASE
          WHEN COUNT(wo.id) >= 3
            OR COALESCE(SUM(wo.repair_cost), 0) >= (COALESCE(ei.base_daily_rate, 0) * 15)
            THEN 'High Risk'
          WHEN COUNT(wo.id) = 2
            OR COALESCE(SUM(wo.repair_cost), 0) >= (COALESCE(ei.base_daily_rate, 0) * 8)
            THEN 'Medium Risk'
          ELSE 'Low Risk'
        END AS risk_level
      FROM equipment_items ei
      LEFT JOIN work_orders wo
        ON wo.equipment_id::text = ei.id::text
        OR LOWER(wo.equipment_name) = LOWER(ei.name)
      GROUP BY ei.id, ei.name, ei.base_daily_rate
      HAVING COUNT(wo.id) > 0
      ORDER BY repair_count DESC, total_repair_cost DESC
    `);

    res.json(rows);
  })
);

router.get(
  '/notifications',
  asyncHandler(async (_req, res) => {
    const { rows } = await pool.query(`
      SELECT
        r.id AS reservation_id,
        c.full_name AS customer_name,
        r.start_date,
        r.end_date,
        r.status,
        CASE
          WHEN r.status = 'Active' AND r.end_date < CURRENT_DATE THEN 'OVERDUE'
          WHEN r.status = 'Active' AND r.end_date = CURRENT_DATE THEN 'RETURN_TODAY'
          WHEN r.status = 'Confirmed' AND r.start_date <= CURRENT_DATE + 1 THEN 'PICKUP_SOON'
          ELSE 'INFO'
        END AS alert_type,
        CASE
          WHEN r.status = 'Active' AND r.end_date < CURRENT_DATE
            THEN 'Overdue by ' || (CURRENT_DATE - r.end_date) || ' day(s)'
          WHEN r.status = 'Active' AND r.end_date = CURRENT_DATE
            THEN 'Return due today'
          WHEN r.status = 'Confirmed' AND r.start_date = CURRENT_DATE
            THEN 'Scheduled for pickup today'
          WHEN r.status = 'Confirmed' AND r.start_date = CURRENT_DATE + 1
            THEN 'Scheduled for pickup tomorrow'
          ELSE 'Upcoming booking'
        END AS message
      FROM reservations r
      LEFT JOIN customers c ON c.id = r.customer_id
      WHERE
        (r.status = 'Active' AND r.end_date <= CURRENT_DATE)
        OR (r.status = 'Confirmed' AND r.start_date <= CURRENT_DATE + 1)
      ORDER BY
        CASE
          WHEN r.status = 'Active' AND r.end_date < CURRENT_DATE THEN 1
          WHEN r.status = 'Active' AND r.end_date = CURRENT_DATE THEN 2
          ELSE 3
        END,
        r.end_date ASC
    `);

    res.json(rows);
  })
);

router.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const [unitsRes, revenueRes, downtimeRes, profitableRes, damagedRes] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*)::int AS total_units,
          COUNT(*) FILTER (WHERE status = 'available')::int AS available_units,
          COUNT(*) FILTER (WHERE status = 'reserved')::int AS reserved_units,
          COUNT(*) FILTER (WHERE status = 'rented')::int AS rented_units,
          COUNT(*) FILTER (WHERE status = 'maintenance')::int AS maintenance_units,
          COUNT(*) FILTER (WHERE status = 'damaged')::int AS damaged_units,
          COUNT(*) FILTER (WHERE status = 'retired')::int AS retired_units
        FROM equipment_units
      `),
      pool.query(`
        SELECT
          COALESCE(SUM(total_estimated) FILTER (WHERE status IN ('Confirmed', 'Active', 'Completed')), 0)::numeric(12,2) AS gross_revenue,
          COALESCE(SUM(refund_amount) FILTER (WHERE status = 'Cancelled'), 0)::numeric(12,2) AS total_refunds,
          COUNT(*) FILTER (WHERE status = 'Active')::int AS active_rentals,
          COUNT(*) FILTER (WHERE status = 'Pending')::int AS pending_requests
        FROM reservations
      `),
      pool.query(`
        SELECT
          COUNT(*)::int AS total_work_orders,
          COALESCE(SUM(repair_cost), 0)::numeric(12,2) AS total_maintenance_cost
        FROM work_orders
      `),
      pool.query(`
        SELECT
          ei.id,
          ei.name,
          COUNT(DISTINCT ri.reservation_id)::int AS rental_count,
          COALESCE(SUM(ri.subtotal), 0)::numeric(12,2) AS total_revenue
        FROM equipment_items ei
        LEFT JOIN reservation_items ri ON ri.equipment_id = ei.id
        LEFT JOIN reservations r ON r.id = ri.reservation_id AND r.status IN ('Confirmed', 'Active', 'Completed')
        GROUP BY ei.id, ei.name
        ORDER BY total_revenue DESC
        LIMIT 5
      `),
      pool.query(`
        SELECT
          ei.id,
          COALESCE(MAX(wo.equipment_id::text), ei.id::text) AS serial_number,
          ei.name AS equipment_name,
          COUNT(wo.id)::int AS repair_count,
          COALESCE(SUM(wo.repair_cost), 0)::numeric(12,2) AS repair_cost
        FROM equipment_items ei
        LEFT JOIN work_orders wo
          ON wo.equipment_id::text = ei.id::text
          OR LOWER(wo.equipment_name) = LOWER(ei.name)
        WHERE wo.id IS NOT NULL
        GROUP BY ei.id, ei.name
        ORDER BY repair_cost DESC, repair_count DESC
        LIMIT 5
      `),
    ]);

    const u = unitsRes.rows[0];
    const activeFleet = Math.max(1, u.total_units - u.retired_units);
    const utilizationRate = Math.round(((u.rented_units + u.reserved_units) / activeFleet) * 100);

    res.json({
      units: { ...u, utilization_rate: utilizationRate },
      revenue: revenueRes.rows[0],
      downtime: downtimeRes.rows[0],
      top_profitable: profitableRes.rows,
      top_damaged: damagedRes.rows,
    });
  })
);

module.exports = router;
