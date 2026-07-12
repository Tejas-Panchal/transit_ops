import { NavLink } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', roles: ['fleet_manager', 'driver', 'safety_officer', 'financial_analyst'] },
  { to: '/vehicles', label: 'Vehicles', roles: ['fleet_manager'] },
  { to: '/drivers', label: 'Drivers', roles: ['fleet_manager', 'safety_officer'] },
  { to: '/trips', label: 'Trips', roles: ['fleet_manager', 'driver'] },
  { to: '/maintenance', label: 'Maintenance', roles: ['fleet_manager'] },
  { to: '/fuel-logs', label: 'Fuel Logs', roles: ['financial_analyst'] },
  { to: '/expenses', label: 'Expenses', roles: ['financial_analyst'] },
  { to: '/reports', label: 'Reports', roles: ['financial_analyst'] },
]

function Sidebar() {
  const { user } = useAuth()

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <h1 className="sidebar-logo">TransitOps</h1>
      </div>
      <nav className="sidebar-nav">
        {navItems
          .filter(item => item.roles.includes(user?.role))
          .map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
      </nav>
    </aside>
  )
}

export default Sidebar
