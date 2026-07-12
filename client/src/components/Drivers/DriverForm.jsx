import { useState, useEffect } from 'react'
import client from '../../api/client'
import Modal from '../Common/Modal'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'

const LICENSE_CATEGORIES = [
  { value: 'A', label: 'A — Two-Wheeler' },
  { value: 'B', label: 'B — Light Motor Vehicle' },
  { value: 'C', label: 'C — Medium Goods Vehicle' },
  { value: 'D', label: 'D — Heavy Goods Vehicle' },
]

const STATUS_OPTIONS = [
  { value: 'available', label: 'Available' },
  { value: 'on_trip', label: 'On Trip' },
  { value: 'off_duty', label: 'Off Duty' },
  { value: 'suspended', label: 'Suspended' },
]

const DEFAULTS = {
  name: '', license_number: '', license_category: 'B', license_expiry_date: '',
  contact_number: '', safety_score: '0', status: 'available',
}

function DriverForm({ driver, onClose, onSave }) {
  const [formData, setFormData] = useState(DEFAULTS)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (driver) {
      setFormData({
        name: driver.name || '',
        license_number: driver.license_number || '',
        license_category: driver.license_category || 'B',
        license_expiry_date: driver.license_expiry_date ? driver.license_expiry_date.split('T')[0] : '',
        contact_number: driver.contact_number || '',
        safety_score: driver.safety_score ?? 0,
        status: driver.status || 'available',
      })
    }
  }, [driver])

  const isDirty = driver
    ? JSON.stringify(formData) !== JSON.stringify({
        name: driver.name || '', license_number: driver.license_number || '',
        license_category: driver.license_category || 'B',
        license_expiry_date: driver.license_expiry_date ? driver.license_expiry_date.split('T')[0] : '',
        contact_number: driver.contact_number || '', safety_score: driver.safety_score ?? 0,
        status: driver.status || 'available',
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
      if (driver) {
        await client.put(`/drivers/${driver.id}`, formData)
      } else {
        await client.post('/drivers', formData)
      }
      onSave()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save driver')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal isOpen={true} onClose={() => requestClose(onClose)} title={driver ? 'Edit Driver' : 'Add Driver'}>
      <form onSubmit={handleSubmit}>
        {error && <div className="form-error">{error}</div>}

        <div className="form-group">
          <label htmlFor="name">Driver Name *</label>
          <input
            id="name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            required
            placeholder="e.g., John Driver"
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="license_number">License Number *</label>
            <input
              id="license_number"
              name="license_number"
              type="text"
              value={formData.license_number}
              onChange={handleChange}
              required
              placeholder="e.g., GJ-2023-001"
            />
          </div>

          <div className="form-group">
            <label htmlFor="license_category">License Category *</label>
            <select id="license_category" name="license_category" value={formData.license_category} onChange={handleChange}>
              {LICENSE_CATEGORIES.map(c => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="license_expiry_date">License Expiry Date *</label>
            <input
              id="license_expiry_date"
              name="license_expiry_date"
              type="date"
              value={formData.license_expiry_date}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="contact_number">Contact Number</label>
            <input
              id="contact_number"
              name="contact_number"
              type="tel"
              value={formData.contact_number}
              onChange={handleChange}
              placeholder="e.g., 9876543210"
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="safety_score">Safety Score (0–100)</label>
          <input
            id="safety_score"
            name="safety_score"
            type="number"
            value={formData.safety_score}
            onChange={handleChange}
            min="0"
            max="100"
            placeholder="e.g., 85"
          />
        </div>

        {driver && (
          <div className="form-group">
            <label htmlFor="status">Status</label>
            <select id="status" name="status" value={formData.status} onChange={handleChange}>
              {STATUS_OPTIONS.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        )}

        <div className="form-actions">
          <button type="button" onClick={() => requestClose(onClose)} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : (driver ? 'Update' : 'Create')}
          </button>
        </div>
      </form>
      {ConfirmElement}
    </Modal>
  )
}

export default DriverForm
