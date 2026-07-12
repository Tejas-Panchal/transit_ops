const express = require('express');
const Vehicle = require('../models/vehicle');
const auth = require('../middleware/auth');
const allowRoles = require('../middleware/rbac');
const catchAsync = require('../utils/catchAsync');

const router = express.Router();

// GET /api/vehicles/available - must be before /:id
router.get('/available', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const vehicles = Vehicle.getAvailable();
  res.json(vehicles);
}));

// GET /api/vehicles
router.get('/', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const { type, status, region, search } = req.query;
  const vehicles = Vehicle.getAll({ type, status, region, search });
  res.json(vehicles);
}));

// GET /api/vehicles/:id
router.get('/:id', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const vehicle = Vehicle.getById(req.params.id);
  if (!vehicle) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }
  res.json(vehicle);
}));

// POST /api/vehicles
router.post('/', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const { registration_number, name, type, max_load_capacity, odometer, acquisition_cost, region } = req.body;

  if (!registration_number || !name || !type || !max_load_capacity || !acquisition_cost) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (Vehicle.checkRegistrationExists(registration_number)) {
    return res.status(400).json({ error: 'Registration number already exists' });
  }

  const vehicle = Vehicle.create({ registration_number, name, type, max_load_capacity, odometer, acquisition_cost, region });
  res.status(201).json(vehicle);
}));

// PUT /api/vehicles/:id
router.put('/:id', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const existing = Vehicle.getById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }

  const { registration_number, name, type, max_load_capacity, odometer, acquisition_cost, region, status } = req.body;

  if (registration_number && registration_number !== existing.registration_number) {
    if (Vehicle.checkRegistrationExists(registration_number, req.params.id)) {
      return res.status(400).json({ error: 'Registration number already exists' });
    }
  }

  const vehicle = Vehicle.update(req.params.id, {
    registration_number: registration_number || existing.registration_number,
    name: name || existing.name,
    type: type || existing.type,
    max_load_capacity: max_load_capacity || existing.max_load_capacity,
    odometer: odometer !== undefined ? odometer : existing.odometer,
    acquisition_cost: acquisition_cost || existing.acquisition_cost,
    region: region !== undefined ? region : existing.region,
    status: status || existing.status,
  });

  res.json(vehicle);
}));

// DELETE /api/vehicles/:id
router.delete('/:id', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const existing = Vehicle.getById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }

  const activeTrip = require('../config/database').prepare(
    "SELECT id FROM trips WHERE vehicle_id = ? AND status IN ('draft', 'dispatched') LIMIT 1"
  ).get(req.params.id);

  if (activeTrip) {
    return res.status(400).json({ error: 'Cannot delete vehicle with active trips' });
  }

  Vehicle.delete(req.params.id);
  res.json({ message: 'Vehicle deleted' });
}));

module.exports = router;
