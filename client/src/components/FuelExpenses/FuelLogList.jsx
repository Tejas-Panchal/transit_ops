import { useState, useEffect, useCallback } from 'react'
import { Plus, Edit, Trash2 } from 'lucide-react'
import client from '../../api/client'
import DataTable from '../Common/DataTable'
import SearchBar from '../Common/SearchBar'
import ConfirmDialog from '../Common/ConfirmDialog'
import Spinner from '../Common/Spinner'
import { useToast } from '../../contexts/ToastContext'
import FuelLogForm from './FuelLogForm'

const COLUMNS = [
  { key: 'id', label: '#', render: (val) => `#${val}` },
  { key: 'vehicle_name', label: 'Vehicle', render: (val, row) => val || row.vehicle_registration },
  { key: 'liters', label: 'Liters', render: (val) => `${val} L` },
  { key: 'cost_per_liter', label: 'Cost/L', render: (val) => `₹${val}` },
  { key: 'total_cost', label: 'Total', render: (val) => `₹${val?.toLocaleString()}` },
  { key: 'date', label: 'Date', render: (val) => val ? new Date(val).toLocaleDateString('en-IN') : '—' },
  { key: 'trip_ref', label: 'Trip', render: (val) => val ? `#${val}` : '—' },
]

function FuelLogList() {
  const { showToast } = useToast()
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [pagination, setPagination] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [editLog, setEditLog] = useState(null)
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, item: null })

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      params.set('page', page)
      params.set('limit', limit)

      const res = await client.get(`/fuel-logs?${params.toString()}`)
      if (res.data.data) {
        setLogs(res.data.data)
        setPagination({ page: res.data.page, totalPages: res.data.totalPages, total: res.data.total })
      } else {
        setLogs(res.data)
        setPagination(null)
      }
    } catch (err) {
      console.error('Failed to fetch fuel logs:', err)
    } finally {
      setLoading(false)
    }
  }, [search, page, limit])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const handleDelete = (log) => {
    setConfirmDialog({ isOpen: true, item: log })
  }

  const handleConfirmDelete = async () => {
    try {
      await client.delete(`/fuel-logs/${confirmDialog.item.id}`)
      setConfirmDialog({ isOpen: false, item: null })
      fetchLogs()
      showToast('success', 'Fuel log deleted successfully')
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Failed to delete fuel log')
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

  const handleSearchChange = (val) => {
    setSearch(val)
    setPage(1)
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Fuel Logs</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={16} />
          Add Fuel Log
        </button>
      </div>

      <div className="page-toolbar">
        <SearchBar value={search} onChange={handleSearchChange} placeholder="Search fuel logs..." />
      </div>

      {loading ? (
        <Spinner message="Loading fuel logs..." />
      ) : (
        <DataTable
          columns={COLUMNS}
          data={logs}
          pagination={pagination}
          onPageChange={(p) => setPage(p)}
          actions={(row) => (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)} title="Edit">
                <Edit size={14} />
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)} title="Delete">
                <Trash2 size={14} />
              </button>
            </>
          )}
        />
      )}

      {showForm && (
        <FuelLogForm
          log={editLog}
          onClose={handleFormClose}
          onSave={handleFormSave}
        />
      )}

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, item: null })}
        onConfirm={handleConfirmDelete}
        title="Delete Fuel Log"
        message={`Are you sure you want to delete fuel log #${confirmDialog.item?.id}? This action cannot be undone.`}
        confirmLabel="Delete"
        confirmVariant="danger"
      />
    </div>
  )
}

export default FuelLogList
