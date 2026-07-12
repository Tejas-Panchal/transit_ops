import { Plus } from 'lucide-react'

function DriverList() {
  return (
    <div className="page">
      <div className="page-header">
        <h1>Drivers</h1>
        <button className="btn btn-primary">
          <Plus size={16} />
          Add Driver
        </button>
      </div>
      <p>Coming soon...</p>
    </div>
  )
}

export default DriverList
