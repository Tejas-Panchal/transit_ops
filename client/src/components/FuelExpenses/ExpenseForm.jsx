import { useState, useEffect } from 'react'
import client from '../../api/client'
import Modal from '../Common/Modal'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'

const EXPENSE_TYPES = [
  { value: 'toll', label: 'Toll' },
  { value: 'parking', label: 'Parking' },
  { value: 'fine', label: 'Fine' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'other', label: 'Other' },
]

const DEFAULTS = { vehicle_id: '', trip_id: '', type: 'toll', amount: '', date: '', description: '' }

function ExpenseForm({ expense, onClose, onSave }) {
  const [formData, setFormData] = useState(DEFAULTS)
  const [vehicles, setVehicles] = useState([])
  const [trips, setTrips] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [vRes, tRes] = await Promise.all([
          client.get('/vehicles'),
          client.get('/trips'),
        ])
        setVehicles(vRes.data)
        setTrips(tRes.data)
      } catch (err) {
        console.error('Failed to fetch data:', err)
      }
    }
    fetchData()
  }, [])

  useEffect(() => {
    if (expense) {
      setFormData({
        vehicle_id: expense.vehicle_id || '',
        trip_id: expense.trip_id || '',
        type: expense.type || 'toll',
        amount: expense.amount || '',
        date: expense.date ? expense.date.split('T')[0] : '',
        description: expense.description || '',
      })
    }
  }, [expense])

  const isDirty = expense
    ? JSON.stringify(formData) !== JSON.stringify({
        vehicle_id: expense.vehicle_id || '', trip_id: expense.trip_id || '',
        type: expense.type || 'toll', amount: expense.amount || '',
        date: expense.date ? expense.date.split('T')[0] : '',
        description: expense.description || '',
      })
    : Object.values(formData).some((v, i) => v !== Object.values(DEFAULTS)[i])

  const { requestClose, ConfirmElement } = useUnsavedChanges(isDirty)

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const payload = {
        ...formData,
        trip_id: formData.trip_id || null,
        description: formData.description || null,
      }
      if (expense) {
        await client.put(`/expenses/${expense.id}`, payload)
      } else {
        await client.post('/expenses', payload)
      }
      onSave()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save expense')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={true} onClose={() => requestClose(onClose)} title={expense ? 'Edit Expense' : 'Add Expense'}>
      <form onSubmit={handleSubmit}>
        {error && <div className="form-error">{error}</div>}

        <div className="form-group">
          <label htmlFor="vehicle_id">Vehicle *</label>
          <select id="vehicle_id" name="vehicle_id" value={formData.vehicle_id} onChange={handleChange} required>
            <option value="">Select vehicle</option>
            {vehicles.map(v => (
              <option key={v.id} value={v.id}>{v.name} ({v.registration_number})</option>
            ))}
          </select>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="type">Type *</label>
            <select id="type" name="type" value={formData.type} onChange={handleChange}>
              {EXPENSE_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="amount">Amount (₹) *</label>
            <input
              id="amount"
              name="amount"
              type="number"
              value={formData.amount}
              onChange={handleChange}
              required
              min="0"
              placeholder="e.g., 500"
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="trip_id">Trip (optional)</label>
          <select id="trip_id" name="trip_id" value={formData.trip_id} onChange={handleChange}>
            <option value="">No trip</option>
            {trips.map(t => (
              <option key={t.id} value={t.id}>#{t.id} — {t.source} → {t.destination}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="date">Date *</label>
          <input
            id="date"
            name="date"
            type="date"
            value={formData.date}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <input
            id="description"
            name="description"
            type="text"
            value={formData.description}
            onChange={handleChange}
            placeholder="e.g., Highway toll payment"
          />
        </div>

        <div className="form-actions">
          <button type="button" onClick={() => requestClose(onClose)} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : (expense ? 'Update' : 'Create')}
          </button>
        </div>
      </form>
      {ConfirmElement}
    </Modal>
  )
}

export default ExpenseForm
