import { Inbox } from 'lucide-react'

function EmptyState({ icon: Icon = Inbox, title = 'No data found', description }) {
  return (
    <div className="empty-state">
      <Icon size={48} className="empty-state-icon" />
      <h3 className="empty-state-title">{title}</h3>
      {description && <p className="empty-state-description">{description}</p>}
    </div>
  )
}

export default EmptyState
