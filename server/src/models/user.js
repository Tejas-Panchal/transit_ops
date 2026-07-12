const db = require('../config/database');
const bcrypt = require('bcryptjs');

const User = {
  findByEmail(email) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  },

  findById(id) {
    return db.prepare('SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?').get(id);
  },

  create({ name, email, password, role }) {
    const hash = bcrypt.hashSync(password, 10);
    const stmt = db.prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    );
    const result = stmt.run(name, email, hash, role);
    return this.findById(result.lastInsertRowid);
  },

  comparePassword(password, hash) {
    return bcrypt.compareSync(password, hash);
  },
};

module.exports = User;
