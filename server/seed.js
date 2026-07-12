const bcrypt = require('bcryptjs');
const db = require('./src/config/database');

async function seed() {
  console.log('Seeding database...');

  // Clear existing data
  db.exec(`
    DELETE FROM expenses;
    DELETE FROM fuel_logs;
    DELETE FROM maintenance_logs;
    DELETE FROM trips;
    DELETE FROM drivers;
    DELETE FROM vehicles;
    DELETE FROM users;
  `);

  const hashPassword = (password) => bcrypt.hashSync(password, 10);

  // Insert users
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

  // Insert vehicles
  const insertVehicle = db.prepare(`
    INSERT INTO vehicles (registration_number, name, type, max_load_capacity, odometer, acquisition_cost, status, region)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const vehicles = [
    { reg: 'GJ-01-AA-1234', name: 'Tata Ace', type: 'truck', maxLoad: 1500, odometer: 45000, cost: 800000, status: 'available', region: 'Ahmedabad' },
    { reg: 'GJ-02-BB-5678', name: 'Mahindra Bolero', type: 'van', maxLoad: 800, odometer: 32000, cost: 1200000, status: 'available', region: 'Gandhinagar' },
    { reg: 'GJ-03-CC-9012', name: 'Ashok Leyland Dost', type: 'truck', maxLoad: 2000, odometer: 67000, cost: 1500000, status: 'available', region: 'Surat' },
  ];

  for (const v of vehicles) {
    insertVehicle.run(v.reg, v.name, v.type, v.maxLoad, v.odometer, v.cost, v.status, v.region);
  }
  console.log(`✓ Inserted ${vehicles.length} vehicles`);

  // Insert drivers
  const insertDriver = db.prepare(`
    INSERT INTO drivers (user_id, name, license_number, license_category, license_expiry_date, contact_number, safety_score, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const drivers = [
    { userId: 3, name: 'John Driver', license: 'GJ-2023-001', category: 'B', expiry: '2027-12-31', contact: '9876543210', score: 85, status: 'available' },
    { userId: null, name: 'Rajesh Kumar', license: 'GJ-2023-002', category: 'B', expiry: '2026-06-30', contact: '9876543211', score: 92, status: 'available' },
    { userId: null, name: 'Amit Singh', license: 'GJ-2023-003', category: 'A', expiry: '2025-12-31', contact: '9876543212', score: 78, status: 'off_duty' },
  ];

  for (const d of drivers) {
    insertDriver.run(d.userId, d.name, d.license, d.category, d.expiry, d.contact, d.score, d.status);
  }
  console.log(`✓ Inserted ${drivers.length} drivers`);

  // Insert a draft trip
  const insertTrip = db.prepare(`
    INSERT INTO trips (source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, status, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertTrip.run('Ahmedabad', 'Gandhinagar', 1, 1, 1000, 25, 'draft', 1);
  console.log('✓ Inserted 1 draft trip');

  // Insert an open maintenance record
  const insertMaintenance = db.prepare(`
    INSERT INTO maintenance_logs (vehicle_id, description, cost, date, status)
    VALUES (?, ?, ?, ?, ?)
  `);

  insertMaintenance.run(2, 'Regular oil change and filter replacement', 2500, '2025-01-15', 'open');
  console.log('✓ Inserted 1 open maintenance record');

  // Update vehicle 2 to in_shop since it has open maintenance
  db.prepare('UPDATE vehicles SET status = ? WHERE id = ?').run('in_shop', 2);
  console.log('✓ Updated vehicle 2 to in_shop status');

  console.log('\nDatabase seeded successfully!');
  console.log('\nTest accounts:');
  console.log('  admin@transitops.com / admin123 (admin)');
  console.log('  fleet@transitops.com / fleet123 (fleet_manager)');
  console.log('  driver@transitops.com / driver123 (driver)');
  console.log('  safety@transitops.com / safety123 (safety_officer)');
  console.log('  finance@transitops.com / finance123 (financial_analyst)');
}

seed().catch(console.error);
