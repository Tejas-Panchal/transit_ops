import { useState, useCallback } from 'react'
import client from '../api/client'

export function useFormSubmit(apiPath, { showToast, onSuccess, isUpdate = false, itemId = null }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = useCallback(async (formData) => {
    setError('')
    setLoading(true)
    try {
      if (isUpdate && itemId) {
        await client.put(`${apiPath}/${itemId}`, formData)
      } else {
        await client.post(apiPath, formData)
      }
      onSuccess?.()
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to save'
      setError(msg)
      showToast?.('error', msg)
    } finally {
      setLoading(false)
    }
  }, [apiPath, isUpdate, itemId, onSuccess, showToast])

  return { submit, loading, error, setError }
}
