import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Boxes,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Plane,
  Users,
  X,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import '../admin.css'

const navigation = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/inventory', label: 'Medicines', icon: Boxes },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/team', label: 'Administrators', icon: Users },
]

function NavigationLinks({ onNavigate }) {
  return navigation.map(({ to, label, icon: Icon, end }) => (
    <NavLink
      key={to}
      to={to}
      end={end}
      onClick={onNavigate}
      className={({ isActive }) =>
        `admin-nav-link${isActive ? ' is-active' : ''}`
      }
    >
      <Icon size={18} aria-hidden="true" />
      <span>{label}</span>
    </NavLink>
  ))
}

function AdminLayout({ title, subtitle, children }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, logout, sessionWarning } = useAuth()
  const navigate = useNavigate()

  const signOut = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand" aria-label="AeroMed home">
          <span className="admin-brand-mark"><Plane size={19} /></span>
          <span>Aero<span className="admin-brand-accent">Med</span></span>
        </Link>
        <p className="admin-sidebar-label">Operations</p>
        <nav className="admin-sidebar-nav" aria-label="Administration">
          <NavigationLinks />
        </nav>
        <div className="admin-sidebar-user">
          <span className="admin-user-name">{user?.name}</span>
          <span>{user?.role === 'super_admin' ? 'Super Admin' : 'Administrator'}</span>
          <button type="button" className="admin-signout" onClick={signOut}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-mobile-header">
          <Link to="/" className="admin-brand" aria-label="AeroMed home">
            <span className="admin-brand-mark"><Plane size={18} /></span>
            <span>Aero<span className="admin-brand-accent">Med</span></span>
          </Link>
          <button
            type="button"
            className="admin-menu-toggle"
            aria-label={menuOpen ? 'Close administration menu' : 'Open administration menu'}
            aria-expanded={menuOpen}
            aria-controls="admin-mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </header>

        {menuOpen && (
          <nav
            id="admin-mobile-navigation"
            className="admin-mobile-navigation"
            aria-label="Administration"
          >
            <NavigationLinks onNavigate={() => setMenuOpen(false)} />
            <button type="button" className="admin-nav-link" onClick={signOut}>
              <LogOut size={18} />
              <span>Sign out</span>
            </button>
          </nav>
        )}

        <main className="admin-content">
          {sessionWarning && (
            <p className="admin-session-warning" role="status">
              {sessionWarning}
            </p>
          )}
          <div className="admin-page-heading">
            <div>
              <p className="admin-eyebrow">AeroMed operations</p>
              <h1>{title}</h1>
              {subtitle && <p className="admin-page-subtitle">{subtitle}</p>}
            </div>
            <div className="admin-identity">
              <span>{user?.role === 'super_admin' ? 'SUPER ADMIN' : 'ADMIN'}</span>
              <strong>{user?.name}</strong>
            </div>
          </div>
          {children}
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
