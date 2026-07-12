import { useState, useEffect } from 'react'
import client from '../../api/client'
import Modal from '../Common/Modal'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'

const DEFAULTS = { vehicle_id: '', trip_id: '', liters: '', cost_per_liter: '', date: '' }

function FuelLogForm({ log, onClose, onSave }) {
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
    if (log) {
      setFormData({
        vehicle_id: log.vehicle_id || '',
        trip_id: log.trip_id || '',
        liters: log.liters || '',
        cost_per_liter: log.cost_per_liter || '',
        date: log.date ? log.date.split('T')[0] : '',
      })
    }
  }, [log])

  const isDirty = log
    ? JSON.stringify(formData) !== JSON.stringify({
        vehicle_id: log.vehicle_id || '', trip_id: log.trip_id || '',
        liters: log.liters || '', cost_per_liter: log.cost_per_liter || '',
        date: log.date ? log.date.split('T')[0] : '',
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
      }
      if (log) {
        await client.put(`/fuel-logs/${log.id}`, payload)
      } else {
        await client.post('/fuel-logs', payload)
      }
      onSave()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save fuel log')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={true} onClose={() => requestClose(onClose)} title={log ? 'Edit Fuel Log' : 'Add Fuel Log'}>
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

        <div className="form-group">
          <label htmlFor="trip_id">Trip (optional)</label>
          <select id="trip_id" name="trip_id" value={formData.trip_id} onChange={handleChange}>
            <option value="">No trip</option>
            {trips.map(t => (
              <option key={t.id} value={t.id}>#{t.id} — {t.source} → {t.destination}</option>
            ))}
          </select>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="liters">Liters *</label>
            <input
              id="liters"
              name="liters"
              type="number"
              value={formData.liters}
              onChange={handleChange}
              required
              min="0"
              step="0.01"
              placeholder="e.g., 45"
            />
          </div>

          <div className="form-group">
            <label htmlFor="cost_per_liter">Cost per Liter (₹) *</label>
            <input
              id="cost_per_liter"
              name="cost_per_liter"
              type="number"
              value={formData.cost_per_liter}
              onChange={handleChange}
              required
              min="0"
              step="0.01"
              placeholder="e.g., 92.5"
            />
          </div>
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

        <div className="form-actions">
          <button type="button" onClick={() => requestClose(onClose)} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : (log ? 'Update' : 'Create')}
          </button>
        </div>
      </form>
      {ConfirmElement}
    </Modal>
  )
}

export default FuelLogForm
