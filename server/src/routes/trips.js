const express = require('express');
const Trip = require('../models/trip');
const StatusEngine = require('../services/statusEngine');
const auth = require('../middleware/auth');
const allowRoles = require('../middleware/rbac');
const catchAsync = require('../utils/catchAsync');

const router = express.Router();

// GET /api/trips
router.get('/', auth, allowRoles('admin', 'fleet_manager', 'driver'), catchAsync(async (req, res) => {
  const { status, search, date_from, date_to } = req.query;
  const trips = Trip.getAll({ status, search, date_from, date_to });
  res.json(trips);
}));

// GET /api/trips/:id
router.get('/:id', auth, allowRoles('admin', 'fleet_manager', 'driver'), catchAsync(async (req, res) => {
  const trip = Trip.getById(req.params.id);
  if (!trip) {
    return res.status(404).json({ error: 'Trip not found' });
  }
  res.json(trip);
}));

// POST /api/trips — create draft
router.post('/', auth, allowRoles('admin', 'fleet_manager', 'driver'), catchAsync(async (req, res) => {
  const { source, destination, vehicle_id, driver_id, cargo_weight, planned_distance } = req.body;

  if (!source || !destination || !vehicle_id || !driver_id || !cargo_weight || !planned_distance) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const vehicle = require('../config/database').prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicle_id);
  if (!vehicle) {
    return res.status(400).json({ error: 'Vehicle not found' });
  }

  if (cargo_weight > vehicle.max_load_capacity) {
    return res.status(400).json({ error: `Cargo weight (${cargo_weight} kg) exceeds vehicle max load capacity (${vehicle.max_load_capacity} kg)` });
  }

  const trip = Trip.create({
    source,
    destination,
    vehicle_id,
    driver_id,
    cargo_weight,
    planned_distance,
    created_by: req.user.id,
  });

  res.status(201).json(trip);
}));

// PUT /api/trips/:id — update draft
router.put('/:id', auth, allowRoles('admin', 'fleet_manager', 'driver'), catchAsync(async (req, res) => {
  const existing = Trip.getById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Trip not found' });
  }

  if (existing.status !== 'draft') {
    return res.status(400).json({ error: 'Only draft trips can be edited' });
  }

  const { source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, status } = req.body;

  const trip = Trip.update(req.params.id, {
    source: source || existing.source,
    destination: destination || existing.destination,
    vehicle_id: vehicle_id || existing.vehicle_id,
    driver_id: driver_id || existing.driver_id,
    cargo_weight: cargo_weight || existing.cargo_weight,
    planned_distance: planned_distance || existing.planned_distance,
    status: status || existing.status,
  });

  res.json(trip);
}));

// DELETE /api/trips/:id — only draft
router.delete('/:id', auth, allowRoles('admin', 'fleet_manager', 'driver'), catchAsync(async (req, res) => {
  const existing = Trip.getById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Trip not found' });
  }

  if (existing.status !== 'draft') {
    return res.status(400).json({ error: 'Only draft trips can be deleted' });
  }

  Trip.delete(req.params.id);
  res.json({ message: 'Trip deleted' });
}));

// POST /api/trips/:id/dispatch
router.post('/:id/dispatch', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const trip = StatusEngine.dispatchTrip(parseInt(req.params.id));
  res.json(trip);
}));

// POST /api/trips/:id/complete
router.post('/:id/complete', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const { actual_distance, fuel_consumed } = req.body;

  if (actual_distance === undefined || fuel_consumed === undefined) {
    return res.status(400).json({ error: 'actual_distance and fuel_consumed are required' });
  }

  const trip = StatusEngine.completeTrip(parseInt(req.params.id), actual_distance, fuel_consumed);
  res.json(trip);
}));

// POST /api/trips/:id/cancel
router.post('/:id/cancel', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const trip = StatusEngine.cancelTrip(parseInt(req.params.id));
  res.json(trip);
}));

module.exports = router;
