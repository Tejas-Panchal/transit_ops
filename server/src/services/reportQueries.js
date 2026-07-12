const db = require('../config/database');

const reportQueries = {
  fuelEfficiency() {
    return db.prepare(`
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
  },

  fuelEfficiencyCSV() {
    return db.prepare(`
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
  },

  operationalCosts() {
    return db.prepare(`
      SELECT v.id, v.name, v.registration_number,
             COALESCE((SELECT SUM(f.total_cost) FROM fuel_logs f WHERE f.vehicle_id = v.id), 0) as fuel_cost,
             COALESCE((SELECT SUM(m.cost) FROM maintenance_logs m WHERE m.vehicle_id = v.id), 0) as maintenance_cost,
             COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id), 0) as expense_cost
      FROM vehicles v
      ORDER BY (fuel_cost + maintenance_cost + expense_cost) DESC
    `).all();
  },

  operationalCostsCSV() {
    return db.prepare(`
      SELECT v.name, v.registration_number,
             COALESCE((SELECT SUM(f.total_cost) FROM fuel_logs f WHERE f.vehicle_id = v.id), 0),
             COALESCE((SELECT SUM(m.cost) FROM maintenance_logs m WHERE m.vehicle_id = v.id), 0),
             COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id), 0),
             COALESCE((SELECT SUM(f.total_cost) FROM fuel_logs f WHERE f.vehicle_id = v.id), 0)
             + COALESCE((SELECT SUM(m.cost) FROM maintenance_logs m WHERE m.vehicle_id = v.id), 0)
             + COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id), 0)
      FROM vehicles v
    `).all();
  },

  vehicleROI() {
    return db.prepare(`
      SELECT v.id, v.name, v.registration_number, v.acquisition_cost,
             COALESCE((SELECT SUM(f.total_cost) FROM fuel_logs f WHERE f.vehicle_id = v.id), 0) as fuel_cost,
             COALESCE((SELECT SUM(m.cost) FROM maintenance_logs m WHERE m.vehicle_id = v.id), 0) as maintenance_cost,
             COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.vehicle_id = v.id), 0) as expense_cost,
             COALESCE((SELECT COUNT(*) FROM trips t WHERE t.vehicle_id = v.id AND t.status = 'completed'), 0) as completed_trips
      FROM vehicles v
      ORDER BY v.acquisition_cost DESC
    `).all();
  },

  vehicleROICSV() {
    return db.prepare(`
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
  },

  vehicleROIPDF() {
    return db.prepare(`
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
                  ELSE 0 END,
             COALESCE((SELECT COUNT(*) FROM trips t WHERE t.vehicle_id = v.id AND t.status = 'completed'), 0)
      FROM vehicles v
      ORDER BY v.acquisition_cost DESC
    `).all();
  },

  fleetUtilization() {
    return db.prepare(`
      SELECT date(completed_at) as date,
             COUNT(*) as completed_trips
      FROM trips
      WHERE status = 'completed' AND completed_at IS NOT NULL
      GROUP BY date(completed_at)
      ORDER BY date DESC
      LIMIT 30
    `).all();
  },
};

module.exports = reportQueries;
