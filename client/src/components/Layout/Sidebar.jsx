import { NavLink } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { LayoutDashboard, Truck, Users, Map, Wrench, Fuel, Receipt, BarChart3 } from 'lucide-react'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'fleet_manager', 'driver', 'safety_officer', 'financial_analyst'] },
  { to: '/vehicles', label: 'Vehicles', icon: Truck, roles: ['admin', 'fleet_manager'] },
  { to: '/drivers', label: 'Drivers', icon: Users, roles: ['admin', 'fleet_manager', 'safety_officer'] },
  { to: '/trips', label: 'Trips', icon: Map, roles: ['admin', 'fleet_manager', 'driver'] },
  { to: '/maintenance', label: 'Maintenance', icon: Wrench, roles: ['admin', 'fleet_manager'] },
  { to: '/fuel-logs', label: 'Fuel Logs', icon: Fuel, roles: ['admin', 'financial_analyst'] },
  { to: '/expenses', label: 'Expenses', icon: Receipt, roles: ['admin', 'financial_analyst'] },
  { to: '/reports', label: 'Reports', icon: BarChart3, roles: ['admin', 'financial_analyst'] },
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
              <item.icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
      </nav>
    </aside>
  )
}

export default Sidebar
