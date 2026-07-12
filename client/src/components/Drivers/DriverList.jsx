import { useState, useEffect, useCallback } from 'react'
import { Plus, Edit, Trash2 } from 'lucide-react'
import client from '../../api/client'
import DataTable from '../Common/DataTable'
import SearchBar from '../Common/SearchBar'
import FilterPanel from '../Common/FilterPanel'
import StatusBadge from '../Common/StatusBadge'
import ConfirmDialog from '../Common/ConfirmDialog'
import Spinner from '../Common/Spinner'
import { useToast } from '../../contexts/ToastContext'
import DriverForm from './DriverForm'

const STATUS_OPTIONS = [
  { value: 'available', label: 'Available' },
  { value: 'on_trip', label: 'On Trip' },
  { value: 'off_duty', label: 'Off Duty' },
  { value: 'suspended', label: 'Suspended' },
]

function formatExpiryDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  return d.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })
}

function getLicenseExpiryClass(dateStr) {
  if (!dateStr) return ''
  const expiry = new Date(dateStr)
  const now = new Date()
  const diffMs = expiry - now
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
  if (diffDays < 0) return 'text-error'
  if (diffDays <= 30) return 'text-warning'
  return ''
}

const COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'license_number', label: 'License Number' },
  { key: 'license_category', label: 'Category', render: (val) => val?.toUpperCase() },
  {
    key: 'license_expiry_date',
    label: 'License Expiry',
    render: (val) => {
      const cls = getLicenseExpiryClass(val)
      return <span className={cls}>{formatExpiryDate(val)}</span>
    },
  },
  { key: 'contact_number', label: 'Contact', render: (val) => val || '—' },
  { key: 'safety_score', label: 'Safety Score', render: (val) => val != null ? `${val}/100` : '—' },
  { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} /> },
]

function DriverList() {
  const { showToast } = useToast()
  const [drivers, setDrivers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ status: '' })
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [pagination, setPagination] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [editDriver, setEditDriver] = useState(null)
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, item: null })

  const fetchDrivers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (filters.status) params.set('status', filters.status)
      params.set('page', page)
      params.set('limit', limit)

      const res = await client.get(`/drivers?${params.toString()}`)
      if (res.data.data) {
        setDrivers(res.data.data)
        setPagination({ page: res.data.page, totalPages: res.data.totalPages, total: res.data.total })
      } else {
        setDrivers(res.data)
        setPagination(null)
      }
    } catch (err) {
      console.error('Failed to fetch drivers:', err)
    } finally {
      setLoading(false)
    }
  }, [search, filters, page, limit])

  useEffect(() => {
    fetchDrivers()
  }, [fetchDrivers])

  const handleDelete = (driver) => {
    setConfirmDialog({ isOpen: true, item: driver })
  }

  const handleConfirmDelete = async () => {
    try {
      await client.delete(`/drivers/${confirmDialog.item.id}`)
      setConfirmDialog({ isOpen: false, item: null })
      fetchDrivers()
      showToast('success', 'Driver deleted successfully')
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Failed to delete driver')
    }
  }

  const handleEdit = (driver) => {
    setEditDriver(driver)
    setShowForm(true)
  }

  const handleFormClose = () => {
    setShowForm(false)
    setEditDriver(null)
  }

  const handleFormSave = () => {
    handleFormClose()
    fetchDrivers()
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPage(1)
  }

  const handleSearchChange = (val) => {
    setSearch(val)
    setPage(1)
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Drivers</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={16} />
          Add Driver
        </button>
      </div>

      <div className="page-toolbar">
        <SearchBar value={search} onChange={handleSearchChange} placeholder="Search drivers..." />
        <FilterPanel
          filters={[
            { key: 'status', label: 'Status', options: STATUS_OPTIONS },
          ]}
          values={filters}
          onChange={handleFilterChange}
        />
      </div>

      {loading ? (
        <Spinner message="Loading drivers..." />
      ) : (
        <DataTable
          columns={COLUMNS}
          data={drivers}
          pagination={pagination}
          onPageChange={(p) => setPage(p)}
          actions={(row) => (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)}>
                <Edit size={14} />
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)}>
                <Trash2 size={14} />
              </button>
            </>
          )}
        />
      )}

      {showForm && (
        <DriverForm
          driver={editDriver}
          onClose={handleFormClose}
          onSave={handleFormSave}
        />
      )}

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, item: null })}
        onConfirm={handleConfirmDelete}
        title="Delete Driver"
        message={`Are you sure you want to delete ${confirmDialog.item?.name}? This action cannot be undone.`}
        confirmLabel="Delete"
        confirmVariant="danger"
      />
    </div>
  )
}

export default DriverList
