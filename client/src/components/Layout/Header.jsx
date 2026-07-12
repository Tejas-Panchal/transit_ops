import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import { LogOut, User, Sun, Moon } from 'lucide-react'

function Header() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()

  return (
    <header className="header">
      <div className="header-right">
        <button onClick={toggleTheme} className="btn btn-ghost" title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <div className="header-user">
          <div className="user-avatar">
            <User size={18} />
          </div>
          <div className="header-user-info">
            <span className="header-user-name">{user?.name}</span>
            <span className="header-user-role">{user?.role?.replace('_', ' ')}</span>
          </div>
        </div>
        <button onClick={logout} className="btn btn-ghost" aria-label="Logout">
          <LogOut size={16} />
          Logout
        </button>
      </div>
    </header>
  )
}

export default Header
