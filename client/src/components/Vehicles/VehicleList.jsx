import { useState, useEffect, useCallback } from 'react'
import { Plus, Edit, Trash2 } from 'lucide-react'
import client from '../../api/client'
import DataTable from '../Common/DataTable'
import SearchBar from '../Common/SearchBar'
import FilterPanel from '../Common/FilterPanel'
import StatusBadge from '../Common/StatusBadge'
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
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({ type: '', status: '', region: '' })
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

      const res = await client.get(`/vehicles?${params.toString()}`)
      setVehicles(res.data)
    } catch (err) {
      console.error('Failed to fetch vehicles:', err)
    } finally {
      setLoading(false)
    }
  }, [search, filters])

  useEffect(() => {
    fetchVehicles()
  }, [fetchVehicles])

  const handleDelete = async (vehicle) => {
    if (!window.confirm(`Delete vehicle ${vehicle.registration_number}?`)) return
    try {
      await client.delete(`/vehicles/${vehicle.id}`)
      fetchVehicles()
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete vehicle')
    }
  }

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
  }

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
        <SearchBar value={search} onChange={setSearch} placeholder="Search vehicles..." />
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
        <div className="loading">Loading...</div>
      ) : (
        <DataTable
          columns={COLUMNS}
          data={vehicles}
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
        <VehicleForm
          vehicle={editVehicle}
          onClose={handleFormClose}
          onSave={handleFormSave}
        />
      )}
    </div>
  )
}

export default VehicleList
