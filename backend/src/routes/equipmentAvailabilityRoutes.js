
const express = require('express');
const router = express.Router();
const pool = require('../config/db');

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM equipment_availability ORDER BY id DESC'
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
      availability_status,
      maintenance_reason
    } = req.body;

    if (!equipment_id || !equipment_name) {
      return res.status(400).json({
        message: 'Equipment ID and equipment name are required'
      });
    }

    const result = await pool.query(
      `INSERT INTO equipment_availability
      (equipment_id, equipment_name, availability_status, maintenance_reason)
      VALUES ($1, $2, $3, $4)
      RETURNING *`,
      [
        equipment_id,
        equipment_name,
        availability_status || 'Available',
        maintenance_reason || null
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const {
      availability_status,
      maintenance_reason
    } = req.body;

    const result = await pool.query(
      `UPDATE equipment_availability
       SET availability_status = $1,
           maintenance_reason = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [
        availability_status,
        maintenance_reason || null,
        id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Equipment record not found'
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM equipment_availability WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Equipment record not found'
      });
    }

    res.json({
      message: 'Equipment record deleted successfully',
      deletedRecord: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
