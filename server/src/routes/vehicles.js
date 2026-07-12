const express = require('express');
const path = require('path');
const Vehicle = require('../models/vehicle');
const auth = require('../middleware/auth');
const allowRoles = require('../middleware/rbac');
const catchAsync = require('../utils/catchAsync');
const upload = require('../middleware/upload');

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

  if (typeof registration_number !== 'string' || registration_number.trim().length < 3) {
    return res.status(400).json({ error: 'Registration number must be at least 3 characters' });
  }

  if (typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ error: 'Vehicle name must be at least 2 characters' });
  }

  if (!['truck', 'van', 'car', 'bus'].includes(type)) {
    return res.status(400).json({ error: 'Invalid vehicle type. Must be: truck, van, car, bus' });
  }

  if (Number(max_load_capacity) <= 0) {
    return res.status(400).json({ error: 'Max load capacity must be greater than 0' });
  }

  if (Number(acquisition_cost) <= 0) {
    return res.status(400).json({ error: 'Acquisition cost must be greater than 0' });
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

  if (status === 'retired' && existing.status !== 'retired') {
    const db = require('../config/database');
    const activeTrip = db.prepare(
      "SELECT id FROM trips WHERE vehicle_id = ? AND status IN ('draft', 'dispatched') LIMIT 1"
    ).get(req.params.id);
    if (activeTrip) {
      return res.status(400).json({ error: 'Cannot retire vehicle with active trips' });
    }
    const openMaintenance = db.prepare(
      "SELECT id FROM maintenance_logs WHERE vehicle_id = ? AND status = 'open' LIMIT 1"
    ).get(req.params.id);
    if (openMaintenance) {
      return res.status(400).json({ error: 'Cannot retire vehicle with open maintenance records' });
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
  Vehicle.deleteAllDocuments(req.params.id);
  res.json({ message: 'Vehicle deleted' });
}));

// POST /api/vehicles/:id/documents - upload document
router.post('/:id/documents', auth, allowRoles('admin', 'fleet_manager'), upload.single('document'), catchAsync(async (req, res) => {
  const vehicle = Vehicle.getById(req.params.id);
  if (!vehicle) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const doc = Vehicle.addDocument(req.params.id, {
    filename: req.file.filename,
    original_name: req.file.originalname,
    mimetype: req.file.mimetype,
  });

  res.status(201).json(doc);
}));

// GET /api/vehicles/:id/documents - list documents
router.get('/:id/documents', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const vehicle = Vehicle.getById(req.params.id);
  if (!vehicle) {
    return res.status(404).json({ error: 'Vehicle not found' });
  }
  res.json(Vehicle.getDocuments(req.params.id));
}));

// GET /api/vehicles/:id/documents/:docId/download - download document
router.get('/:id/documents/:docId/download', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const docs = Vehicle.getDocuments(req.params.id);
  const doc = docs.find(d => d.id === parseInt(req.params.docId));
  if (!doc) {
    return res.status(404).json({ error: 'Document not found' });
  }

  const filePath = path.join(__dirname, '../../uploads', doc.filename);
  res.download(filePath, doc.original_name);
}));

// DELETE /api/vehicles/:id/documents/:docId - delete document
router.delete('/:id/documents/:docId', auth, allowRoles('admin', 'fleet_manager'), catchAsync(async (req, res) => {
  const docs = Vehicle.getDocuments(req.params.id);
  const doc = docs.find(d => d.id === parseInt(req.params.docId));
  if (!doc) {
    return res.status(404).json({ error: 'Document not found' });
  }

  Vehicle.deleteDocument(req.params.docId);
  res.json({ message: 'Document deleted' });
}));

module.exports = router;
