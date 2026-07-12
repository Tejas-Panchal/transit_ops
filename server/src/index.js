const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Placeholder route mounts (will be replaced in later phases)
// app.use('/api/auth', require('./routes/auth'));
// app.use('/api/vehicles', require('./routes/vehicles'));
// app.use('/api/drivers', require('./routes/drivers'));
// app.use('/api/trips', require('./routes/trips'));
// app.use('/api/maintenance', require('./routes/maintenance'));
// app.use('/api/fuel-logs', require('./routes/fuelLogs'));
// app.use('/api/expenses', require('./routes/expenses'));
// app.use('/api/reports', require('./routes/reports'));

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
