
const express = require('express');
const router = express.Router();
const pool = require('../config/db');

router.get('/', async (req, res) => {
  try {
    const maintenanceResult = await pool.query(
      `SELECT COALESCE(SUM(estimated_cost), 0) AS total
       FROM maintenance_schedules`
    );

    const repairResult = await pool.query(
      `SELECT COALESCE(SUM(repair_cost), 0) AS total
       FROM work_orders`
    );

    const maintenanceCost = Number(
      maintenanceResult.rows[0].total
    );

    const repairCost = Number(
      repairResult.rows[0].total
    );

    res.json({
      totalMaintenanceCost: maintenanceCost,
      totalRepairCost: repairCost,
      combinedExpenses: maintenanceCost + repairCost
    });

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

module.exports = router;
