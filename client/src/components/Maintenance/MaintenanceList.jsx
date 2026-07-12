import { useState, useEffect, useCallback } from 'react'
import { Plus, Edit, Trash2, CheckCircle } from 'lucide-react'
import client from '../../api/client'
import DataTable from '../Common/DataTable'
import SearchBar from '../Common/SearchBar'
import FilterPanel from '../Common/FilterPanel'
import StatusBadge from '../Common/StatusBadge'
import ConfirmDialog from '../Common/ConfirmDialog'
import Spinner from '../Common/Spinner'
import { useToast } from '../../contexts/ToastContext'
import MaintenanceForm from './MaintenanceForm'

const STATUS_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'closed', label: 'Closed' },
]

const COLUMNS = [
  { key: 'id', label: '#', render: (val) => `#${val}` },
  { key: 'vehicle_name', label: 'Vehicle', render: (val, row) => val || row.vehicle_registration },
  { key: 'description', label: 'Description' },
  { key: 'cost', label: 'Cost', render: (val) => `₹${val?.toLocaleString()}` },
  { key: 'date', label: 'Date', render: (val) => val ? new Date(val).toLocaleDateString('en-IN') : '—' },
  { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} /> },
]

const ACTION_CONFIG = {
  delete: { title: 'Delete Maintenance Record', confirmLabel: 'Delete', confirmVariant: 'danger' },
  close: { title: 'Close Maintenance Record', confirmLabel: 'Close', confirmVariant: 'success' },
}

function MaintenanceList() {
  const { showToast } = useToast()
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ status: '' })
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [pagination, setPagination] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [editLog, setEditLog] = useState(null)
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, item: null, action: null })

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (filters.status) params.set('status', filters.status)
      params.set('page', page)
      params.set('limit', limit)

      const res = await client.get(`/maintenance?${params.toString()}`)
      if (res.data.data) {
        setLogs(res.data.data)
        setPagination({ page: res.data.page, totalPages: res.data.totalPages, total: res.data.total })
      } else {
        setLogs(res.data)
        setPagination(null)
      }
    } catch (err) {
      console.error('Failed to fetch maintenance logs:', err)
    } finally {
      setLoading(false)
    }
  }, [search, filters, page, limit])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const openConfirm = (item, action) => {
    setConfirmDialog({ isOpen: true, item, action })
  }

  const getConfirmMessage = () => {
    const { item, action } = confirmDialog
    if (!item) return ''
    switch (action) {
      case 'delete':
        return `Are you sure you want to delete maintenance record #${item.id}? This action cannot be undone.`
      case 'close':
        return `Close maintenance record #${item.id}? This will set the vehicle back to available.`
      default:
        return ''
    }
  }

  const handleConfirm = async () => {
    const { item, action } = confirmDialog
    try {
      if (action === 'delete') {
        await client.delete(`/maintenance/${item.id}`)
      } else if (action === 'close') {
        await client.post(`/maintenance/${item.id}/close`)
      }
      setConfirmDialog({ isOpen: false, item: null, action: null })
      fetchLogs()
      const labels = { delete: 'deleted', close: 'closed' }
      showToast('success', `Maintenance record ${labels[action]} successfully`)
    } catch (err) {
      showToast('error', err.response?.data?.error || `Failed to ${action} record`)
    }
  }

  const handleEdit = (log) => {
    setEditLog(log)
    setShowForm(true)
  }

  const handleFormClose = () => {
    setShowForm(false)
    setEditLog(null)
  }

  const handleFormSave = () => {
    handleFormClose()
    fetchLogs()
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
        <h1>Maintenance</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={16} />
          New Record
        </button>
      </div>

      <div className="page-toolbar">
        <SearchBar value={search} onChange={handleSearchChange} placeholder="Search maintenance..." />
        <FilterPanel
          filters={[
            { key: 'status', label: 'Status', options: STATUS_OPTIONS },
          ]}
          values={filters}
          onChange={handleFilterChange}
        />
      </div>

      {loading ? (
        <Spinner message="Loading maintenance..." />
      ) : (
        <DataTable
          columns={COLUMNS}
          data={logs}
          pagination={pagination}
          onPageChange={(p) => setPage(p)}
          actions={(row) => (
            <>
              {row.status === 'open' && (
                <>
                  <button className="btn btn-success btn-sm" onClick={() => openConfirm(row, 'close')} title="Close">
                    <CheckCircle size={14} />
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)} title="Edit">
                    <Edit size={14} />
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => openConfirm(row, 'delete')} title="Delete">
                    <Trash2 size={14} />
                  </button>
                </>
              )}
            </>
          )}
        />
      )}

      {showForm && (
        <MaintenanceForm
          log={editLog}
          onClose={handleFormClose}
          onSave={handleFormSave}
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

export default MaintenanceList
