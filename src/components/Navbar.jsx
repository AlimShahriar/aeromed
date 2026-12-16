import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Menu,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { user, sessionWarning } = useAuth()
  const { cartCount } = useCart()

  return (
    <header className="site-header">
      <nav className="main-nav" aria-label="Main navigation">
        <Link to="/" className="brand-lockup" aria-label="AeroMed home">
          <span className="brand-wordmark">
            Aero<span>Med</span>
          </span>
        </Link>

        <div className="desktop-nav-links">
          <Link to="/medicines">Medicines</Link>
          <Link to="/about">About</Link>
        </div>

        <div className="nav-actions">
          <Link
            to={user ? '/dashboard' : '/login'}
            className="nav-account"
            aria-label={user ? 'Open account' : 'Sign in'}
          >
            <UserRound size={18} />
            <span>{user ? 'Account' : 'Sign in'}</span>
          </Link>
          <Link
            to="/cart"
            className="nav-cart"
            aria-label={`Cart, ${cartCount} items`}
          >
            <ShoppingBag size={19} />
            <span className="cart-label">Cart</span>
            <span className="cart-count">{cartCount}</span>
          </Link>
          <button
            type="button"
            className="mobile-menu-toggle"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </nav>

      {sessionWarning && (
        <p className="nav-session-warning" role="status">
          {sessionWarning}
        </p>
      )}

      {menuOpen && (
        <div className="mobile-nav-panel" id="mobile-navigation">
          <Link to="/medicines" onClick={() => setMenuOpen(false)}>
            Medicines
          </Link>
          <Link to="/register" onClick={() => setMenuOpen(false)}>
            Create an account
          </Link>
          <Link to="/about" onClick={() => setMenuOpen(false)}>
            About AeroMed
          </Link>
        </div>
      )}
    </header>
  )
}

export default Navbar
