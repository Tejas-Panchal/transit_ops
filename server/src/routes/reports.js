const express = require('express');
const db = require('../config/database');
const auth = require('../middleware/auth');
const allowRoles = require('../middleware/rbac');
const catchAsync = require('../utils/catchAsync');
const { generatePDF } = require('../utils/pdfExport');
const reportQueries = require('../services/reportQueries');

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
  res.json(reportQueries.fuelEfficiency());
}));

// GET /api/reports/operational-costs — cost breakdown per vehicle
router.get('/operational-costs', auth, allowRoles('admin', 'fleet_manager', 'financial_analyst'), catchAsync(async (req, res) => {
  const rows = reportQueries.operationalCosts();
  const results = rows.map(r => ({
    ...r,
    total_cost: r.fuel_cost + r.maintenance_cost + r.expense_cost,
  }));
  res.json(results);
}));

// GET /api/reports/vehicle-roi — ROI per vehicle
router.get('/vehicle-roi', auth, allowRoles('admin', 'fleet_manager', 'financial_analyst'), catchAsync(async (req, res) => {
  const rows = reportQueries.vehicleROI();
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
  res.json(reportQueries.fleetUtilization().reverse());
}));

// GET /api/reports/export/csv?type=fuel-efficiency
router.get('/export/csv', auth, allowRoles('admin', 'fleet_manager', 'financial_analyst'), catchAsync(async (req, res) => {
  const { type } = req.query;

  let rows = [];
  let headers = [];

  if (type === 'fuel-efficiency') {
    headers = ['Vehicle', 'Registration', 'Total Distance (km)', 'Total Fuel (L)', 'KM/L'];
    rows = reportQueries.fuelEfficiencyCSV();
  } else if (type === 'operational-costs') {
    headers = ['Vehicle', 'Registration', 'Fuel Cost (₹)', 'Maintenance Cost (₹)', 'Expense Cost (₹)', 'Total (₹)'];
    rows = reportQueries.operationalCostsCSV();
  } else if (type === 'vehicle-roi') {
    headers = ['Vehicle', 'Registration', 'Acquisition Cost (₹)', 'Operational Cost (₹)', 'Cost Ratio (%)'];
    rows = reportQueries.vehicleROICSV();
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
