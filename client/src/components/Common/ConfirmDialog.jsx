import Modal from './Modal'

function ConfirmDialog({ isOpen, onClose, onConfirm, title, message, confirmLabel = 'Confirm', confirmVariant, cancelLabel = 'Cancel' }) {
  const btnClass = confirmVariant === 'danger' ? 'btn btn-danger' : confirmVariant === 'success' ? 'btn btn-success' : 'btn btn-primary'

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <p className="confirm-message">{message}</p>
      <div className="confirm-actions">
        <button className="btn btn-secondary" onClick={onClose}>
          {cancelLabel}
        </button>
        <button className={btnClass} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}

export default ConfirmDialog
