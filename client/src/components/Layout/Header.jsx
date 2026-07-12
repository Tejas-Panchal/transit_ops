import { useAuth } from '../../contexts/AuthContext'
import { LogOut } from 'lucide-react'

function Header() {
  const { user, logout } = useAuth()

  return (
    <header className="header">
      <div className="header-right">
        <div className="header-user">
          <span className="header-user-name">{user?.name}</span>
          <span className="header-user-role">{user?.role?.replace('_', ' ')}</span>
        </div>
        <button onClick={logout} className="btn btn-ghost">
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </header>
  )
}

export default Header
