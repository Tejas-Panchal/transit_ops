const express = require('express');
const FuelLog = require('../models/fuelLog');
const auth = require('../middleware/auth');
const allowRoles = require('../middleware/rbac');
const catchAsync = require('../utils/catchAsync');

const router = express.Router();

// GET /api/fuel-logs
router.get('/', auth, allowRoles('admin', 'financial_analyst'), catchAsync(async (req, res) => {
  const { search } = req.query;
  const logs = FuelLog.getAll({ search });
  res.json(logs);
}));

// GET /api/fuel-logs/:id
router.get('/:id', auth, allowRoles('admin', 'financial_analyst'), catchAsync(async (req, res) => {
  const log = FuelLog.getById(req.params.id);
  if (!log) {
    return res.status(404).json({ error: 'Fuel log not found' });
  }
  res.json(log);
}));

// POST /api/fuel-logs
router.post('/', auth, allowRoles('admin', 'financial_analyst'), catchAsync(async (req, res) => {
  const { vehicle_id, trip_id, liters, cost_per_liter, date } = req.body;

  if (!vehicle_id || !liters || !cost_per_liter || !date) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (Number(liters) <= 0) {
    return res.status(400).json({ error: 'Liters must be greater than 0' });
  }

  if (Number(cost_per_liter) <= 0) {
    return res.status(400).json({ error: 'Cost per liter must be greater than 0' });
  }

  const vehicle = require('../config/database').prepare('SELECT id FROM vehicles WHERE id = ?').get(vehicle_id);
  if (!vehicle) {
    return res.status(400).json({ error: 'Vehicle not found' });
  }

  if (trip_id) {
    const trip = require('../config/database').prepare('SELECT id FROM trips WHERE id = ?').get(trip_id);
    if (!trip) {
      return res.status(400).json({ error: 'Trip not found' });
    }
  }

  const log = FuelLog.create({ vehicle_id, trip_id, liters, cost_per_liter, date });
  res.status(201).json(log);
}));

// PUT /api/fuel-logs/:id
router.put('/:id', auth, allowRoles('admin', 'financial_analyst'), catchAsync(async (req, res) => {
  const existing = FuelLog.getById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Fuel log not found' });
  }

  const { vehicle_id, trip_id, liters, cost_per_liter, date } = req.body;
  const log = FuelLog.update(req.params.id, {
    vehicle_id: vehicle_id || existing.vehicle_id,
    trip_id: trip_id !== undefined ? trip_id : existing.trip_id,
    liters: liters || existing.liters,
    cost_per_liter: cost_per_liter || existing.cost_per_liter,
    date: date || existing.date,
  });

  res.json(log);
}));

// DELETE /api/fuel-logs/:id
router.delete('/:id', auth, allowRoles('admin', 'financial_analyst'), catchAsync(async (req, res) => {
  const existing = FuelLog.getById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Fuel log not found' });
  }

  FuelLog.delete(req.params.id);
  res.json({ message: 'Fuel log deleted' });
}));

module.exports = router;
