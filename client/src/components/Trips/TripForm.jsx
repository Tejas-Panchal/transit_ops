import { useState, useEffect } from 'react'
import client from '../../api/client'
import Modal from '../Common/Modal'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'

const DEFAULTS = {
  source: '', destination: '', vehicle_id: '', driver_id: '',
  cargo_weight: '', planned_distance: '',
}

function TripForm({ trip, onClose, onSave }) {
  const [formData, setFormData] = useState(DEFAULTS)
  const [vehicles, setVehicles] = useState([])
  const [drivers, setDrivers] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchAvailable = async () => {
      try {
        const [vRes, dRes] = await Promise.all([
          client.get('/vehicles/available'),
          client.get('/drivers/available'),
        ])
        setVehicles(vRes.data)
        setDrivers(dRes.data)
      } catch (err) {
        console.error('Failed to fetch available resources:', err)
      }
    }
    fetchAvailable()
  }, [])

  useEffect(() => {
    if (trip) {
      setFormData({
        source: trip.source || '',
        destination: trip.destination || '',
        vehicle_id: trip.vehicle_id || '',
        driver_id: trip.driver_id || '',
        cargo_weight: trip.cargo_weight || '',
        planned_distance: trip.planned_distance || '',
      })
    }
  }, [trip])

  const isDirty = trip
    ? JSON.stringify(formData) !== JSON.stringify({
        source: trip.source || '', destination: trip.destination || '',
        vehicle_id: trip.vehicle_id || '', driver_id: trip.driver_id || '',
        cargo_weight: trip.cargo_weight || '', planned_distance: trip.planned_distance || '',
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
      if (trip) {
        await client.put(`/trips/${trip.id}`, formData)
      } else {
        await client.post('/trips', formData)
      }
      onSave()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save trip')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={true} onClose={() => requestClose(onClose)} title={trip ? 'Edit Trip' : 'New Trip'}>
      <form onSubmit={handleSubmit}>
        {error && <div className="form-error">{error}</div>}

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="source">Source *</label>
            <input
              id="source"
              name="source"
              type="text"
              value={formData.source}
              onChange={handleChange}
              required
              placeholder="e.g., Ahmedabad"
            />
          </div>

          <div className="form-group">
            <label htmlFor="destination">Destination *</label>
            <input
              id="destination"
              name="destination"
              type="text"
              value={formData.destination}
              onChange={handleChange}
              required
              placeholder="e.g., Gandhinagar"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="vehicle_id">Vehicle *</label>
            <select id="vehicle_id" name="vehicle_id" value={formData.vehicle_id} onChange={handleChange} required>
              <option value="">Select vehicle</option>
              {vehicles.map(v => (
                <option key={v.id} value={v.id}>{v.name} ({v.registration_number}) — {v.max_load_capacity} kg</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="driver_id">Driver *</label>
            <select id="driver_id" name="driver_id" value={formData.driver_id} onChange={handleChange} required>
              <option value="">Select driver</option>
              {drivers.map(d => (
                <option key={d.id} value={d.id}>{d.name} ({d.license_number})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="cargo_weight">Cargo Weight (kg) *</label>
            <input
              id="cargo_weight"
              name="cargo_weight"
              type="number"
              value={formData.cargo_weight}
              onChange={handleChange}
              required
              min="0"
              placeholder="e.g., 1000"
            />
          </div>

          <div className="form-group">
            <label htmlFor="planned_distance">Planned Distance (km) *</label>
            <input
              id="planned_distance"
              name="planned_distance"
              type="number"
              value={formData.planned_distance}
              onChange={handleChange}
              required
              min="0"
              placeholder="e.g., 25"
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="button" onClick={() => requestClose(onClose)} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : (trip ? 'Update' : 'Create')}
          </button>
        </div>
      </form>
      {ConfirmElement}
    </Modal>
  )
}

export default TripForm
