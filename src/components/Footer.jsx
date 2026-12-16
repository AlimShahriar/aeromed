import { Link } from 'react-router-dom'

function Footer() {
  return (
    <footer className="site-footer">
      <div className="section-shell footer-main footer-minimal">
        <div className="footer-brand">
          <Link to="/" className="brand-lockup footer-brand-lockup">
            <span className="brand-wordmark">
              Aero<span>Med</span>
            </span>
          </Link>
        </div>

        <nav className="footer-column" aria-label="Explore AeroMed">
          <h3>Explore</h3>
          <Link to="/medicines">Medicines</Link>
          <Link to="/about">About AeroMed</Link>
        </nav>

        <nav className="footer-column" aria-label="Account and information">
          <h3>Account</h3>
          <Link to="/login">Sign in</Link>
          <Link to="/orders">Order history</Link>
          <Link to="/profile">Profile</Link>
        </nav>
      </div>

      <div className="section-shell footer-bottom">
        <p>© {new Date().getFullYear()} AeroMed</p>
        <p>AeroMed is not a licensed pharmacy.</p>
      </div>
    </footer>
  )
}

export default Footer
