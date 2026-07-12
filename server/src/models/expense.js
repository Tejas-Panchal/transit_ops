const db = require('../config/database');
const { paginate } = require('../utils/paginate');

const Expense = {
  getAll({ type, search, page, limit } = {}) {
    let query = `
      SELECT e.*, v.name AS vehicle_name, v.registration_number AS vehicle_registration,
             t.id AS trip_ref
      FROM expenses e
      LEFT JOIN vehicles v ON e.vehicle_id = v.id
      LEFT JOIN trips t ON e.trip_id = t.id
      WHERE 1=1
    `;
    const params = [];

    if (type) {
      query += ' AND e.type = ?';
      params.push(type);
    }
    if (search) {
      query += ' AND (v.name LIKE ? OR v.registration_number LIKE ? OR e.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY e.created_at DESC';

    if (page || limit) {
      return paginate(query, params, { page, limit });
    }
    return db.prepare(query).all(...params);
  },

  getById(id) {
    return db.prepare(`
      SELECT e.*, v.name AS vehicle_name, v.registration_number AS vehicle_registration,
             t.id AS trip_ref
      FROM expenses e
      LEFT JOIN vehicles v ON e.vehicle_id = v.id
      LEFT JOIN trips t ON e.trip_id = t.id
      WHERE e.id = ?
    `).get(id);
  },

  create({ vehicle_id, trip_id, type, amount, date, description }) {
    const stmt = db.prepare(`
      INSERT INTO expenses (vehicle_id, trip_id, type, amount, date, description)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(vehicle_id, trip_id || null, type, amount, date, description || null);
    return this.getById(result.lastInsertRowid);
  },

  update(id, { vehicle_id, trip_id, type, amount, date, description }) {
    const stmt = db.prepare(`
      UPDATE expenses
      SET vehicle_id = ?, trip_id = ?, type = ?, amount = ?, date = ?, description = ?
      WHERE id = ?
    `);
    stmt.run(vehicle_id, trip_id || null, type, amount, date, description || null, id);
    return this.getById(id);
  },

  delete(id) {
    return db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
  },
};

module.exports = Expense;
