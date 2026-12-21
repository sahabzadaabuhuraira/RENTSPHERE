const express = require('express');
const router = express.Router();
const pool = require('../config/db');

router.get('/', async (req, res) => {
  try {
    const repairResult = await pool.query(
      `SELECT COALESCE(SUM(repair_cost), 0) AS total
       FROM work_orders`
    );

    const repairCost = Number(repairResult.rows[0].total);

    res.json({
      totalMaintenanceCost: 0,
      totalRepairCost: repairCost,
      combinedExpenses: repairCost
    });
  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

module.exports = router;
