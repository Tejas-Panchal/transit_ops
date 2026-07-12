import { Plus } from 'lucide-react'

function MaintenanceList() {
  return (
    <div className="page">
      <div className="page-header">
        <h1>Maintenance</h1>
        <button className="btn btn-primary">
          <Plus size={16} />
          New Record
        </button>
      </div>
      <p>Coming soon...</p>
    </div>
  )
}

export default MaintenanceList
