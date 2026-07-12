const db = require('../config/database');
const { paginate } = require('../utils/paginate');

const Maintenance = {
  getAll({ status, search, page, limit } = {}) {
    let query = `
      SELECT m.*, v.name AS vehicle_name, v.registration_number AS vehicle_registration
      FROM maintenance_logs m
      LEFT JOIN vehicles v ON m.vehicle_id = v.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND m.status = ?';
      params.push(status);
    }
    if (search) {
      query += ' AND (m.description LIKE ? OR v.name LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY m.created_at DESC';

    if (page || limit) {
      return paginate(query, params, { page, limit });
    }
    return db.prepare(query).all(...params);
  },

  getById(id) {
    return db.prepare(`
      SELECT m.*, v.name AS vehicle_name, v.registration_number AS vehicle_registration
      FROM maintenance_logs m
      LEFT JOIN vehicles v ON m.vehicle_id = v.id
      WHERE m.id = ?
    `).get(id);
  },

  create({ vehicle_id, description, cost, date }) {
    const stmt = db.prepare(`
      INSERT INTO maintenance_logs (vehicle_id, description, cost, date)
      VALUES (?, ?, ?, ?)
    `);
    const result = stmt.run(vehicle_id, description, cost, date);
    return this.getById(result.lastInsertRowid);
  },

  update(id, { vehicle_id, description, cost, date }) {
    const stmt = db.prepare(`
      UPDATE maintenance_logs
      SET vehicle_id = ?, description = ?, cost = ?, date = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(vehicle_id, description, cost, date, id);
    return this.getById(id);
  },

  delete(id) {
    return db.prepare('DELETE FROM maintenance_logs WHERE id = ?').run(id);
  },
};

module.exports = Maintenance;
