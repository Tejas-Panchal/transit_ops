const express = require('express');
const Driver = require('../models/driver');
const auth = require('../middleware/auth');
const allowRoles = require('../middleware/rbac');
const catchAsync = require('../utils/catchAsync');

const router = express.Router();

// GET /api/drivers/available - must be before /:id
router.get('/available', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const drivers = Driver.getAvailable();
  res.json(drivers);
}));

// GET /api/drivers
router.get('/', auth, allowRoles('admin', 'fleet_manager', 'safety_officer'), catchAsync(async (req, res) => {
  const { status, search } = req.query;
  const drivers = Driver.getAll({ status, search });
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
router.post('/', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const { name, license_number, license_category, license_expiry_date, contact_number, safety_score } = req.body;

  if (!name || !license_number || !license_category || !license_expiry_date) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ error: 'Driver name must be at least 2 characters' });
  }

  if (typeof license_number !== 'string' || license_number.trim().length < 3) {
    return res.status(400).json({ error: 'License number must be at least 3 characters' });
  }

  if (!['A', 'B', 'C'].includes(license_category)) {
    return res.status(400).json({ error: 'Invalid license category. Must be: A, B, C' });
  }

  const today = new Date().toISOString().split('T')[0];
  if (license_expiry_date < today) {
    return res.status(400).json({ error: 'License expiry date must be in the future' });
  }

  if (safety_score !== undefined && (Number(safety_score) < 0 || Number(safety_score) > 100)) {
    return res.status(400).json({ error: 'Safety score must be between 0 and 100' });
  }

  if (Driver.checkLicenseExists(license_number)) {
    return res.status(400).json({ error: 'License number already exists' });
  }

  const driver = Driver.create({ name, license_number, license_category, license_expiry_date, contact_number, safety_score });
  res.status(201).json(driver);
}));

// PUT /api/drivers/:id
router.put('/:id', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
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

  const activeTrip = require('../config/database').prepare(
    "SELECT id FROM trips WHERE driver_id = ? AND status IN ('draft', 'dispatched') LIMIT 1"
  ).get(req.params.id);

  if (activeTrip) {
    return res.status(400).json({ error: 'Cannot delete driver with active trips' });
  }

  Driver.delete(req.params.id);
  res.json({ message: 'Driver deleted' });
}));

module.exports = router;
