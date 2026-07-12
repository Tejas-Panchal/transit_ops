const db = require('../config/database');
const { paginate } = require('../utils/paginate');

const Driver = {
  getAll({ status, search, page, limit } = {}) {
    let query = 'SELECT * FROM drivers WHERE 1=1';
    const params = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    if (search) {
      query += ' AND (name LIKE ? OR license_number LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY created_at DESC';

    if (page || limit) {
      return paginate(query, params, { page, limit });
    }
    return db.prepare(query).all(...params);
  },

  getById(id) {
    return db.prepare('SELECT * FROM drivers WHERE id = ?').get(id);
  },

  create({ name, license_number, license_category, license_expiry_date, contact_number, safety_score }) {
    const stmt = db.prepare(`
      INSERT INTO drivers (name, license_number, license_category, license_expiry_date, contact_number, safety_score)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(name, license_number, license_category, license_expiry_date, contact_number || null, safety_score || 0);
    return this.getById(result.lastInsertRowid);
  },

  update(id, { name, license_number, license_category, license_expiry_date, contact_number, safety_score, status }) {
    const stmt = db.prepare(`
      UPDATE drivers
      SET name = ?, license_number = ?, license_category = ?, license_expiry_date = ?,
          contact_number = ?, safety_score = ?, status = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(name, license_number, license_category, license_expiry_date, contact_number, safety_score, status, id);
    return this.getById(id);
  },

  delete(id) {
    return db.prepare('DELETE FROM drivers WHERE id = ?').run(id);
  },

  getAvailable() {
    return db.prepare(
      "SELECT * FROM drivers WHERE status NOT IN ('suspended', 'on_trip') AND license_expiry_date >= date('now') ORDER BY name"
    ).all();
  },

  checkLicenseExists(licenseNumber, excludeId) {
    if (excludeId) {
      return db.prepare('SELECT id FROM drivers WHERE license_number = ? AND id != ?').get(licenseNumber, excludeId);
    }
    return db.prepare('SELECT id FROM drivers WHERE license_number = ?').get(licenseNumber);
  },
};

module.exports = Driver;
