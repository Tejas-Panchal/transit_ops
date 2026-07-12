import { useState, useEffect } from 'react'
import client from '../../api/client'
import Modal from '../Common/Modal'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'

const DEFAULTS = { vehicle_id: '', description: '', cost: '', date: '' }

function MaintenanceForm({ log, onClose, onSave }) {
  const [formData, setFormData] = useState(DEFAULTS)
  const [vehicles, setVehicles] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        const res = await client.get('/vehicles')
        setVehicles(res.data)
      } catch (err) {
        console.error('Failed to fetch vehicles:', err)
      }
    }
    fetchVehicles()
  }, [])

  useEffect(() => {
    if (log) {
      setFormData({
        vehicle_id: log.vehicle_id || '',
        description: log.description || '',
        cost: log.cost || '',
        date: log.date ? log.date.split('T')[0] : '',
      })
    }
  }, [log])

  const isDirty = log
    ? JSON.stringify(formData) !== JSON.stringify({
        vehicle_id: log.vehicle_id || '', description: log.description || '',
        cost: log.cost || '', date: log.date ? log.date.split('T')[0] : '',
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
      if (log) {
        await client.put(`/maintenance/${log.id}`, formData)
      } else {
        await client.post('/maintenance', formData)
      }
      onSave()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save record')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={true} onClose={() => requestClose(onClose)} title={log ? 'Edit Maintenance' : 'New Maintenance'}>
      <form onSubmit={handleSubmit}>
        {error && <div className="form-error">{error}</div>}

        <div className="form-group">
          <label htmlFor="vehicle_id">Vehicle *</label>
          <select id="vehicle_id" name="vehicle_id" value={formData.vehicle_id} onChange={handleChange} required>
            <option value="">Select vehicle</option>
            {vehicles.map(v => (
              <option key={v.id} value={v.id}>{v.name} ({v.registration_number}) — {v.status}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="description">Description *</label>
          <input
            id="description"
            name="description"
            type="text"
            value={formData.description}
            onChange={handleChange}
            required
            placeholder="e.g., Regular oil change"
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="cost">Cost (₹) *</label>
            <input
              id="cost"
              name="cost"
              type="number"
              value={formData.cost}
              onChange={handleChange}
              required
              min="0"
              placeholder="e.g., 2500"
            />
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

export default MaintenanceForm
