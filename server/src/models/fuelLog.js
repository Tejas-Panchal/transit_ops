const db = require('../config/database');
const { paginate } = require('../utils/paginate');

const FuelLog = {
  getAll({ search, page, limit } = {}) {
    let query = `
      SELECT f.*, v.name AS vehicle_name, v.registration_number AS vehicle_registration,
             t.id AS trip_ref
      FROM fuel_logs f
      LEFT JOIN vehicles v ON f.vehicle_id = v.id
      LEFT JOIN trips t ON f.trip_id = t.id
      WHERE 1=1
    `;
    const params = [];

    if (search) {
      query += ' AND (v.name LIKE ? OR v.registration_number LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY f.created_at DESC';

    if (page || limit) {
      return paginate(query, params, { page, limit });
    }
    return db.prepare(query).all(...params);
  },

  getById(id) {
    return db.prepare(`
      SELECT f.*, v.name AS vehicle_name, v.registration_number AS vehicle_registration,
             t.id AS trip_ref
      FROM fuel_logs f
      LEFT JOIN vehicles v ON f.vehicle_id = v.id
      LEFT JOIN trips t ON f.trip_id = t.id
      WHERE f.id = ?
    `).get(id);
  },

  create({ vehicle_id, trip_id, liters, cost_per_liter, date }) {
    const stmt = db.prepare(`
      INSERT INTO fuel_logs (vehicle_id, trip_id, liters, cost_per_liter, date)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(vehicle_id, trip_id || null, liters, cost_per_liter, date);
    return this.getById(result.lastInsertRowid);
  },

  update(id, { vehicle_id, trip_id, liters, cost_per_liter, date }) {
    const stmt = db.prepare(`
      UPDATE fuel_logs
      SET vehicle_id = ?, trip_id = ?, liters = ?, cost_per_liter = ?, date = ?
      WHERE id = ?
    `);
    stmt.run(vehicle_id, trip_id || null, liters, cost_per_liter, date, id);
    return this.getById(id);
  },

  delete(id) {
    return db.prepare('DELETE FROM fuel_logs WHERE id = ?').run(id);
  },
};

module.exports = FuelLog;
