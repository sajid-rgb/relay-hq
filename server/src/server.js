require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/db');
const apiRoutes = require('./routes');
const { errorHandler } = require('./middlewares/errorHandler');
const migrate = require('./scripts/migrate');

const app = express();
const PORT = process.env.PORT || 5000;

(async () => {
  try {
    await connectDB();
    await migrate();
  } catch (err) {
    console.error('Failed to initialize database schema:', err);
  }
})();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.status(200).json({
    status: 'online',
    system: 'Central HQ Multi-Outlet F&B Management System API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      outlets: '/api/outlets',
      masterMenu: '/api/menu/master',
      outletMenu: '/api/menu/outlets/:outletId',
      inventory: '/api/inventory/outlets/:outletId',
      orders: '/api/orders',
      reports: {
        summary: '/api/reports/summary',
        revenueByOutlet: '/api/reports/revenue',
        topSellingItems: '/api/reports/top-items/:outletId'
      }
    }
  });
});

app.use('/api', apiRoutes);

app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
}

module.exports = app;
