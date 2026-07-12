const express = require('express');
const db = require('../config/database');
const auth = require('../middleware/auth');
const allowRoles = require('../middleware/rbac');
const catchAsync = require('../utils/catchAsync');
const { generatePDF } = require('../utils/pdfExport');

const router = express.Router();

// GET /api/reports/dashboard — KPI aggregation (all authenticated roles)
router.get('/dashboard', auth, allowRoles('admin', 'fleet_manager', 'driver', 'safety_officer', 'financial_analyst'), catchAsync(async (req, res) => {
  const totalVehicles = db.prepare('SELECT COUNT(*) as count FROM vehicles').get().count;
  const activeVehicles = db.prepare("SELECT COUNT(*) as count FROM vehicles WHERE status = 'on_trip'").get().count;
  const availableVehicles = db.prepare("SELECT COUNT(*) as count FROM vehicles WHERE status = 'available'").get().count;
  const inShopVehicles = db.prepare("SELECT COUNT(*) as count FROM vehicles WHERE status = 'in_shop'").get().count;

  const totalTrips = db.prepare('SELECT COUNT(*) as count FROM trips').get().count;
  const activeTrips = db.prepare("SELECT COUNT(*) as count FROM trips WHERE status = 'dispatched'").get().count;
  const pendingTrips = db.prepare("SELECT COUNT(*) as count FROM trips WHERE status = 'draft'").get().count;
  const completedTrips = db.prepare("SELECT COUNT(*) as count FROM trips WHERE status = 'completed'").get().count;

  const totalDrivers = db.prepare('SELECT COUNT(*) as count FROM drivers').get().count;
  const driversOnDuty = db.prepare("SELECT COUNT(*) as count FROM drivers WHERE status = 'on_trip'").get().count;

  const fleetUtilization = totalVehicles > 0 ? Math.round((activeVehicles / totalVehicles) * 100) : 0;

  const totalFuelCost = db.prepare('SELECT COALESCE(SUM(total_cost), 0) as total FROM fuel_logs').get().total;
  const totalMaintenanceCost = db.prepare("SELECT COALESCE(SUM(cost), 0) as total FROM maintenance_logs").get().total;
  const totalExpenseCost = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM expenses').get().total;
  const operationalCosts = totalFuelCost + totalMaintenanceCost + totalExpenseCost;

  res.json({
    totalVehicles,
    activeVehicles,
    availableVehicles,
    inShopVehicles,
    totalTrips,
    activeTrips,
    pendingTrips,
    completedTrips,
    totalDrivers,
    driversOnDuty,
    fleetUtilization,
    totalFuelCost,
    totalMaintenanceCost,
    totalExpenseCost,
    operationalCosts,
  });
}));

// GET /api/reports/fuel-efficiency — fleet-wide fuel efficiency per vehicle
router.get('/fuel-efficiency', auth, allowRoles('admin', 'fleet_manager', 'financial_analyst'), catchAsync(async (req, res) => {
  const rows = db.prepare(`
    SELECT v.id, v.name, v.registration_number,
           COALESCE(SUM(t.actual_distance), 0) as total_distance,
           COALESCE(SUM(t.fuel_consumed), 0) as total_fuel,
           CASE WHEN COALESCE(SUM(t.fuel_consumed), 0) > 0
                THEN ROUND(SUM(t.actual_distance) / SUM(t.fuel_consumed), 2)
                ELSE 0 END as km_per_liter
    FROM vehicles v
    LEFT JOIN trips t ON v.id = t.vehicle_id AND t.status = 'completed'
    GROUP BY v.id
    ORDER BY km_per_liter DESC
  `).all();

  res.json(rows);
}));

// GET /api/reports/operational-costs — cost breakdown per vehicle
router.get('/operational-costs', auth, allowRoles('admin', 'fleet_manager', 'financial_analyst'), catchAsync(async (req, res) => {
  const rows = db.prepare(`
    SELECT v.id, v.name, v.registration_number,
           COALESCE((
             SELECT SUM(f.total_cost) FROM fuel_logs f WHERE f.vehicle_id = v.id
           ), 0) as fuel_cost,
           COALESCE((
             SELECT SUM(m.cost) FROM maintenance_logs m WHERE m.vehicle_id = v.id
           ), 0) as maintenance_cost,
           COALESCE((
             SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id
           ), 0) as expense_cost
    FROM vehicles v
    ORDER BY (fuel_cost + maintenance_cost + expense_cost) DESC
  `).all();

  const results = rows.map(r => ({
    ...r,
    total_cost: r.fuel_cost + r.maintenance_cost + r.expense_cost,
  }));

  res.json(results);
}));

// GET /api/reports/vehicle-roi — ROI per vehicle
router.get('/vehicle-roi', auth, allowRoles('admin', 'fleet_manager', 'financial_analyst'), catchAsync(async (req, res) => {
  const rows = db.prepare(`
    SELECT v.id, v.name, v.registration_number, v.acquisition_cost,
           COALESCE((
             SELECT SUM(f.total_cost) FROM fuel_logs f WHERE f.vehicle_id = v.id
           ), 0) as fuel_cost,
           COALESCE((
             SELECT SUM(m.cost) FROM maintenance_logs m WHERE m.vehicle_id = v.id
           ), 0) as maintenance_cost,
           COALESCE((
             SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id
           ), 0) as expense_cost,
           COALESCE((
             SELECT COUNT(*) FROM trips t WHERE t.vehicle_id = v.id AND t.status = 'completed'
           ), 0) as completed_trips
    FROM vehicles v
    ORDER BY v.acquisition_cost DESC
  `).all();

  const results = rows.map(r => {
    const totalOperationalCost = r.fuel_cost + r.maintenance_cost + r.expense_cost;
    const roi = r.acquisition_cost > 0
      ? Math.round(((totalOperationalCost) / r.acquisition_cost) * 100)
      : 0;
    return { ...r, totalOperationalCost, roi };
  });

  res.json(results);
}));

// GET /api/reports/fleet-utilization — utilization over time
router.get('/fleet-utilization', auth, allowRoles('admin', 'fleet_manager', 'financial_analyst'), catchAsync(async (req, res) => {
  const rows = db.prepare(`
    SELECT date(completed_at) as date,
           COUNT(*) as completed_trips
    FROM trips
    WHERE status = 'completed' AND completed_at IS NOT NULL
    GROUP BY date(completed_at)
    ORDER BY date DESC
    LIMIT 30
  `).all();

  res.json(rows.reverse());
}));

// GET /api/reports/export/csv?type=fuel-efficiency
router.get('/export/csv', auth, allowRoles('admin', 'fleet_manager', 'financial_analyst'), catchAsync(async (req, res) => {
  const { type } = req.query;

  let rows = [];
  let headers = [];

  if (type === 'fuel-efficiency') {
    headers = ['Vehicle', 'Registration', 'Total Distance (km)', 'Total Fuel (L)', 'KM/L'];
    rows = db.prepare(`
      SELECT v.name, v.registration_number,
             COALESCE(SUM(t.actual_distance), 0),
             COALESCE(SUM(t.fuel_consumed), 0),
             CASE WHEN COALESCE(SUM(t.fuel_consumed), 0) > 0
                  THEN ROUND(SUM(t.actual_distance) / SUM(t.fuel_consumed), 2)
                  ELSE 0 END
      FROM vehicles v
      LEFT JOIN trips t ON v.id = t.vehicle_id AND t.status = 'completed'
      GROUP BY v.id
    `).all();
  } else if (type === 'operational-costs') {
    headers = ['Vehicle', 'Registration', 'Fuel Cost (₹)', 'Maintenance Cost (₹)', 'Expense Cost (₹)', 'Total (₹)'];
    rows = db.prepare(`
      SELECT v.name, v.registration_number,
             COALESCE((SELECT SUM(f.total_cost) FROM fuel_logs f WHERE f.vehicle_id = v.id), 0),
             COALESCE((SELECT SUM(m.cost) FROM maintenance_logs m WHERE m.vehicle_id = v.id), 0),
             COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id), 0),
             COALESCE((SELECT SUM(f.total_cost) FROM fuel_logs f WHERE f.vehicle_id = v.id), 0)
             + COALESCE((SELECT SUM(m.cost) FROM maintenance_logs m WHERE m.vehicle_id = v.id), 0)
             + COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id), 0)
      FROM vehicles v
    `).all();
  } else if (type === 'vehicle-roi') {
    headers = ['Vehicle', 'Registration', 'Acquisition Cost (₹)', 'Operational Cost (₹)', 'Cost Ratio (%)'];
    rows = db.prepare(`
      SELECT v.name, v.registration_number, v.acquisition_cost,
             COALESCE((SELECT SUM(f.total_cost) FROM fuel_logs f WHERE f.vehicle_id = v.id), 0)
             + COALESCE((SELECT SUM(m.cost) FROM maintenance_logs m WHERE m.vehicle_id = v.id), 0)
             + COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id), 0),
             CASE WHEN v.acquisition_cost > 0
                  THEN ROUND(
                    (COALESCE((SELECT SUM(f.total_cost) FROM fuel_logs f WHERE f.vehicle_id = v.id), 0)
                     + COALESCE((SELECT SUM(m.cost) FROM maintenance_logs m WHERE m.vehicle_id = v.id), 0)
                     + COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id), 0))
                    / v.acquisition_cost * 100, 2)
                  ELSE 0 END
      FROM vehicles v
    `).all();
  } else {
    return res.status(400).json({ error: 'Invalid export type' });
  }

  const csv = [headers.join(','), ...rows.map(r => Object.values(r).map(v => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }).join(','))].join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${type}-report.csv"`);
  res.send(csv);
}));

// GET /api/reports/export/pdf?type=vehicle-roi
router.get('/export/pdf', auth, allowRoles('admin', 'fleet_manager', 'financial_analyst'), catchAsync(async (req, res) => {
  const { type } = req.query;
  if (!['vehicle-roi', 'fuel-efficiency', 'operational-costs'].includes(type)) {
    return res.status(400).json({ error: 'Invalid PDF type. Use: vehicle-roi, fuel-efficiency, operational-costs' });
  }
  generatePDF(type, res);
}));

module.exports = router;
