import { useState } from 'react'
import Modal from '../Common/Modal'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'

function TripCompleteForm({ onClose, onComplete }) {
  const [actualDistance, setActualDistance] = useState('')
  const [fuelConsumed, setFuelConsumed] = useState('')
  const [errors, setErrors] = useState({})

  const isDirty = actualDistance !== '' || fuelConsumed !== ''
  const { requestClose, ConfirmElement } = useUnsavedChanges(isDirty)

  const validate = () => {
    const errs = {}
    if (!actualDistance || Number(actualDistance) <= 0) {
      errs.actualDistance = 'Must be greater than 0'
    }
    if (!fuelConsumed || Number(fuelConsumed) <= 0) {
      errs.fuelConsumed = 'Must be greater than 0'
    }
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validate()) return
    onComplete({
      actual_distance: parseFloat(actualDistance),
      fuel_consumed: parseFloat(fuelConsumed),
    })
  }

  return (
    <Modal isOpen={true} onClose={() => requestClose(onClose)} title="Complete Trip">
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="actualDistance">Actual Distance (km)</label>
          <input
            id="actualDistance"
            type="number"
            step="0.1"
            min="0"
            value={actualDistance}
            onChange={(e) => setActualDistance(e.target.value)}
            placeholder="e.g. 98"
            autoFocus
          />
          {errors.actualDistance && <span className="form-error">{errors.actualDistance}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="fuelConsumed">Fuel Consumed (liters)</label>
          <input
            id="fuelConsumed"
            type="number"
            step="0.1"
            min="0"
            value={fuelConsumed}
            onChange={(e) => setFuelConsumed(e.target.value)}
            placeholder="e.g. 12"
          />
          {errors.fuelConsumed && <span className="form-error">{errors.fuelConsumed}</span>}
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-secondary" onClick={() => requestClose(onClose)}>
            Cancel
          </button>
          <button type="submit" className="btn btn-success">
            Complete Trip
          </button>
        </div>
      </form>
      {ConfirmElement}
    </Modal>
  )
}

export default TripCompleteForm
