import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plane } from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { acceptAdminInvitation } from '../services/adminService'

function readInvitationToken() {
  return new URLSearchParams(window.location.hash.slice(1)).get('token') || ''
}

function AcceptAdminInvitation() {
  const [token] = useState(readInvitationToken)
  const [details, setDetails] = useState({
  name: '',
  phone: '',
  address: '',
  password: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { setAuth } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${window.location.search}`
  )
  }, [])

  const change = (field, value) => {
    setDetails((current) => ({ ...current, [field]: value }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const result = await acceptAdminInvitation({ token, ...details })
      setAuth(result)
      navigate('/admin', { replace: true })
    } catch (requestError) {
      setError(requestError.message || 'Unable to accept this invitation.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="invitation-page">
      <header className="invitation-brand">
        <Link to="/" className="admin-brand">
          <span className="admin-brand-mark"><Plane size={19} /></span>
          <span>Aero<span className="admin-brand-accent">Med</span></span>
        </Link>
      </header>
      <section className="invitation-card">
        <p className="admin-eyebrow">Administrator access</p>
        <h1>Accept your invitation</h1>
        <p>
          This one-time link verifies the invited email address. If you already
          have an AeroMed account, the invitation will add administrator access
          to it. New administrators should complete the account fields below.
        </p>

        {error && <div className="admin-notice error" role="alert">{error}</div>}
        {!token && (
          <div className="admin-notice error" role="alert">
            This invitation link is missing its token. Open the complete link from the invitation email.
          </div>
        )}

        <form className="admin-form invitation-form" onSubmit={submit}>
          <label>
            Full name <span>(new account only)</span>
            <input
              autoComplete="name"
              maxLength={120}
              value={details.name}
              onChange={(event) => change('name', event.target.value)}
            />
          </label>
          <label>
            Phone <span>(new account only)</span>
            <input
              type="tel"
              autoComplete="tel"
              maxLength={40}
              value={details.phone}
              onChange={(event) => change('phone', event.target.value)}
            />
          </label>
          <label>
            Address <span>(new account only)</span>
            <textarea
              autoComplete="street-address"
              maxLength={500}
              value={details.address}
              onChange={(event) => change('address', event.target.value)}
            />
          </label>
          <label>
            Password <span>(new account only; at least 8 characters)</span>
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              value={details.password}
              onChange={(event) => change('password', event.target.value)}
            />
          </label>
          <button type="submit" className="admin-button" disabled={!token || loading}>
            {loading ? 'Accepting…' : 'Accept invitation'}
          </button>
        </form>
      </section>
    </main>
  )
}

export default AcceptAdminInvitation
