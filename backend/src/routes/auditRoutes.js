
const express = require('express');
const router = express.Router();
const pool = require('../config/db');

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM audit_logs ORDER BY created_at DESC'
    );

    res.status(200).json(result.rows);
  } catch (error) {
    console.error('Error fetching audit logs:', error);

    res.status(500).json({
      error: 'Failed to fetch audit logs'
    });
  }
});

router.post('/', async (req, res) => {
  try {
    const {
      user_name,
      action,
      target,
      target_id,
      old_status,
      new_status,
      details
    } = req.body;

    if (!action || !target) {
      return res.status(400).json({
        error: 'Action and target are required'
      });
    }

    const result = await pool.query(
      `INSERT INTO audit_logs
      (
        user_name,
        action,
        target,
        target_id,
        old_status,
        new_status,
        details
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *`,
      [
        user_name || 'System',
        action,
        target,
        target_id || null,
        old_status || null,
        new_status || null,
        details || null
      ]
    );

    res.status(201).json({
      message: 'Audit log created successfully',
      auditLog: result.rows[0]
    });

  } catch (error) {
    console.error('Error creating audit log:', error);

    res.status(500).json({
      error: 'Failed to create audit log'
    });
  }
});

module.exports = router;
