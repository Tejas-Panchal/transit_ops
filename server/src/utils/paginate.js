function paginate(query, params, { page = 1, limit = 20 } = {}) {
  const safePage = Math.max(1, parseInt(page) || 1)
  const safeLimit = Math.min(100, Math.max(1, parseInt(limit) || 20))
  const offset = (safePage - 1) * safeLimit

  const countQuery = query.replace(/SELECT[\s\S]*?FROM/, 'SELECT COUNT(*) AS total FROM').replace(/ORDER BY[\s\S]*$/, '')

  const db = require('../config/database')
  const { total } = db.prepare(countQuery).get(...params)
  const data = db.prepare(query + ` LIMIT ? OFFSET ?`).all(...params, safeLimit, offset)

  return {
    data,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.ceil(total / safeLimit),
  }
}

module.exports = { paginate }
