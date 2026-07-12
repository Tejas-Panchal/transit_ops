import { useState, useCallback } from 'react'
import ConfirmDialog from '../components/Common/ConfirmDialog'

export function useUnsavedChanges(hasChanges) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingClose, setPendingClose] = useState(null)

  const requestClose = useCallback((onClose) => {
    if (hasChanges) {
      setPendingClose(() => onClose)
      setConfirmOpen(true)
    } else {
      onClose()
    }
  }, [hasChanges])

  const handleConfirm = useCallback(() => {
    setConfirmOpen(false)
    if (pendingClose) {
      pendingClose()
      setPendingClose(null)
    }
  }, [pendingClose])

  const handleCancel = useCallback(() => {
    setConfirmOpen(false)
    setPendingClose(null)
  }, [])

  return { requestClose, ConfirmElement: confirmOpen ? (
    <ConfirmDialog
      isOpen={true}
      onClose={handleCancel}
      onConfirm={handleConfirm}
      title="Unsaved Changes"
      message="You have unsaved changes. Discard them?"
      confirmLabel="Discard"
      confirmVariant="danger"
    />
  ) : null }
}
