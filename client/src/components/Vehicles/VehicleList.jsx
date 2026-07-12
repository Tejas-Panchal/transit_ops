import { useState, useEffect, useCallback } from 'react'
import { Plus, Edit, Trash2 } from 'lucide-react'
import client from '../../api/client'
import DataTable from '../Common/DataTable'
import SearchBar from '../Common/SearchBar'
import FilterPanel from '../Common/FilterPanel'
import StatusBadge from '../Common/StatusBadge'
import Spinner from '../Common/Spinner'
import { useToast } from '../../contexts/ToastContext'
import { useDeleteConfirm } from '../../hooks/useDeleteConfirm'
import VehicleForm from './VehicleForm'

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

const COLUMNS = [
  { key: 'registration_number', label: 'Reg. Number' },
  { key: 'name', label: 'Name' },
  { key: 'type', label: 'Type', render: (val) => val?.charAt(0).toUpperCase() + val?.slice(1) },
  { key: 'max_load_capacity', label: 'Max Load (kg)', render: (val) => `${val?.toLocaleString()} kg` },
  { key: 'odometer', label: 'Odometer', render: (val) => `${val?.toLocaleString()} km` },
  { key: 'acquisition_cost', label: 'Cost', render: (val) => `₹${val?.toLocaleString()}` },
  { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} /> },
]

function VehicleList() {
  const { showToast } = useToast()
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ type: '', status: '', region: '' })
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [pagination, setPagination] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [editVehicle, setEditVehicle] = useState(null)

  const fetchVehicles = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (filters.type) params.set('type', filters.type)
      if (filters.status) params.set('status', filters.status)
      if (filters.region) params.set('region', filters.region)
      params.set('page', page)
      params.set('limit', limit)

      const res = await client.get(`/vehicles?${params.toString()}`)
      if (res.data.data) {
        setVehicles(res.data.data)
        setPagination({ page: res.data.page, totalPages: res.data.totalPages, total: res.data.total })
      } else {
        setVehicles(res.data)
        setPagination(null)
      }
    } catch (err) {
      console.error('Failed to fetch vehicles:', err)
    } finally {
      setLoading(false)
    }
  }, [search, filters, page, limit])

  useEffect(() => {
    fetchVehicles()
  }, [fetchVehicles])

  const handleEdit = (vehicle) => {
    setEditVehicle(vehicle)
    setShowForm(true)
  }

  const handleFormClose = () => {
    setShowForm(false)
    setEditVehicle(null)
  }

  const handleFormSave = () => {
    handleFormClose()
    fetchVehicles()
  }

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }))
    setPage(1)
  }

  const handleSearchChange = (val) => {
    setSearch(val)
    setPage(1)
  }

  const { openDelete, ConfirmElement } = useDeleteConfirm('/vehicles', { itemName: 'Vehicle', refetch: fetchVehicles, showToast })

  return (
    <div className="page">
      <div className="page-header">
        <h1>Vehicles</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          <Plus size={16} />
          Add Vehicle
        </button>
      </div>

      <div className="page-toolbar">
        <SearchBar value={search} onChange={handleSearchChange} placeholder="Search vehicles..." />
        <FilterPanel
          filters={[
            { key: 'type', label: 'Type', options: VEHICLE_TYPES },
            { key: 'status', label: 'Status', options: STATUS_OPTIONS },
          ]}
          values={filters}
          onChange={handleFilterChange}
        />
      </div>

      {loading ? (
        <Spinner message="Loading vehicles..." />
      ) : (
        <DataTable
          columns={COLUMNS}
          data={vehicles}
          pagination={pagination}
          onPageChange={(p) => setPage(p)}
          actions={(row) => (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(row)}>
                <Edit size={14} />
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => openDelete(row)}>
                <Trash2 size={14} />
              </button>
            </>
          )}
        />
      )}

      {showForm && (
        <VehicleForm
          vehicle={editVehicle}
          onClose={handleFormClose}
          onSave={handleFormSave}
        />
      )}

      {ConfirmElement}
    </div>
  )
}

export default VehicleList
