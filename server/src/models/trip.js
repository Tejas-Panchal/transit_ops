const db = require('../config/database');
const { paginate } = require('../utils/paginate');

const Trip = {
  getAll({ status, search, date_from, date_to, page, limit } = {}) {
    let query = `
      SELECT t.*,
             v.name AS vehicle_name, v.registration_number AS vehicle_registration,
             d.name AS driver_name, d.license_number AS driver_license
      FROM trips t
      LEFT JOIN vehicles v ON t.vehicle_id = v.id
      LEFT JOIN drivers d ON t.driver_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND t.status = ?';
      params.push(status);
    }
    if (search) {
      query += ' AND (t.source LIKE ? OR t.destination LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (date_from) {
      query += ' AND t.created_at >= ?';
      params.push(date_from);
    }
    if (date_to) {
      query += ' AND t.created_at <= ?';
      params.push(date_to + ' 23:59:59');
    }

    query += ' ORDER BY t.created_at DESC';

    if (page || limit) {
      return paginate(query, params, { page, limit });
    }
    return db.prepare(query).all(...params);
  },

  getById(id) {
    return db.prepare(`
      SELECT t.*,
             v.name AS vehicle_name, v.registration_number AS vehicle_registration,
             d.name AS driver_name, d.license_number AS driver_license
      FROM trips t
      LEFT JOIN vehicles v ON t.vehicle_id = v.id
      LEFT JOIN drivers d ON t.driver_id = d.id
      WHERE t.id = ?
    `).get(id);
  },

  create({ source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, created_by }) {
    const stmt = db.prepare(`
      INSERT INTO trips (source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, created_by);
    return this.getById(result.lastInsertRowid);
  },

  update(id, { source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, status }) {
    const stmt = db.prepare(`
      UPDATE trips
      SET source = ?, destination = ?, vehicle_id = ?, driver_id = ?,
          cargo_weight = ?, planned_distance = ?, status = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, status, id);
    return this.getById(id);
  },

  delete(id) {
    return db.prepare('DELETE FROM trips WHERE id = ?').run(id);
  },
};

module.exports = Trip;
