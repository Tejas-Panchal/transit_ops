import { useState, useCallback } from 'react'
import client from '../api/client'
import ConfirmDialog from '../components/Common/ConfirmDialog'

export function useDeleteConfirm(endpoint, { itemName = 'item', refetch, showToast }) {
  const [dialog, setDialog] = useState({ isOpen: false, item: null })

  const openDelete = useCallback((item) => {
    setDialog({ isOpen: true, item })
  }, [])

  const close = useCallback(() => {
    setDialog({ isOpen: false, item: null })
  }, [])

  const confirm = useCallback(async () => {
    try {
      await client.delete(`${endpoint}/${dialog.item.id}`)
      close()
      refetch()
      showToast('success', `${itemName} deleted successfully`)
    } catch (err) {
      showToast('error', err.response?.data?.error || `Failed to delete ${itemName}`)
    }
  }, [dialog.item, endpoint, itemName, refetch, showToast, close])

  return {
    openDelete,
    ConfirmElement: (
      <ConfirmDialog
        isOpen={dialog.isOpen}
        onClose={close}
        onConfirm={confirm}
        title={`Delete ${itemName}`}
        message={`Are you sure you want to delete ${itemName} "${dialog.item?.name || dialog.item?.registration_number || ''}"? This action cannot be undone.`}
        confirmLabel="Delete"
        confirmVariant="danger"
      />
    ),
  }
}
