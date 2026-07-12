import { Plus } from 'lucide-react'

function VehicleList() {
  return (
    <div className="page">
      <div className="page-header">
        <h1>Vehicles</h1>
        <button className="btn btn-primary">
          <Plus size={16} />
          Add Vehicle
        </button>
      </div>
      <p>Coming soon...</p>
    </div>
  )
}

export default VehicleList
