import { useState, useEffect } from 'react'
import { Upload, FileText, Trash2 } from 'lucide-react'
import client from '../../api/client'
import Modal from '../Common/Modal'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'

const VEHICLE_TYPES = [
  { value: 'truck', label: 'Truck' },
  { value: 'van', label: 'Van' },
  { value: 'car', label: 'Car' },
  { value: 'other', label: 'Other' },
]

const STATUS_OPTIONS = [
  { value: 'available', label: 'Available' },
  { value: 'on_trip', label: 'On Trip' },
  { value: 'in_shop', label: 'In Shop' },
  { value: 'retired', label: 'Retired' },
]

function VehicleForm({ vehicle, onClose, onSave }) {
  const [formData, setFormData] = useState({
    registration_number: '',
    name: '',
    type: 'truck',
    max_load_capacity: '',
    odometer: '0',
    acquisition_cost: '',
    region: '',
    status: 'available',
  })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [documents, setDocuments] = useState([])
  const [uploading, setUploading] = useState(false)
  const [initialSnapshot, setInitialSnapshot] = useState(null)

  useEffect(() => {
    if (vehicle) {
      setFormData({
        registration_number: vehicle.registration_number || '',
        name: vehicle.name || '',
        type: vehicle.type || 'truck',
        max_load_capacity: vehicle.max_load_capacity || '',
        odometer: vehicle.odometer || '0',
        acquisition_cost: vehicle.acquisition_cost || '',
        region: vehicle.region || '',
        status: vehicle.status || 'available',
      })
      loadDocuments()
    }
  }, [vehicle])

  useEffect(() => {
    setInitialSnapshot(vehicle ? { ...vehicle } : null)
  }, [])

  const isDirty = initialSnapshot
    ? JSON.stringify(formData) !== JSON.stringify({
        registration_number: initialSnapshot.registration_number || '',
        name: initialSnapshot.name || '',
        type: initialSnapshot.type || 'truck',
        max_load_capacity: initialSnapshot.max_load_capacity || '',
        odometer: initialSnapshot.odometer || '0',
        acquisition_cost: initialSnapshot.acquisition_cost || '',
        region: initialSnapshot.region || '',
        status: initialSnapshot.status || 'available',
      })
    : Object.values(formData).some(v => v !== '' && v !== '0' && v !== 'truck' && v !== 'available')

  const { requestClose, ConfirmElement } = useUnsavedChanges(isDirty)

  const loadDocuments = async () => {
    if (!vehicle) return
    try {
      const { data } = await client.get(`/vehicles/${vehicle.id}/documents`)
      setDocuments(data)
    } catch {
      // ignore
    }
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (vehicle) {
        await client.put(`/vehicles/${vehicle.id}`, formData)
      } else {
        await client.post('/vehicles', formData)
      }
      onSave()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save vehicle')
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file || !vehicle) return

    setUploading(true)
    try {
      const form = new FormData()
      form.append('document', file)
      await client.post(`/vehicles/${vehicle.id}/documents`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      loadDocuments()
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleDeleteDocument = async (docId) => {
    if (!confirm('Delete this document?')) return
    try {
      await client.delete(`/vehicles/${vehicle.id}/documents/${docId}`)
      loadDocuments()
    } catch {
      setError('Failed to delete document')
    }
  }

  return (
    <Modal isOpen={true} onClose={() => requestClose(onClose)} title={vehicle ? 'Edit Vehicle' : 'Add Vehicle'}>
      <form onSubmit={handleSubmit}>
        {error && <div className="form-error">{error}</div>}

        <div className="form-group">
          <label htmlFor="registration_number">Registration Number *</label>
          <input
            id="registration_number"
            name="registration_number"
            type="text"
            value={formData.registration_number}
            onChange={handleChange}
            required
            placeholder="e.g., GJ-01-AA-1234"
          />
        </div>

        <div className="form-group">
          <label htmlFor="name">Vehicle Name *</label>
          <input
            id="name"
            name="name"
            type="text"
            value={formData.name}
            onChange={handleChange}
            required
            placeholder="e.g., Tata Ace"
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="type">Type *</label>
            <select id="type" name="type" value={formData.type} onChange={handleChange}>
              {VEHICLE_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="region">Region</label>
            <input
              id="region"
              name="region"
              type="text"
              value={formData.region}
              onChange={handleChange}
              placeholder="e.g., Ahmedabad"
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="max_load_capacity">Max Load Capacity (kg) *</label>
            <input
              id="max_load_capacity"
              name="max_load_capacity"
              type="number"
              value={formData.max_load_capacity}
              onChange={handleChange}
              required
              min="0"
              placeholder="e.g., 1500"
            />
          </div>

          <div className="form-group">
            <label htmlFor="acquisition_cost">Acquisition Cost (₹) *</label>
            <input
              id="acquisition_cost"
              name="acquisition_cost"
              type="number"
              value={formData.acquisition_cost}
              onChange={handleChange}
              required
              min="0"
              placeholder="e.g., 800000"
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="odometer">Odometer (km)</label>
          <input
            id="odometer"
            name="odometer"
            type="number"
            value={formData.odometer}
            onChange={handleChange}
            min="0"
            placeholder="e.g., 45000"
          />
        </div>

        {vehicle && (
          <div className="form-group">
            <label htmlFor="status">Status</label>
            <select id="status" name="status" value={formData.status} onChange={handleChange}>
              {STATUS_OPTIONS.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
        )}

        {vehicle && (
          <div className="form-section">
            <label>Documents</label>
            <div className="document-upload">
              <label className="btn btn-secondary btn-sm">
                <Upload size={14} />
                {uploading ? 'Uploading...' : 'Upload Document'}
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handleFileUpload}
                  disabled={uploading}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
            {documents.length > 0 && (
              <div className="document-list">
                {documents.map(doc => (
                  <div key={doc.id} className="document-item">
                    <FileText size={14} />
                    <span className="document-name">{doc.original_name}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteDocument(doc.id)}
                      className="btn btn-ghost btn-sm"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="form-actions">
          <button type="button" onClick={() => requestClose(onClose)} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Saving...' : (vehicle ? 'Update' : 'Create')}
          </button>
        </div>
      </form>
      {ConfirmElement}
    </Modal>
  )
}

export default VehicleForm
