const bcrypt = require('bcryptjs');
const db = require('./src/config/database');

async function seed() {
  console.log('Seeding database...');

  // Delete in order of FK dependencies, then WAL files
  db.pragma('foreign_keys = OFF');
  db.exec(`
    DELETE FROM vehicle_documents;
    DELETE FROM expenses;
    DELETE FROM fuel_logs;
    DELETE FROM maintenance_logs;
    DELETE FROM trips;
    DELETE FROM drivers;
    DELETE FROM vehicles;
    DELETE FROM users;
  `);
  db.pragma('foreign_keys = ON');

  const hashPassword = (password) => bcrypt.hashSync(password, 10);

  // ========== USERS ==========
  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)
  `);

  const users = [
    { name: 'Admin User', email: 'admin@transitops.com', password: 'admin123', role: 'admin' },
    { name: 'Fleet Manager', email: 'fleet@transitops.com', password: 'fleet123', role: 'fleet_manager' },
    { name: 'John Driver', email: 'driver@transitops.com', password: 'driver123', role: 'driver' },
    { name: 'Sarah Safety', email: 'safety@transitops.com', password: 'safety123', role: 'safety_officer' },
    { name: 'Mike Finance', email: 'finance@transitops.com', password: 'finance123', role: 'financial_analyst' },
  ];

  for (const user of users) {
    insertUser.run(user.name, user.email, hashPassword(user.password), user.role);
  }
  console.log(`✓ Inserted ${users.length} users`);

  // ========== VEHICLES ==========
  const insertVehicle = db.prepare(`
    INSERT INTO vehicles (registration_number, name, type, max_load_capacity, odometer, acquisition_cost, status, region)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const vehicles = [
    { reg: 'GJ-01-AA-1234', name: 'Tata Ace', type: 'truck', maxLoad: 1500, odometer: 45000, cost: 800000, status: 'available', region: 'Ahmedabad' },
    { reg: 'GJ-02-BB-5678', name: 'Mahindra Bolero', type: 'van', maxLoad: 800, odometer: 32000, cost: 1200000, status: 'in_shop', region: 'Gandhinagar' },
    { reg: 'GJ-03-CC-9012', name: 'Ashok Leyland Dost', type: 'truck', maxLoad: 2000, odometer: 67000, cost: 1500000, status: 'available', region: 'Surat' },
    { reg: 'GJ-04-DD-3456', name: 'Toyota Hilux', type: 'van', maxLoad: 1000, odometer: 12000, cost: 1800000, status: 'available', region: 'Vadodara' },
    { reg: 'GJ-05-EE-7890', name: 'Eicher Pro 3015', type: 'truck', maxLoad: 3000, odometer: 85000, cost: 2200000, status: 'retired', region: 'Rajkot' },
    { reg: 'GJ-06-FF-2345', name: 'Maruti Suzuki Eeco', type: 'car', maxLoad: 500, odometer: 8000, cost: 500000, status: 'in_shop', region: 'Ahmedabad' },
    { reg: 'GJ-07-GG-6789', name: 'TATA LPT 2518', type: 'truck', maxLoad: 5000, odometer: 120000, cost: 3500000, status: 'available', region: 'Surat' },
    { reg: 'GJ-08-HH-0123', name: 'Force Traveller', type: 'van', maxLoad: 1200, odometer: 55000, cost: 1600000, status: 'available', region: 'Baroda' },
    { reg: 'GJ-09-II-4567', name: 'Mahindra Jeeto', type: 'truck', maxLoad: 800, odometer: 28000, cost: 600000, status: 'available', region: 'Ahmedabad' },
    { reg: 'GJ-10-JJ-8901', name: 'Ashok Leyland Partner', type: 'truck', maxLoad: 2500, odometer: 72000, cost: 1900000, status: 'available', region: 'Rajkot' },
  ];

  for (const v of vehicles) {
    insertVehicle.run(v.reg, v.name, v.type, v.maxLoad, v.odometer, v.cost, v.status, v.region);
  }
  console.log(`✓ Inserted ${vehicles.length} vehicles`);

  // ========== DRIVERS ==========
  const insertDriver = db.prepare(`
    INSERT INTO drivers (user_id, name, license_number, license_category, license_expiry_date, contact_number, safety_score, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const drivers = [
    { userId: 3, name: 'John Driver', license: 'GJ-2023-001', category: 'B', expiry: '2027-12-31', contact: '9876543210', score: 85, status: 'available' },
    { userId: null, name: 'Rajesh Kumar', license: 'GJ-2023-002', category: 'B', expiry: '2026-06-30', contact: '9876543211', score: 92, status: 'available' },
    { userId: null, name: 'Amit Singh', license: 'GJ-2023-003', category: 'A', expiry: '2025-12-31', contact: '9876543212', score: 78, status: 'off_duty' },
    { userId: null, name: 'Priya Patel', license: 'GJ-2024-004', category: 'C', expiry: '2027-06-15', contact: '9876543213', score: 95, status: 'available' },
    { userId: null, name: 'Vikram Joshi', license: 'GJ-2024-005', category: 'A', expiry: '2026-07-20', contact: '9876543214', score: 70, status: 'available' },
    { userId: null, name: 'Deepak Sharma', license: 'GJ-2024-006', category: 'B', expiry: '2027-11-30', contact: '9876543215', score: 88, status: 'available' },
    { userId: null, name: 'Sunil Verma', license: 'GJ-2024-007', category: 'A', expiry: '2028-03-15', contact: '9876543216', score: 91, status: 'available' },
    { userId: null, name: 'Ravi Desai', license: 'GJ-2024-008', category: 'B', expiry: '2026-08-10', contact: '9876543217', score: 65, status: 'suspended' },
    { userId: null, name: 'Anjali Mehta', license: 'GJ-2024-009', category: 'C', expiry: '2028-01-20', contact: '9876543218', score: 97, status: 'available' },
    { userId: null, name: 'Manoj Tiwari', license: 'GJ-2024-010', category: 'A', expiry: '2026-05-15', contact: '9876543219', score: 82, status: 'available' },
  ];

  for (const d of drivers) {
    insertDriver.run(d.userId, d.name, d.license, d.category, d.expiry, d.contact, d.score, d.status);
  }
  console.log(`✓ Inserted ${drivers.length} drivers`);

  // ========== TRIPS ==========
  const insertTrip = db.prepare(`
    INSERT INTO trips (source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, actual_distance, fuel_consumed, status, created_by, completed_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const trips = [
    // Draft
    { source: 'Ahmedabad', dest: 'Gandhinagar', vid: 1, did: 1, cargo: 1000, planned: 25, actual: null, fuel: null, status: 'draft', by: 1, completed: null },
    { source: 'Surat', dest: 'Rajkot', vid: 10, did: 10, cargo: 2000, planned: 160, actual: null, fuel: null, status: 'draft', by: 1, completed: null },
    // Dispatched
    { source: 'Gandhinagar', dest: 'Surat', vid: 1, did: 2, cargo: 1200, planned: 200, actual: null, fuel: null, status: 'dispatched', by: 1, completed: null },
    { source: 'Vadodara', dest: 'Ahmedabad', vid: 7, did: 10, cargo: 4000, planned: 120, actual: null, fuel: null, status: 'dispatched', by: 1, completed: null },
    // Completed
    { source: 'Ahmedabad', dest: 'Vadodara', vid: 3, did: 4, cargo: 1800, planned: 100, actual: 98, fuel: 12, status: 'completed', by: 1, completed: '2026-07-10' },
    { source: 'Vadodara', dest: 'Surat', vid: 4, did: 5, cargo: 800, planned: 150, actual: 145, fuel: 18, status: 'completed', by: 1, completed: '2026-07-08' },
    { source: 'Surat', dest: 'Ahmedabad', vid: 6, did: 6, cargo: 400, planned: 280, actual: 275, fuel: 30, status: 'completed', by: 1, completed: '2026-07-05' },
    { source: 'Ahmedabad', dest: 'Rajkot', vid: 7, did: 7, cargo: 4500, planned: 220, actual: 210, fuel: 42, status: 'completed', by: 1, completed: '2026-07-02' },
    { source: 'Ahmedabad', dest: 'Baroda', vid: 9, did: 9, cargo: 600, planned: 110, actual: 108, fuel: 14, status: 'completed', by: 1, completed: '2026-06-28' },
    { source: 'Baroda', dest: 'Gandhinagar', vid: 10, did: 10, cargo: 2000, planned: 150, actual: 148, fuel: 28, status: 'completed', by: 1, completed: '2026-06-25' },
    { source: 'Gandhinagar', dest: 'Surat', vid: 3, did: 4, cargo: 1500, planned: 210, actual: 205, fuel: 26, status: 'completed', by: 1, completed: '2026-06-22' },
    { source: 'Ahmedabad', dest: 'Rajkot', vid: 1, did: 2, cargo: 1000, planned: 200, actual: 195, fuel: 25, status: 'completed', by: 1, completed: '2026-06-18' },
    { source: 'Rajkot', dest: 'Baroda', vid: 6, did: 7, cargo: 300, planned: 140, actual: 138, fuel: 16, status: 'completed', by: 1, completed: '2026-06-15' },
    // Cancelled
    { source: 'Rajkot', dest: 'Surat', vid: 8, did: 8, cargo: 1000, planned: 180, actual: null, fuel: null, status: 'cancelled', by: 1, completed: null },
    { source: 'Surat', dest: 'Gandhinagar', vid: 9, did: 1, cargo: 600, planned: 240, actual: null, fuel: null, status: 'cancelled', by: 1, completed: null },
  ];

  for (const t of trips) {
    insertTrip.run(t.source, t.dest, t.vid, t.did, t.cargo, t.planned, t.actual, t.fuel, t.status, t.by, t.completed);
  }
  console.log(`✓ Inserted ${trips.length} trips`);

  // ========== MAINTENANCE ==========
  const insertMaintenance = db.prepare(`
    INSERT INTO maintenance_logs (vehicle_id, description, cost, date, status, closed_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const maintenances = [
    { vid: 2, desc: 'Regular oil change and filter replacement', cost: 2500, date: '2026-01-15', status: 'open', closed: null },
    { vid: 1, desc: 'Brake pad replacement and wheel alignment', cost: 4500, date: '2026-02-10', status: 'closed', closed: '2026-02-11' },
    { vid: 3, desc: 'Engine tuning and belt replacement', cost: 6000, date: '2026-01-20', status: 'closed', closed: '2026-01-22' },
    { vid: 4, desc: 'AC repair and refrigerant refill', cost: 3500, date: '2026-05-10', status: 'closed', closed: '2026-05-12' },
    { vid: 6, desc: 'Clutch plate replacement and gearbox service', cost: 5500, date: '2026-06-15', status: 'open', closed: null },
    { vid: 7, desc: 'Annual servicing and emission test', cost: 8000, date: '2026-04-20', status: 'closed', closed: '2026-04-22' },
    { vid: 5, desc: 'Major engine overhaul before retirement', cost: 25000, date: '2026-01-05', status: 'closed', closed: '2026-01-15' },
    { vid: 8, desc: 'Suspension repair and tyre rotation', cost: 4200, date: '2026-06-28', status: 'open', closed: null },
  ];

  for (const m of maintenances) {
    insertMaintenance.run(m.vid, m.desc, m.cost, m.date, m.status, m.closed);
  }
  console.log(`✓ Inserted ${maintenances.length} maintenance records`);

  // ========== FUEL LOGS ==========
  const insertFuel = db.prepare(`
    INSERT INTO fuel_logs (vehicle_id, trip_id, liters, cost_per_liter, date)
    VALUES (?, ?, ?, ?, ?)
  `);

  const fuelLogs = [
    // Trip-linked
    { vid: 3, tid: 5, liters: 12, cpl: 95, date: '2026-07-10' },
    { vid: 4, tid: 6, liters: 18, cpl: 96, date: '2026-07-08' },
    { vid: 6, tid: 7, liters: 30, cpl: 94, date: '2026-07-05' },
    { vid: 7, tid: 8, liters: 42, cpl: 93, date: '2026-07-02' },
    { vid: 9, tid: 9, liters: 14, cpl: 95, date: '2026-06-28' },
    { vid: 10, tid: 10, liters: 28, cpl: 94, date: '2026-06-25' },
    { vid: 3, tid: 11, liters: 26, cpl: 95, date: '2026-06-22' },
    { vid: 1, tid: 12, liters: 25, cpl: 94, date: '2026-06-18' },
    { vid: 6, tid: 13, liters: 16, cpl: 95, date: '2026-06-15' },
    // Standalone (no trip)
    { vid: 1, tid: null, liters: 45, cpl: 93, date: '2026-07-01' },
    { vid: 3, tid: null, liters: 20, cpl: 94, date: '2026-06-20' },
    { vid: 4, tid: null, liters: 35, cpl: 95, date: '2026-06-30' },
    { vid: 8, tid: null, liters: 25, cpl: 93, date: '2026-07-05' },
    { vid: 9, tid: null, liters: 18, cpl: 94, date: '2026-06-25' },
    { vid: 10, tid: null, liters: 40, cpl: 93, date: '2026-07-06' },
  ];

  for (const f of fuelLogs) {
    insertFuel.run(f.vid, f.tid, f.liters, f.cpl, f.date);
  }
  console.log(`✓ Inserted ${fuelLogs.length} fuel logs`);

  // ========== EXPENSES ==========
  const insertExpense = db.prepare(`
    INSERT INTO expenses (vehicle_id, trip_id, type, amount, date, description)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const expenses = [
    { vid: 3, tid: 5, type: 'toll', amount: 350, date: '2026-07-10', desc: 'Highway toll charges - Ahmedabad to Vadodara' },
    { vid: 4, tid: 6, type: 'toll', amount: 450, date: '2026-07-08', desc: 'Expressway toll - Vadodara to Surat' },
    { vid: 6, tid: 7, type: 'toll', amount: 280, date: '2026-07-05', desc: 'NH toll charges - Surat to Ahmedabad' },
    { vid: 7, tid: 8, type: 'parking', amount: 150, date: '2026-07-02', desc: 'Parking charges - Rajkot depot' },
    { vid: 1, tid: null, type: 'parking', amount: 200, date: '2026-07-01', desc: 'Parking charges - Ahmedabad city' },
    { vid: 3, tid: null, type: 'fine', amount: 1500, date: '2026-06-20', desc: 'Overweight penalty - NH48 checkpoint' },
    { vid: 7, tid: null, type: 'fine', amount: 2000, date: '2026-06-15', desc: 'Speed violation fine' },
    { vid: 4, tid: null, type: 'other', amount: 500, date: '2026-06-30', desc: 'Full vehicle cleaning and detailing' },
    { vid: 8, tid: null, type: 'other', amount: 350, date: '2026-07-05', desc: 'GPS tracker installation' },
    { vid: 9, tid: 9, type: 'toll', amount: 220, date: '2026-06-28', desc: 'Bridge toll - Ahmedabad to Baroda' },
    { vid: 10, tid: 10, type: 'toll', amount: 380, date: '2026-06-25', desc: 'Multi-axle toll - Baroda to Gandhinagar' },
    { vid: 3, tid: 11, type: 'parking', amount: 180, date: '2026-06-22', desc: 'Overnight parking at Surat' },
    { vid: 4, tid: null, type: 'maintenance', amount: 1200, date: '2026-07-12', desc: 'Windshield replacement' },
    { vid: 9, tid: null, type: 'other', amount: 600, date: '2026-06-25', desc: 'First aid kit and fire extinguisher refill' },
    { vid: 1, tid: null, type: 'maintenance', amount: 2500, date: '2026-07-01', desc: 'Tyre replacement - front axle' },
  ];

  for (const e of expenses) {
    insertExpense.run(e.vid, e.tid, e.type, e.amount, e.date, e.desc);
  }
  console.log(`✓ Inserted ${expenses.length} expenses`);

  console.log('\n✓ Database seeded successfully!');
  console.log(`  ${users.length} users | ${vehicles.length} vehicles | ${drivers.length} drivers`);
  console.log(`  ${trips.length} trips | ${maintenances.length} maintenance | ${fuelLogs.length} fuel logs | ${expenses.length} expenses`);
  console.log('\nTest accounts:');
  console.log('  admin@transitops.com / admin123 (admin)');
  console.log('  fleet@transitops.com / fleet123 (fleet_manager)');
  console.log('  driver@transitops.com / driver123 (driver)');
  console.log('  safety@transitops.com / safety123 (safety_officer)');
  console.log('  finance@transitops.com / finance123 (financial_analyst)');

  // Force WAL checkpoint so server reads fresh data
  db.pragma('wal_checkpoint(TRUNCATE)');
}

seed().catch(console.error);
