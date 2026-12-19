
const express = require('express');
const router = express.Router();
const pool = require('../config/db');

const createAuditLog = async ({
  action,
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
        'Work Order',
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

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM work_orders ORDER BY id DESC'
    );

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
      issue_title,
      description,
      priority,
      assigned_technician,
      repair_cost,
      reported_date
    } = req.body;

    if (!equipment_id || !equipment_name || !issue_title) {
      return res.status(400).json({
        message: 'Equipment ID, equipment name and issue title are required.'
      });
    }

    const result = await pool.query(
      `INSERT INTO work_orders
      (equipment_id, equipment_name, issue_title, description,
       priority, assigned_technician, repair_cost, reported_date)
      VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8::date, CURRENT_DATE))
      RETURNING *`,
      [
        equipment_id,
        equipment_name,
        issue_title,
        description || null,
        priority || 'Medium',
        assigned_technician || null,
        repair_cost || 0,
        reported_date || null
      ]
    );

    const newRecord = result.rows[0];

    await createAuditLog({
      action: 'CREATE',
      target_id: newRecord.id,
      old_status: null,
      new_status: newRecord.status,
      details: `Work order created for ${newRecord.equipment_name}: ${newRecord.issue_title}`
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
      issue_title,
      description,
      priority,
      status,
      assigned_technician,
      repair_cost,
      completed_date
    } = req.body;

    const oldRecord = await pool.query(
      'SELECT * FROM work_orders WHERE id = $1',
      [id]
    );

    if (oldRecord.rows.length === 0) {
      return res.status(404).json({
        message: 'Work order not found'
      });
    }

    const result = await pool.query(
      `UPDATE work_orders
       SET issue_title = $1,
           description = $2,
           priority = $3,
           status = $4,
           assigned_technician = $5,
           repair_cost = $6,
           completed_date = $7
       WHERE id = $8
       RETURNING *`,
      [
        issue_title,
        description || null,
        priority,
        status,
        assigned_technician || null,
        repair_cost,
        completed_date || null,
        id
      ]
    );

    const updatedRecord = result.rows[0];

    await createAuditLog({
      action: 'UPDATE',
      target_id: updatedRecord.id,
      old_status: oldRecord.rows[0].status,
      new_status: updatedRecord.status,
      details: `Work order updated: ${updatedRecord.issue_title}`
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
      'DELETE FROM work_orders WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Work order not found'
      });
    }

    const deletedRecord = result.rows[0];

    await createAuditLog({
      action: 'DELETE',
      target_id: deletedRecord.id,
      old_status: deletedRecord.status,
      new_status: null,
      details: `Work order deleted: ${deletedRecord.issue_title}`
    });

    res.json({
      message: 'Work order deleted successfully',
      deletedRecord
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
