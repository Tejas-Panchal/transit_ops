const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Route mounts
app.use('/api/auth', require('./routes/auth'));
app.use('/api/vehicles', require('./routes/vehicles'));
app.use('/api/drivers', require('./routes/drivers'));
app.use('/api/trips', require('./routes/trips'));
app.use('/api/maintenance', require('./routes/maintenance'));
app.use('/api/fuel-logs', require('./routes/fuelLogs'));
app.use('/api/expenses', require('./routes/expenses'));
app.use('/api/reports', require('./routes/reports'));

// Email reminders — manual trigger
const auth = require('./middleware/auth');
const allowRoles = require('./middleware/rbac');
const catchAsync = require('./utils/catchAsync');

app.post('/api/email-reminders/check', auth, allowRoles('admin'), catchAsync(async (req, res) => {
  const { sendLicenseReminders } = require('./services/emailService');
  const result = await sendLicenseReminders();
  res.json({ message: `Sent ${result.sent} reminder(s)`, urls: result.urls });
}));

// Daily cron: check license expirations at 8 AM
cron.schedule('0 8 * * *', async () => {
  console.log('[CRON] Running license expiry check...');
  try {
    const { sendLicenseReminders } = require('./services/emailService');
    const result = await sendLicenseReminders();
    console.log(`[CRON] Sent ${result.sent} license reminder(s)`);
  } catch (err) {
    console.error('[CRON] Failed:', err.message);
  }
});

// Global error handler
app.use((err, req, res, next) => {
  if (err.status && err.status < 500) {
    // Expected business errors (AppError) — no stack trace
  } else {
    console.error(err.stack);
  }
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error'
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
