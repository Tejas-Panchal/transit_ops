const { z } = require('zod');

const createVehicleSchema = z.object({
  registration_number: z.string().min(3, 'Registration number must be at least 3 characters'),
  name: z.string().min(2, 'Vehicle name must be at least 2 characters'),
  type: z.enum(['truck', 'van', 'car', 'bus'], { errorMap: () => ({ message: 'Invalid vehicle type. Must be: truck, van, car, bus' }) }),
  max_load_capacity: z.coerce.number().positive('Max load capacity must be greater than 0'),
  odometer: z.coerce.number().nonnegative().optional().default(0),
  acquisition_cost: z.coerce.number().positive('Acquisition cost must be greater than 0'),
  region: z.string().optional(),
});

const updateVehicleSchema = createVehicleSchema.partial();

const createDriverSchema = z.object({
  name: z.string().min(2, 'Driver name must be at least 2 characters'),
  license_number: z.string().min(3, 'License number must be at least 3 characters'),
  license_category: z.enum(['A', 'B', 'C'], { errorMap: () => ({ message: 'Invalid license category. Must be: A, B, C' }) }),
  license_expiry_date: z.string().min(1, 'License expiry date is required'),
  contact_number: z.string().optional(),
  safety_score: z.coerce.number().min(0).max(100).optional(),
});

const updateDriverSchema = createDriverSchema.partial().extend({
  status: z.enum(['available', 'on_trip', 'off_duty', 'suspended']).optional(),
});

const createTripSchema = z.object({
  source: z.string().min(1, 'Source is required'),
  destination: z.string().min(1, 'Destination is required'),
  vehicle_id: z.coerce.number().positive('Vehicle is required'),
  driver_id: z.coerce.number().positive('Driver is required'),
  cargo_weight: z.coerce.number().positive('Cargo weight must be greater than 0'),
  planned_distance: z.coerce.number().positive('Planned distance must be greater than 0'),
});

const updateTripSchema = createTripSchema.partial();

const createMaintenanceSchema = z.object({
  vehicle_id: z.coerce.number().positive('Vehicle is required'),
  description: z.string().min(1, 'Description is required'),
  cost: z.coerce.number().nonnegative('Cost must be 0 or greater'),
  date: z.string().min(1, 'Date is required'),
});

const updateMaintenanceSchema = createMaintenanceSchema.partial();

const createFuelLogSchema = z.object({
  vehicle_id: z.coerce.number().positive('Vehicle is required'),
  trip_id: z.coerce.number().positive().nullable().optional(),
  liters: z.coerce.number().positive('Liters must be greater than 0'),
  cost_per_liter: z.coerce.number().positive('Cost per liter must be greater than 0'),
  date: z.string().min(1, 'Date is required'),
});

const updateFuelLogSchema = createFuelLogSchema.partial();

const createExpenseSchema = z.object({
  vehicle_id: z.coerce.number().positive('Vehicle is required'),
  trip_id: z.coerce.number().positive().nullable().optional(),
  type: z.enum(['toll', 'parking', 'fine', 'maintenance', 'other'], { errorMap: () => ({ message: 'Invalid expense type. Must be: toll, parking, fine, maintenance, other' }) }),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  date: z.string().min(1, 'Date is required'),
  description: z.string().nullable().optional(),
});

const updateExpenseSchema = createExpenseSchema.partial();

const completeTripSchema = z.object({
  actual_distance: z.coerce.number().positive('Actual distance must be greater than 0'),
  fuel_consumed: z.coerce.number().positive('Fuel consumed must be greater than 0'),
});

module.exports = {
  createVehicleSchema,
  updateVehicleSchema,
  createDriverSchema,
  updateDriverSchema,
  createTripSchema,
  updateTripSchema,
  createMaintenanceSchema,
  updateMaintenanceSchema,
  createFuelLogSchema,
  updateFuelLogSchema,
  createExpenseSchema,
  updateExpenseSchema,
  completeTripSchema,
};
