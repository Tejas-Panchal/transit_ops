const db = require('../config/database');
const path = require('path');
const fs = require('fs');
const { paginate } = require('../utils/paginate');

const Vehicle = {
  getAll({ type, status, region, search, page, limit } = {}) {
    let query = 'SELECT * FROM vehicles WHERE 1=1';
    const params = [];

    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    if (region) {
      query += ' AND region = ?';
      params.push(region);
    }
    if (search) {
      query += ' AND (name LIKE ? OR registration_number LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' ORDER BY created_at DESC';

    if (page || limit) {
      return paginate(query, params, { page, limit });
    }
    return db.prepare(query).all(...params);
  },

  getById(id) {
    return db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id);
  },

  create({ registration_number, name, type, max_load_capacity, odometer, acquisition_cost, region }) {
    const stmt = db.prepare(`
      INSERT INTO vehicles (registration_number, name, type, max_load_capacity, odometer, acquisition_cost, region)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(registration_number, name, type, max_load_capacity, odometer || 0, acquisition_cost, region);
    return this.getById(result.lastInsertRowid);
  },

  update(id, { registration_number, name, type, max_load_capacity, odometer, acquisition_cost, region, status }) {
    const stmt = db.prepare(`
      UPDATE vehicles
      SET registration_number = ?, name = ?, type = ?, max_load_capacity = ?,
          odometer = ?, acquisition_cost = ?, region = ?, status = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(registration_number, name, type, max_load_capacity, odometer, acquisition_cost, region, status, id);
    return this.getById(id);
  },

  delete(id) {
    return db.prepare('DELETE FROM vehicles WHERE id = ?').run(id);
  },

  getAvailable() {
    return db.prepare(
      "SELECT * FROM vehicles WHERE status NOT IN ('retired', 'in_shop') ORDER BY name"
    ).all();
  },

  checkRegistrationExists(registrationNumber, excludeId) {
    if (excludeId) {
      return db.prepare('SELECT id FROM vehicles WHERE registration_number = ? AND id != ?').get(registrationNumber, excludeId);
    }
    return db.prepare('SELECT id FROM vehicles WHERE registration_number = ?').get(registrationNumber);
  },

  getDocuments(vehicleId) {
    return db.prepare('SELECT * FROM vehicle_documents WHERE vehicle_id = ? ORDER BY uploaded_at DESC').all(vehicleId);
  },

  addDocument(vehicleId, { filename, original_name, mimetype }) {
    const stmt = db.prepare(`
      INSERT INTO vehicle_documents (vehicle_id, filename, original_name, mimetype)
      VALUES (?, ?, ?, ?)
    `);
    const result = stmt.run(vehicleId, filename, original_name, mimetype);
    return db.prepare('SELECT * FROM vehicle_documents WHERE id = ?').get(result.lastInsertRowid);
  },

  deleteDocument(docId) {
    const doc = db.prepare('SELECT * FROM vehicle_documents WHERE id = ?').get(docId);
    if (doc) {
      const filePath = path.join(__dirname, '../../uploads', doc.filename);
      const transaction = db.transaction(() => {
        db.prepare('DELETE FROM vehicle_documents WHERE id = ?').run(docId);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      });
      transaction();
    }
    return doc;
  },

  deleteAllDocuments(vehicleId) {
    const docs = db.prepare('SELECT * FROM vehicle_documents WHERE vehicle_id = ?').all(vehicleId);
    for (const doc of docs) {
      const filePath = path.join(__dirname, '../../uploads', doc.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    db.prepare('DELETE FROM vehicle_documents WHERE vehicle_id = ?').run(vehicleId);
  },
};

module.exports = Vehicle;
