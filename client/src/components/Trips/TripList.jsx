import { useState, useEffect, useCallback } from 'react'
import { Plus, Edit, Trash2, Send, CheckCircle, XCircle } from 'lucide-react'
import client from '../../api/client'
import DataTable from '../Common/DataTable'
import SearchBar from '../Common/SearchBar'
import FilterPanel from '../Common/FilterPanel'
import StatusBadge from '../Common/StatusBadge'
import TripForm from './TripForm'

const STATUS_OPTIONS = [
  { value: 'draft', label: 'Draft' },
  { value: 'dispatched', label: 'Dispatched' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

const COLUMNS = [
  { key: 'id', label: '#', render: (val) => `#${val}` },
  {
    key: 'source',
    label: 'Route',
    render: (val, row) => (
      <span>{val} → {row.destination}</span>
    ),
  },
  { key: 'vehicle_name', label: 'Vehicle', render: (val, row) => val || row.vehicle_registration },
  { key: 'driver_name', label: 'Driver', render: (val) => val || '—' },
  { key: 'cargo_weight', label: 'Cargo', render: (val) => `${val?.toLocaleString()} kg` },
  { key: 'planned_distance', label: 'Distance', render: (val) => `${val} km` },
  { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} /> },
]

function TripList() {
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ status: '', date_from: '', date_to: '' })
  const [showForm, setShowForm] = useState(false)
  const [editTrip, setEditTrip] = useState(null)

  const fetchTrips = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (filters.status) params.set('status', filters.status)
      if (filters.date_from) params.set('date_from', filters.date_from)
      if (filters.date_to) params.set('date_to', filters.date_to)

      const res = await client.get(`/trips?${params.toString()}`)
      setTrips(res.data)
    } catch (err) {
      console.error('Failed to fetch trips:', err)
    } finally {
      setLoading(false)
    }
  }, [search, filters])

  useEffect(() => {
    fetchTrips()
  }, [fetchTrips])

  const handleDelete = async (trip) => {
    if (!window.confirm(`Delete trip #${trip.id}?`)) return
    try {
      await client.delete(`/trips/${trip.id}`)
      fetchTrips()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete trip')
    }
  }

  const handleEdit = (trip) => {
    setEditTrip(trip)
    setShowForm(true)
  }

  const handleDispatch = async (trip) => {
    if (!window.confirm(`Dispatch trip #${trip.id}?`)) return
    try {
      await client.post(`/trips/${trip.id}/dispatch`)
      fetchTrips()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to dispatch trip')
    }
  }

  const handleComplete = async (trip) => {
    const actualDistance = prompt('Enter actual distance (km):')
    if (actualDistance === null) return
    const fuelConsumed = prompt('Enter fuel consumed (liters):')
    if (fuelConsumed === null) return

    try {
      await client.post(`/trips/${trip.id}/complete`, {
        actual_distance: parseFloat(actualDistance),
        fuel_consumed: parseFloat(fuelConsumed),
      })
      fetchTrips()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to complete trip')
    }
  }

  const handleCancel = async (trip) => {
    if (!window.confirm(`Cancel trip #${trip.id}?`)) return
    try {
      await client.post(`/trips/${trip.id}/cancel`)
      fetchTrips()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to cancel trip')
    }
  }

  const handleFormClose = () => {
    setShowForm(false)
    setEditTrip(null)
  }

  const handleFormSave = () => {
    handleFormClose()
    fetchTrips()
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Trips</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={16} />
          New Trip
        </button>
      </div>

      <div className="page-toolbar">
        <SearchBar value={search} onChange={setSearch} placeholder="Search trips..." />
        <FilterPanel
          filters={[
            { key: 'status', label: 'Status', options: STATUS_OPTIONS },
            { key: 'date_from', label: 'From Date', type: 'date' },
            { key: 'date_to', label: 'To Date', type: 'date' },
          ]}
          values={filters}
          onChange={handleFilterChange}
        />
      </div>

      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <DataTable
          columns={COLUMNS}
          data={trips}
          actions={(row) => (
            <>
              {row.status === 'draft' && (
                <>
                  <button className="btn btn-primary btn-sm" onClick={() => handleDispatch(row)} title="Dispatch">
                    <Send size={14} />
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)} title="Edit">
                    <Edit size={14} />
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)} title="Delete">
                    <Trash2 size={14} />
                  </button>
                </>
              )}
              {row.status === 'dispatched' && (
                <>
                  <button className="btn btn-success btn-sm" onClick={() => handleComplete(row)} title="Complete">
                    <CheckCircle size={14} />
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleCancel(row)} title="Cancel">
                    <XCircle size={14} />
                  </button>
                </>
              )}
            </>
          )}
        />
      )}

      {showForm && (
        <TripForm
          trip={editTrip}
          onClose={handleFormClose}
          onSave={handleFormSave}
        />
      )}
    </div>
  )
}

export default TripList
