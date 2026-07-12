import { Plus } from 'lucide-react'

function TripList() {
  return (
    <div className="page">
      <div className="page-header">
        <h1>Trips</h1>
        <button className="btn btn-primary">
          <Plus size={16} />
          New Trip
        </button>
      </div>
      <p>Coming soon...</p>
    </div>
  )
}

export default TripList
