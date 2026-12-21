const express = require('express');
const router = express.Router();
const pool = require('../config/db');

const createAuditLog = async ({
  action,
  target,
  target_id,
  old_status,
  new_status,
  details
}) => {
  try {
    await pool.query(
      `INSERT INTO audit_logs
      (user_name, action, target, target_id, old_status, new_status, details)
      VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        'System',
        action,
        target,
        target_id,
        old_status || null,
        new_status || null,
        details || null
      ]
    );
  } catch (error) {
    console.error('Audit logging failed:', error.message);
  }
};

const syncEquipmentAvailability = async (equipment) => {
  try {
    const activeResult = await pool.query(
      `SELECT COUNT(*) AS total
       FROM maintenance_schedules
       WHERE equipment_id = $1
       AND status = 'In Progress'`,
      [equipment.equipment_id]
    );

    const isUnderMaintenance =
      Number(activeResult.rows[0].total) > 0;

    const availabilityStatus = isUnderMaintenance
      ? 'Under Maintenance'
      : 'Available';

    const maintenanceReason = isUnderMaintenance
      ? equipment.description || 'Maintenance in progress'
      : null;

    await pool.query(
      `INSERT INTO equipment_availability
      (equipment_id, equipment_name, availability_status, maintenance_reason)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (equipment_id)
      DO UPDATE SET
        equipment_name = EXCLUDED.equipment_name,
        availability_status = EXCLUDED.availability_status,
        maintenance_reason = EXCLUDED.maintenance_reason,
        updated_at = CURRENT_TIMESTAMP`,
      [
        equipment.equipment_id,
        equipment.equipment_name,
        availabilityStatus,
        maintenanceReason
      ]
    );
  } catch (error) {
    console.error('Equipment availability update failed:', error.message);
  }
};

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM maintenance_schedules ORDER BY id DESC'
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/history', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        'Maintenance' AS record_source,
        equipment_id,
        equipment_name,
        maintenance_type AS record_type,
        description,
        status,
        assigned_technician,
        repair_cost AS cost,
        scheduled_date::date AS record_date,
        created_at
      FROM maintenance_schedules

      UNION ALL

      SELECT
        id,
        'Work Order' AS record_source,
        equipment_id,
        equipment_name,
        'Repair' AS record_type,
        CASE
          WHEN description IS NULL OR description = ''
          THEN issue_title
          ELSE issue_title || ': ' || description
        END AS description,
        status,
        assigned_technician,
        repair_cost AS cost,
        reported_date::date AS record_date,
        created_at
      FROM work_orders

      ORDER BY record_date DESC, created_at DESC
    `);

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      equipment_id,
      equipment_name,
      maintenance_type,
      description,
      scheduled_date,
      next_due_date,
      assigned_technician,
      repair_cost,
      estimated_cost
    } = req.body;

    const costValue = repair_cost ?? estimated_cost ?? 0;

    const result = await pool.query(
      `INSERT INTO maintenance_schedules
      (equipment_id, equipment_name, maintenance_type, description,
      scheduled_date, next_due_date, assigned_technician, repair_cost)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *`,
      [
        equipment_id,
        equipment_name,
        maintenance_type,
        description,
        scheduled_date,
        next_due_date,
        assigned_technician,
        costValue
      ]
    );

    const newRecord = result.rows[0];

    await syncEquipmentAvailability(newRecord);

    await createAuditLog({
      action: 'CREATE',
      target: 'Maintenance Schedule',
      target_id: newRecord.id,
      old_status: null,
      new_status: newRecord.status,
      details: `Maintenance schedule created for ${newRecord.equipment_name}`
    });

    res.status(201).json(newRecord);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const {
      equipment_name,
      maintenance_type,
      description,
      scheduled_date,
      next_due_date,
      status,
      assigned_technician,
      repair_cost,
      estimated_cost
    } = req.body;

    const costValue = repair_cost ?? estimated_cost ?? 0;

    const oldRecord = await pool.query(
      'SELECT * FROM maintenance_schedules WHERE id = $1',
      [id]
    );

    if (oldRecord.rows.length === 0) {
      return res.status(404).json({
        message: 'Maintenance record not found'
      });
    }

    const result = await pool.query(
      `UPDATE maintenance_schedules
       SET equipment_name = $1,
           maintenance_type = $2,
           description = $3,
           scheduled_date = $4,
           next_due_date = $5,
           status = $6,
           assigned_technician = $7,
           repair_cost = $8
       WHERE id = $9
       RETURNING *`,
      [
        equipment_name,
        maintenance_type,
        description,
        scheduled_date,
        next_due_date,
        status,
        assigned_technician,
        costValue,
        id
      ]
    );

    const updatedRecord = result.rows[0];

    await syncEquipmentAvailability({
      ...updatedRecord,
      equipment_id: oldRecord.rows[0].equipment_id
    });

    await createAuditLog({
      action: 'UPDATE',
      target: 'Maintenance Schedule',
      target_id: updatedRecord.id,
      old_status: oldRecord.rows[0].status,
      new_status: updatedRecord.status,
      details: `Maintenance schedule updated for ${updatedRecord.equipment_name}`
    });

    res.json(updatedRecord);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM maintenance_schedules WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Maintenance record not found'
      });
    }

    const deletedRecord = result.rows[0];

    await syncEquipmentAvailability(deletedRecord);

    await createAuditLog({
      action: 'DELETE',
      target: 'Maintenance Schedule',
      target_id: deletedRecord.id,
      old_status: deletedRecord.status,
      new_status: null,
      details: `Maintenance schedule deleted for ${deletedRecord.equipment_name}`
    });

    res.json({
      message: 'Maintenance schedule deleted successfully',
      deletedRecord
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
