const db = require('../config/database');
const BusinessRules = require('./businessRules');

const StatusEngine = {
  dispatchTrip(tripId) {
    const trip = db.prepare('SELECT * FROM trips WHERE id = ?').get(tripId);
    if (!trip) throw new Error('Trip not found');

    const statusCheck = BusinessRules.checkTripStatus(trip, 'draft');
    if (!statusCheck.valid) throw new Error(statusCheck.error);

    const vehicleCheck = BusinessRules.checkVehicleAvailable(trip.vehicle_id);
    if (!vehicleCheck.valid) throw new Error(vehicleCheck.error);

    const driverCheck = BusinessRules.checkDriverAvailable(trip.driver_id);
    if (!driverCheck.valid) throw new Error(driverCheck.error);

    const capacityCheck = BusinessRules.checkLoadCapacity(vehicleCheck.vehicle, trip.cargo_weight);
    if (!capacityCheck.valid) throw new Error(capacityCheck.error);

    const updateTrip = db.prepare(`
      UPDATE trips SET status = 'dispatched', updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);
    const updateVehicle = db.prepare(`
      UPDATE vehicles SET status = 'on_trip', updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);
    const updateDriver = db.prepare(`
      UPDATE drivers SET status = 'on_trip', updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);

    const transaction = db.transaction(() => {
      updateTrip.run(tripId);
      updateVehicle.run(trip.vehicle_id);
      updateDriver.run(trip.driver_id);
    });

    transaction();

    return db.prepare('SELECT * FROM trips WHERE id = ?').get(tripId);
  },

  completeTrip(tripId, actualDistance, fuelConsumed) {
    const trip = db.prepare('SELECT * FROM trips WHERE id = ?').get(tripId);
    if (!trip) throw new Error('Trip not found');

    const statusCheck = BusinessRules.checkTripStatus(trip, 'dispatched');
    if (!statusCheck.valid) throw new Error(statusCheck.error);

    const updateTrip = db.prepare(`
      UPDATE trips
      SET status = 'completed', actual_distance = ?, fuel_consumed = ?,
          completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    const updateVehicle = db.prepare(`
      UPDATE vehicles SET status = 'available', updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);
    const updateDriver = db.prepare(`
      UPDATE drivers SET status = 'available', updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);

    const transaction = db.transaction(() => {
      updateTrip.run(actualDistance, fuelConsumed, tripId);
      updateVehicle.run(trip.vehicle_id);
      updateDriver.run(trip.driver_id);
    });

    transaction();

    return db.prepare('SELECT * FROM trips WHERE id = ?').get(tripId);
  },

  cancelTrip(tripId) {
    const trip = db.prepare('SELECT * FROM trips WHERE id = ?').get(tripId);
    if (!trip) throw new Error('Trip not found');

    const statusCheck = BusinessRules.checkTripStatus(trip, 'dispatched');
    if (!statusCheck.valid) throw new Error(statusCheck.error);

    const updateTrip = db.prepare(`
      UPDATE trips SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);
    const updateVehicle = db.prepare(`
      UPDATE vehicles SET status = 'available', updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);
    const updateDriver = db.prepare(`
      UPDATE drivers SET status = 'available', updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);

    const transaction = db.transaction(() => {
      updateTrip.run(tripId);
      updateVehicle.run(trip.vehicle_id);
      updateDriver.run(trip.driver_id);
    });

    transaction();

    return db.prepare('SELECT * FROM trips WHERE id = ?').get(tripId);
  },

  createMaintenance(vehicleId, data) {
    const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicleId);
    if (!vehicle) throw new Error('Vehicle not found');

    if (vehicle.status === 'retired') throw new Error('Cannot create maintenance for retired vehicle');

    const insert = db.prepare(`
      INSERT INTO maintenance_logs (vehicle_id, description, cost, date)
      VALUES (?, ?, ?, ?)
    `);
    const updateVehicle = db.prepare(`
      UPDATE vehicles SET status = 'in_shop', updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);

    const result = insert.run(vehicleId, data.description, data.cost, data.date);

    updateVehicle.run(vehicleId);

    return db.prepare('SELECT * FROM maintenance_logs WHERE id = ?').get(result.lastInsertRowid);
  },

  closeMaintenance(maintenanceId) {
    const maintenance = db.prepare('SELECT * FROM maintenance_logs WHERE id = ?').get(maintenanceId);
    if (!maintenance) throw new Error('Maintenance record not found');

    const update = db.prepare(`
      UPDATE maintenance_logs SET status = 'closed', closed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);
    const updateVehicle = db.prepare(`
      UPDATE vehicles SET status = 'available', updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `);

    const transaction = db.transaction(() => {
      update.run(maintenanceId);
      updateVehicle.run(maintenance.vehicle_id);
    });

    transaction();

    return db.prepare('SELECT * FROM maintenance_logs WHERE id = ?').get(maintenanceId);
  },
};

module.exports = StatusEngine;
