const express = require('express');
const db = require('../config/database');
const Driver = require('../models/driver');
const auth = require('../middleware/auth');
const allowRoles = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { createDriverSchema, updateDriverSchema } = require('../validations');
const catchAsync = require('../utils/catchAsync');

const router = express.Router();

// GET /api/drivers/available - must be before /:id
router.get('/available', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const drivers = Driver.getAvailable();
  res.json(drivers);
}));

// GET /api/drivers
router.get('/', auth, allowRoles('admin', 'fleet_manager', 'safety_officer'), catchAsync(async (req, res) => {
  const { status, search, page, limit } = req.query;
  const drivers = Driver.getAll({ status, search, page, limit });
  res.json(drivers);
}));

// GET /api/drivers/:id
router.get('/:id', auth, allowRoles('admin', 'fleet_manager', 'safety_officer'), catchAsync(async (req, res) => {
  const driver = Driver.getById(req.params.id);
  if (!driver) {
    return res.status(404).json({ error: 'Driver not found' });
  }
  res.json(driver);
}));

// POST /api/drivers
router.post('/', auth, allowRoles('admin', 'fleet_manager'), validate(createDriverSchema), catchAsync(async (req, res) => {
  const { name, license_number, license_category, license_expiry_date, contact_number, safety_score } = req.body;

  const today = new Date().toISOString().split('T')[0];
  if (license_expiry_date < today) {
    return res.status(400).json({ error: 'License expiry date must be in the future' });
  }

  if (Driver.checkLicenseExists(license_number)) {
    return res.status(400).json({ error: 'License number already exists' });
  }

  const driver = Driver.create({ name, license_number, license_category, license_expiry_date, contact_number, safety_score });
  res.status(201).json(driver);
}));

// PUT /api/drivers/:id
router.put('/:id', auth, allowRoles('admin', 'fleet_manager'), validate(updateDriverSchema), catchAsync(async (req, res) => {
  const existing = Driver.getById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Driver not found' });
  }

  const { name, license_number, license_category, license_expiry_date, contact_number, safety_score, status } = req.body;

  if (license_number && license_number !== existing.license_number) {
    if (Driver.checkLicenseExists(license_number, req.params.id)) {
      return res.status(400).json({ error: 'License number already exists' });
    }
  }

  const driver = Driver.update(req.params.id, {
    name: name || existing.name,
    license_number: license_number || existing.license_number,
    license_category: license_category || existing.license_category,
    license_expiry_date: license_expiry_date || existing.license_expiry_date,
    contact_number: contact_number !== undefined ? contact_number : existing.contact_number,
    safety_score: safety_score !== undefined ? safety_score : existing.safety_score,
    status: status || existing.status,
  });

  res.json(driver);
}));

// DELETE /api/drivers/:id
router.delete('/:id', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const existing = Driver.getById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Driver not found' });
  }

  const activeTrip = db.prepare(
    "SELECT id FROM trips WHERE driver_id = ? AND status IN ('draft', 'dispatched') LIMIT 1"
  ).get(req.params.id);

  if (activeTrip) {
    return res.status(400).json({ error: 'Cannot delete driver with active trips' });
  }

  Driver.delete(req.params.id);
  res.json({ message: 'Driver deleted' });
}));

module.exports = router;
