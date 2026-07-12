import { useAuth } from '../../contexts/AuthContext'
import { LogOut, User } from 'lucide-react'

function Header() {
  const { user, logout } = useAuth()

  return (
    <header className="header">
      <div className="header-right">
        <div className="header-user">
          <div className="user-avatar">
            <User size={18} />
          </div>
          <div className="header-user-info">
            <span className="header-user-name">{user?.name}</span>
            <span className="header-user-role">{user?.role?.replace('_', ' ')}</span>
          </div>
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
