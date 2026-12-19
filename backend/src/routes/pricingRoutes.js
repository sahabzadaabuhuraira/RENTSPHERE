
const express = require('express');
const router = express.Router();
const pool = require('../config/db');

const calculatePrice = (basePrice, demandLevel, utilizationRate) => {
  let multiplier = 1.00;

  if (demandLevel === 'High' || utilizationRate >= 80) {
    multiplier = 1.25;
  } else if (demandLevel === 'Low' && utilizationRate < 30) {
    multiplier = 0.90;
  }

  return {
    multiplier,
    finalPrice: Number((basePrice * multiplier).toFixed(2))
  };
};

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM pricing_rules ORDER BY id DESC'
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
      base_price,
      demand_level,
      utilization_rate
    } = req.body;

    if (!equipment_id || !equipment_name || base_price === undefined) {
      return res.status(400).json({
        message: 'Equipment ID, name and base price are required.'
      });
    }

    const price = Number(base_price);
    const utilization = Number(utilization_rate ?? 0);
    const demand = demand_level || 'Normal';

    if (!Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        message: 'Base price must be a valid non-negative number.'
      });
    }

    if (!Number.isFinite(utilization) || utilization < 0 || utilization > 100) {
      return res.status(400).json({
        message: 'Utilization rate must be between 0 and 100.'
      });
    }

    if (!['Low', 'Normal', 'High'].includes(demand)) {
      return res.status(400).json({
        message: 'Invalid demand level.'
      });
    }

    const { multiplier, finalPrice } = calculatePrice(
      price,
      demand,
      utilization
    );

    const result = await pool.query(
      `INSERT INTO pricing_rules
       (equipment_id, equipment_name, base_price, demand_level,
        utilization_rate, price_multiplier, final_price)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        equipment_id,
        equipment_name,
        price,
        demand,
        utilization,
        multiplier,
        finalPrice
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
      equipment_name,
      base_price,
      demand_level,
      utilization_rate
    } = req.body;

    const price = Number(base_price);
    const utilization = Number(utilization_rate);
    const demand = demand_level;

    if (
      !equipment_name ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isFinite(utilization) ||
      utilization < 0 ||
      utilization > 100 ||
      !['Low', 'Normal', 'High'].includes(demand)
    ) {
      return res.status(400).json({
        message: 'Please provide valid pricing details.'
      });
    }

    const { multiplier, finalPrice } = calculatePrice(
      price,
      demand,
      utilization
    );

    const result = await pool.query(
      `UPDATE pricing_rules
       SET equipment_name = $1,
           base_price = $2,
           demand_level = $3,
           utilization_rate = $4,
           price_multiplier = $5,
           final_price = $6
       WHERE id = $7
       RETURNING *`,
      [
        equipment_name,
        price,
        demand,
        utilization,
        multiplier,
        finalPrice,
        id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Pricing rule not found.'
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM pricing_rules WHERE id = $1 RETURNING *',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Pricing rule not found.'
      });
    }

    res.json({
      message: 'Pricing rule deleted successfully.',
      deletedRecord: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
