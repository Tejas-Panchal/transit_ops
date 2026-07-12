function KPICard({ title, value, icon, color }) {
  return (
    <div className={`kpi-card ${color ? `kpi-${color}` : ''}`}>
      <div className="kpi-icon">{icon}</div>
      <div className="kpi-content">
        <div className="kpi-value">{value}</div>
        <div className="kpi-title">{title}</div>
      </div>
    </div>
  )
}

export default KPICard
