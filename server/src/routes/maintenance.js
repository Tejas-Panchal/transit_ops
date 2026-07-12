const express = require('express');
const Maintenance = require('../models/maintenance');
const StatusEngine = require('../services/statusEngine');
const auth = require('../middleware/auth');
const allowRoles = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { createMaintenanceSchema, updateMaintenanceSchema } = require('../validations');
const catchAsync = require('../utils/catchAsync');

const router = express.Router();

// GET /api/maintenance
router.get('/', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const { status, search, page, limit } = req.query;
  const logs = Maintenance.getAll({ status, search, page, limit });
  res.json(logs);
}));

// GET /api/maintenance/:id
router.get('/:id', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const log = Maintenance.getById(req.params.id);
  if (!log) {
    return res.status(404).json({ error: 'Maintenance record not found' });
  }
  res.json(log);
}));

// POST /api/maintenance — create (auto-sets vehicle to in_shop)
router.post('/', auth, allowRoles('admin', 'fleet_manager'), validate(createMaintenanceSchema), catchAsync(async (req, res) => {
  const { vehicle_id, description, cost, date } = req.body;
  const log = StatusEngine.createMaintenance(parseInt(vehicle_id), { description, cost, date });
  res.status(201).json(log);
}));

// PUT /api/maintenance/:id — update (only open records)
router.put('/:id', auth, allowRoles('admin', 'fleet_manager'), validate(updateMaintenanceSchema), catchAsync(async (req, res) => {
  const existing = Maintenance.getById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Maintenance record not found' });
  }

  if (existing.status !== 'open') {
    return res.status(400).json({ error: 'Only open records can be edited' });
  }

  const { vehicle_id, description, cost, date } = req.body;
  const log = Maintenance.update(req.params.id, {
    vehicle_id: vehicle_id || existing.vehicle_id,
    description: description || existing.description,
    cost: cost || existing.cost,
    date: date || existing.date,
  });

  res.json(log);
}));

// POST /api/maintenance/:id/close
router.post('/:id/close', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const log = StatusEngine.closeMaintenance(parseInt(req.params.id));
  res.json(log);
}));

// DELETE /api/maintenance/:id
router.delete('/:id', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const existing = Maintenance.getById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Maintenance record not found' });
  }

  Maintenance.delete(req.params.id);

  if (existing.status === 'open') {
    const vehicle = require('../config/database').prepare('SELECT * FROM vehicles WHERE id = ?').get(existing.vehicle_id);
    if (vehicle && vehicle.status === 'in_shop') {
      require('../config/database').prepare("UPDATE vehicles SET status = 'available', updated_at = CURRENT_TIMESTAMP WHERE id = ?").run(existing.vehicle_id);
    }
  }

  res.json({ message: 'Maintenance record deleted' });
}));

module.exports = router;
