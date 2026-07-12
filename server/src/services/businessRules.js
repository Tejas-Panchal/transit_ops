const db = require('../config/database');

const BusinessRules = {
  checkVehicleAvailable(vehicleId) {
    const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicleId);
    if (!vehicle) {
      return { valid: false, error: 'Vehicle not found' };
    }
    if (vehicle.status === 'retired') {
      return { valid: false, error: 'Vehicle is retired' };
    }
    if (vehicle.status === 'in_shop') {
      return { valid: false, error: 'Vehicle is in shop' };
    }
    if (vehicle.status === 'on_trip') {
      return { valid: false, error: 'Vehicle is already on a trip' };
    }
    return { valid: true, vehicle };
  },

  checkDriverAvailable(driverId) {
    const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(driverId);
    if (!driver) {
      return { valid: false, error: 'Driver not found' };
    }
    if (driver.status === 'suspended') {
      return { valid: false, error: 'Driver is suspended' };
    }
    if (driver.status === 'on_trip') {
      return { valid: false, error: 'Driver is already on a trip' };
    }
    const today = new Date().toISOString().split('T')[0];
    if (driver.license_expiry_date < today) {
      return { valid: false, error: 'Driver license has expired' };
    }
    return { valid: true, driver };
  },

  checkLoadCapacity(vehicle, cargoWeight) {
    if (cargoWeight > vehicle.max_load_capacity) {
      return { valid: false, error: `Cargo weight (${cargoWeight} kg) exceeds vehicle max load capacity (${vehicle.max_load_capacity} kg)` };
    }
    return { valid: true };
  },

  checkDriverLicense(driver) {
    const today = new Date().toISOString().split('T')[0];
    if (driver.license_expiry_date < today) {
      return { valid: false, error: 'Driver license has expired' };
    }
    return { valid: true };
  },

  checkTripStatus(trip, expectedStatus) {
    if (trip.status !== expectedStatus) {
      return { valid: false, error: `Trip must be ${expectedStatus} (current: ${trip.status})` };
    }
    return { valid: true };
  },
};

module.exports = BusinessRules;
