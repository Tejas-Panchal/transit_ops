function StatusBadge({ status }) {
  const colorMap = {
    available: 'success',
    on_trip: 'info',
    in_shop: 'warning',
    retired: 'error',
    draft: 'warning',
    dispatched: 'info',
    completed: 'success',
    cancelled: 'error',
    open: 'warning',
    closed: 'success',
    off_duty: 'secondary',
    suspended: 'error',
  }

  const label = status?.replace(/_/g, ' ') || 'Unknown'
  const color = colorMap[status] || 'secondary'

  return (
    <span className={`status-badge status-${color}`}>
      {label}
    </span>
  )
}

export default StatusBadge
