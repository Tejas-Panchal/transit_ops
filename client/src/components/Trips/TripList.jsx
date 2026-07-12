import { useState, useEffect, useCallback } from 'react'
import { Plus, Edit, Trash2, Send, CheckCircle, XCircle } from 'lucide-react'
import client from '../../api/client'
import DataTable from '../Common/DataTable'
import SearchBar from '../Common/SearchBar'
import FilterPanel from '../Common/FilterPanel'
import StatusBadge from '../Common/StatusBadge'
import ConfirmDialog from '../Common/ConfirmDialog'
import Spinner from '../Common/Spinner'
import { useToast } from '../../contexts/ToastContext'
import TripForm from './TripForm'
import TripCompleteForm from './TripCompleteForm'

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

const ACTION_CONFIG = {
  delete: { title: 'Delete Trip', confirmLabel: 'Delete', confirmVariant: 'danger' },
  dispatch: { title: 'Dispatch Trip', confirmLabel: 'Dispatch', confirmVariant: 'success' },
  cancel: { title: 'Cancel Trip', confirmLabel: 'Cancel Trip', confirmVariant: 'danger' },
}

function TripList() {
  const { showToast } = useToast()
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ status: '', date_from: '', date_to: '' })
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [pagination, setPagination] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [editTrip, setEditTrip] = useState(null)
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, item: null, action: null })
  const [completeTrip, setCompleteTrip] = useState(null)

  const fetchTrips = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (filters.status) params.set('status', filters.status)
      if (filters.date_from) params.set('date_from', filters.date_from)
      if (filters.date_to) params.set('date_to', filters.date_to)
      params.set('page', page)
      params.set('limit', limit)

      const res = await client.get(`/trips?${params.toString()}`)
      if (res.data.data) {
        setTrips(res.data.data)
        setPagination({ page: res.data.page, totalPages: res.data.totalPages, total: res.data.total })
      } else {
        setTrips(res.data)
        setPagination(null)
      }
    } catch (err) {
      console.error('Failed to fetch trips:', err)
    } finally {
      setLoading(false)
    }
  }, [search, filters, page, limit])

  useEffect(() => {
    fetchTrips()
  }, [fetchTrips])

  const openConfirm = (item, action) => {
    setConfirmDialog({ isOpen: true, item, action })
  }

  const getConfirmMessage = () => {
    const { item, action } = confirmDialog
    if (!item) return ''
    switch (action) {
      case 'delete':
        return `Are you sure you want to delete trip #${item.id}? This action cannot be undone.`
      case 'dispatch':
        return `Dispatch trip #${item.id} from ${item.source} to ${item.destination}?`
      case 'cancel':
        return `Cancel trip #${item.id}? This will set the vehicle and driver back to available.`
      default:
        return ''
    }
  }

  const handleConfirm = async () => {
    const { item, action } = confirmDialog
    try {
      switch (action) {
        case 'delete':
          await client.delete(`/trips/${item.id}`)
          break
        case 'dispatch':
          await client.post(`/trips/${item.id}/dispatch`)
          break
        case 'cancel':
          await client.post(`/trips/${item.id}/cancel`)
          break
      }
      setConfirmDialog({ isOpen: false, item: null, action: null })
      fetchTrips()
      const labels = { delete: 'deleted', dispatch: 'dispatched', cancel: 'cancelled' }
      showToast('success', `Trip ${labels[action]} successfully`)
    } catch (err) {
      showToast('error', err.response?.data?.error || `Failed to ${action} trip`)
    }
  }

  const handleComplete = (trip) => {
    setCompleteTrip(trip)
  }

  const handleCompleteSubmit = async (data) => {
    try {
      await client.post(`/trips/${completeTrip.id}/complete`, data)
      setCompleteTrip(null)
      fetchTrips()
      showToast('success', 'Trip completed successfully')
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Failed to complete trip')
    }
  }

  const handleEdit = (trip) => {
    setEditTrip(trip)
    setShowForm(true)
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
    setPage(1)
  }

  const handleSearchChange = (val) => {
    setSearch(val)
    setPage(1)
  }

  const cfg = ACTION_CONFIG[confirmDialog.action] || {}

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
        <SearchBar value={search} onChange={handleSearchChange} placeholder="Search trips..." />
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
        <Spinner message="Loading trips..." />
      ) : (
        <DataTable
          columns={COLUMNS}
          data={trips}
          pagination={pagination}
          onPageChange={(p) => setPage(p)}
          actions={(row) => (
            <>
              {row.status === 'draft' && (
                <>
                  <button className="btn btn-primary btn-sm" onClick={() => openConfirm(row, 'dispatch')} title="Dispatch">
                    <Send size={14} />
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)} title="Edit">
                    <Edit size={14} />
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => openConfirm(row, 'delete')} title="Delete">
                    <Trash2 size={14} />
                  </button>
                </>
              )}
              {row.status === 'dispatched' && (
                <>
                  <button className="btn btn-success btn-sm" onClick={() => handleComplete(row)} title="Complete">
                    <CheckCircle size={14} />
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => openConfirm(row, 'cancel')} title="Cancel">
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

      {completeTrip && (
        <TripCompleteForm
          trip={completeTrip}
          onClose={() => setCompleteTrip(null)}
          onComplete={handleCompleteSubmit}
        />
      )}

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, item: null, action: null })}
        onConfirm={handleConfirm}
        title={cfg.title}
        message={getConfirmMessage()}
        confirmLabel={cfg.confirmLabel}
        confirmVariant={cfg.confirmVariant}
      />
    </div>
  )
}

export default TripList
