import { useState, useEffect, useCallback } from 'react'
import { Plus, Edit, Trash2 } from 'lucide-react'
import client from '../../api/client'
import DataTable from '../Common/DataTable'
import SearchBar from '../Common/SearchBar'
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
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editLog, setEditLog] = useState(null)

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)

      const res = await client.get(`/fuel-logs?${params.toString()}`)
      setLogs(res.data)
    } catch (err) {
      console.error('Failed to fetch fuel logs:', err)
    } finally {
      setLoading(false)
    }
  }, [search])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const handleDelete = async (log) => {
    if (!window.confirm(`Delete fuel log #${log.id}?`)) return
    try {
      await client.delete(`/fuel-logs/${log.id}`)
      fetchLogs()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete fuel log')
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
        <SearchBar value={search} onChange={setSearch} placeholder="Search fuel logs..." />
      </div>

      {loading ? (
        <div className="loading">Loading...</div>
      ) : (
        <DataTable
          columns={COLUMNS}
          data={logs}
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
    </div>
  )
}

export default FuelLogList
