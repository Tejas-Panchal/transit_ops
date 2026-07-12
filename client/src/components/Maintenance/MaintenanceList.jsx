import { useState, useEffect, useCallback } from 'react'
import { Plus, Edit, Trash2, CheckCircle } from 'lucide-react'
import client from '../../api/client'
import DataTable from '../Common/DataTable'
import SearchBar from '../Common/SearchBar'
import FilterPanel from '../Common/FilterPanel'
import StatusBadge from '../Common/StatusBadge'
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

function MaintenanceList() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ status: '' })
  const [showForm, setShowForm] = useState(false)
  const [editLog, setEditLog] = useState(null)

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (filters.status) params.set('status', filters.status)

      const res = await client.get(`/maintenance?${params.toString()}`)
      setLogs(res.data)
    } catch (err) {
      console.error('Failed to fetch maintenance logs:', err)
    } finally {
      setLoading(false)
    }
  }, [search, filters])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const handleDelete = async (log) => {
    if (!window.confirm(`Delete maintenance record #${log.id}?`)) return
    try {
      await client.delete(`/maintenance/${log.id}`)
      fetchLogs()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete record')
    }
  }

  const handleEdit = (log) => {
    setEditLog(log)
    setShowForm(true)
  }

  const handleClose = async (log) => {
    if (!window.confirm(`Close maintenance record #${log.id}? This will set the vehicle back to available.`)) return
    try {
      await client.post(`/maintenance/${log.id}/close`)
      fetchLogs()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to close record')
    }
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
  }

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
        <SearchBar value={search} onChange={setSearch} placeholder="Search maintenance..." />
        <FilterPanel
          filters={[
            { key: 'status', label: 'Status', options: STATUS_OPTIONS },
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
          data={logs}
          actions={(row) => (
            <>
              {row.status === 'open' && (
                <>
                  <button className="btn btn-success btn-sm" onClick={() => handleClose(row)} title="Close">
                    <CheckCircle size={14} />
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)} title="Edit">
                    <Edit size={14} />
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(row)} title="Delete">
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
    </div>
  )
}

export default MaintenanceList
