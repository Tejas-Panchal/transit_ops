import { useState } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { LayoutDashboard, Truck, Users, Map, Wrench, Fuel, Receipt, BarChart3, PanelLeftClose, PanelLeftOpen } from 'lucide-react'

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
  const [isOpen, setIsOpen] = useState(true)
  const { user } = useAuth()

  return (
    <aside className={`sidebar ${isOpen ? '' : 'collapsed'}`}>
      <div className="sidebar-brand">
        <button onClick={() => setIsOpen(!isOpen)} className="sidebar-toggle" aria-label={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}>
          {isOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
        </button>
        {isOpen && <h1 className="sidebar-logo">TransitOps</h1>}
      </div>
      <nav className="sidebar-nav">
        {navItems
          .filter(item => item.roles.includes(user?.role))
          .map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              title={!isOpen ? item.label : undefined}
            >
              <item.icon size={18} />
              {isOpen && <span>{item.label}</span>}
            </NavLink>
          ))}
      </nav>
    </aside>
  )
}

export default Sidebar
