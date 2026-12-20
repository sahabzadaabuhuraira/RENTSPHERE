const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();
const pool = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const equipmentRoutes = require('./routes/equipmentRoutes');

const handoverBillingRoutes = require('./routes/handoverBillingRoutes');

const maintenanceRoutes = require('./routes/maintenanceRoutes');
const workOrderRoutes = require('./routes/workOrderRoutes');
const costRoutes = require('./routes/costRoutes');
const pricingRoutes = require('./routes/pricingRoutes');
const auditRoutes = require('./routes/auditRoutes');
const equipmentAvailabilityRoutes = require('./routes/equipmentAvailabilityRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');

const reservationRoutes = require('./routes/reservationRoutes');

const errorMiddleware = require('./middleware/errorMiddleware');


const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/api/health', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ status: 'OK', dbTime: result.rows[0].now });
  } catch (err) {
    res.status(500).json({ status: 'DB Error', error: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api', equipmentRoutes);

app.use('/api/operations', handoverBillingRoutes);

app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/work-orders', workOrderRoutes);
app.use('/api/costs', costRoutes);
app.use('/api/pricing', pricingRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/equipment-availability', equipmentAvailabilityRoutes);
app.use('/api/analytics', analyticsRoutes);

app.use('/api/reservations', reservationRoutes);

app.use(errorMiddleware);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
module.exports = app;
