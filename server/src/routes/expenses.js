const express = require('express');
const Expense = require('../models/expense');
const auth = require('../middleware/auth');
const allowRoles = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { createExpenseSchema, updateExpenseSchema } = require('../validations');
const catchAsync = require('../utils/catchAsync');

const router = express.Router();

// GET /api/expenses
router.get('/', auth, allowRoles('admin', 'financial_analyst'), catchAsync(async (req, res) => {
  const { type, search, page, limit } = req.query;
  const expenses = Expense.getAll({ type, search, page, limit });
  res.json(expenses);
}));

// GET /api/expenses/:id
router.get('/:id', auth, allowRoles('admin', 'financial_analyst'), catchAsync(async (req, res) => {
  const expense = Expense.getById(req.params.id);
  if (!expense) {
    return res.status(404).json({ error: 'Expense not found' });
  }
  res.json(expense);
}));

// POST /api/expenses
router.post('/', auth, allowRoles('admin', 'financial_analyst'), validate(createExpenseSchema), catchAsync(async (req, res) => {
  const { vehicle_id, trip_id, type, amount, date, description } = req.body;

  const vehicle = require('../config/database').prepare('SELECT id FROM vehicles WHERE id = ?').get(vehicle_id);
  if (!vehicle) {
    return res.status(400).json({ error: 'Vehicle not found' });
  }

  if (trip_id) {
    const trip = require('../config/database').prepare('SELECT id FROM trips WHERE id = ?').get(trip_id);
    if (!trip) {
      return res.status(400).json({ error: 'Trip not found' });
    }
  }

  const expense = Expense.create({ vehicle_id, trip_id, type, amount, date, description });
  res.status(201).json(expense);
}));

// PUT /api/expenses/:id
router.put('/:id', auth, allowRoles('admin', 'financial_analyst'), validate(updateExpenseSchema), catchAsync(async (req, res) => {
  const existing = Expense.getById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Expense not found' });
  }

  const { vehicle_id, trip_id, type, amount, date, description } = req.body;
  const expense = Expense.update(req.params.id, {
    vehicle_id: vehicle_id || existing.vehicle_id,
    trip_id: trip_id !== undefined ? trip_id : existing.trip_id,
    type: type || existing.type,
    amount: amount || existing.amount,
    date: date || existing.date,
    description: description !== undefined ? description : existing.description,
  });

  res.json(expense);
}));

// DELETE /api/expenses/:id
router.delete('/:id', auth, allowRoles('admin', 'financial_analyst'), catchAsync(async (req, res) => {
  const existing = Expense.getById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Expense not found' });
  }

  Expense.delete(req.params.id);
  res.json({ message: 'Expense deleted' });
}));

module.exports = router;
