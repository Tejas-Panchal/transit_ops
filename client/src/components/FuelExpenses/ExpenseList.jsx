import { useState, useEffect, useCallback } from 'react'
import { Plus, Edit, Trash2 } from 'lucide-react'
import client from '../../api/client'
import DataTable from '../Common/DataTable'
import SearchBar from '../Common/SearchBar'
import FilterPanel from '../Common/FilterPanel'
import ExpenseForm from './ExpenseForm'

const EXPENSE_TYPES = [
  { value: 'toll', label: 'Toll' },
  { value: 'parking', label: 'Parking' },
  { value: 'fine', label: 'Fine' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'other', label: 'Other' },
]

const COLUMNS = [
  { key: 'id', label: '#', render: (val) => `#${val}` },
  { key: 'vehicle_name', label: 'Vehicle', render: (val, row) => val || row.vehicle_registration },
  {
    key: 'type',
    label: 'Type',
    render: (val) => {
      const colorMap = { toll: 'info', parking: 'warning', fine: 'error', maintenance: 'secondary', other: 'secondary' }
      return <span className={`status-badge status-${colorMap[val] || 'secondary'}`}>{val?.charAt(0).toUpperCase() + val?.slice(1)}</span>
    }
  },
  { key: 'amount', label: 'Amount', render: (val) => `₹${val?.toLocaleString()}` },
  { key: 'date', label: 'Date', render: (val) => val ? new Date(val).toLocaleDateString('en-IN') : '—' },
  { key: 'description', label: 'Description', render: (val) => val || '—' },
  { key: 'trip_ref', label: 'Trip', render: (val) => val ? `#${val}` : '—' },
]

function ExpenseList() {
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ type: '' })
  const [showForm, setShowForm] = useState(false)
  const [editExpense, setEditExpense] = useState(null)

  const fetchExpenses = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (filters.type) params.set('type', filters.type)

      const res = await client.get(`/expenses?${params.toString()}`)
      setExpenses(res.data)
    } catch (err) {
      console.error('Failed to fetch expenses:', err)
    } finally {
      setLoading(false)
    }
  }, [search, filters])

  useEffect(() => {
    fetchExpenses()
  }, [fetchExpenses])

  const handleDelete = async (expense) => {
    if (!window.confirm(`Delete expense #${expense.id}?`)) return
    try {
      await client.delete(`/expenses/${expense.id}`)
      fetchExpenses()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete expense')
    }
  }

  const handleEdit = (expense) => {
    setEditExpense(expense)
    setShowForm(true)
  }

  const handleFormClose = () => {
    setShowForm(false)
    setEditExpense(null)
  }

  const handleFormSave = () => {
    handleFormClose()
    fetchExpenses()
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1>Expenses</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={16} />
          Add Expense
        </button>
      </div>

      <div className="page-toolbar">
        <SearchBar value={search} onChange={setSearch} placeholder="Search expenses..." />
        <FilterPanel
          filters={[
            { key: 'type', label: 'Type', options: EXPENSE_TYPES },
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
          data={expenses}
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
        <ExpenseForm
          expense={editExpense}
          onClose={handleFormClose}
          onSave={handleFormSave}
        />
      )}
    </div>
  )
}

export default ExpenseList
