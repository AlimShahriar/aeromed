import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, ShieldPlus, UserMinus } from 'lucide-react'

import AdminLayout from '../components/AdminLayout'
import { useAuth } from '../context/AuthContext'
import {
  createAdminInvitation,
  getAdminTeam,
  removeAdministrator,
  revokeAdminInvitation,
  updateAdministratorRole,
} from '../services/adminService'

function formatDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function statusClass(status) {
  if (status === 'pending') return 'admin-status warn'
  if (status === 'revoked' || status === 'expired') return 'admin-status muted'
  return 'admin-status'
}

function AdminTeam() {
  const { user } = useAuth()
  const isSuperAdmin = user?.role === 'super_admin'
  const [team, setTeam] = useState({ administrators: [], invitations: [] })
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadTeam = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setTeam(await getAdminTeam())
    } catch (requestError) {
      setError(requestError.message || 'Unable to load administrator records.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(loadTeam, 0)
    return () => clearTimeout(timer)
  }, [loadTeam])

  const invite = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const result = await createAdminInvitation(email)
      setEmail('')
      setMessage(result.message || 'Invitation email sent.')
      await loadTeam()
    } catch (requestError) {
      setError(requestError.message || 'Unable to send the invitation.')
    } finally {
      setSaving(false)
    }
  }

  const changeRole = async (administrator, role) => {
    if (role === administrator.role) return
    const action = role === 'super_admin'
      ? 'promote this administrator to Super Admin'
      : role === 'admin'
        ? 'demote this Super Admin to Admin'
        : 'remove administrator access from this account'
    if (!window.confirm(`Are you sure you want to ${action} for ${administrator.name}?`)) {
      return
    }

    setSaving(true)
    setError('')
    setMessage('')
    try {
      if (role === 'customer') {
        await removeAdministrator(administrator.id)
      } else {
        await updateAdministratorRole(administrator.id, role)
      }
      setMessage('Administrator role updated.')
      await loadTeam()
    } catch (requestError) {
      setError(requestError.message || 'Unable to update this role.')
    } finally {
      setSaving(false)
    }
  }

  const revoke = async (invitation) => {
    if (!window.confirm(`Revoke the pending invitation for ${invitation.email}?`)) return

    setSaving(true)
    setError('')
    setMessage('')
    try {
      await revokeAdminInvitation(invitation.id)
      setMessage('Invitation revoked.')
      await loadTeam()
    } catch (requestError) {
      setError(requestError.message || 'Unable to revoke this invitation.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminLayout
      title="Administrator access"
      subtitle="Review trusted administrators and track invitation acceptance."
    >
      {error && <div className="admin-notice error" role="alert">{error}</div>}
      {message && <div className="admin-notice" role="status">{message}</div>}

      <div className="admin-toolbar">
        <p className="admin-page-subtitle">
          Only Super Admins can invite, promote, demote, or remove administrators.
        </p>
        <button
          type="button"
          className="admin-button secondary"
          onClick={loadTeam}
          disabled={loading}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {isSuperAdmin && (
        <section className="admin-panel admin-team-invite">
          <div className="admin-panel-heading">
            <div>
              <p className="admin-eyebrow">Super Admin action</p>
              <h2>Invite an administrator</h2>
            </div>
            <ShieldPlus size={21} aria-hidden="true" />
          </div>
          <form className="admin-panel-body admin-invite-form" onSubmit={invite}>
            <label>
              Administrator email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
              />
            </label>
            <button type="submit" className="admin-button" disabled={saving}>
              {saving ? 'Sending…' : 'Send invitation'}
            </button>
          </form>
          <p className="admin-team-note">
            Invitations are emailed with a single-use link that expires after 48 hours.
          </p>
        </section>
      )}

      <section className="admin-panel admin-team-panel">
        <div className="admin-panel-heading">
          <h2>Administrators</h2>
          <span className="admin-stat-note">
            {team.administrators.length} administrator records
          </span>
        </div>
        {loading ? (
          <p className="admin-empty">Loading administrator records…</p>
        ) : team.administrators.length === 0 ? (
          <p className="admin-empty">No administrator records are available.</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Administrator</th>
                  <th>Role</th>
                  <th>Email verified</th>
                  <th>Account created</th>
                  {isSuperAdmin && <th>Access controls</th>}
                </tr>
              </thead>
              <tbody>
                {team.administrators.map((administrator) => (
                  <tr key={administrator.id}>
                    <td>
                      <strong>{administrator.name}</strong>
                      <br />
                      <span className="admin-stat-note">{administrator.email}</span>
                    </td>
                    <td><span className="admin-status">{administrator.role.replace('_', ' ')}</span></td>
                    <td>{administrator.emailVerifiedAt ? 'Verified' : 'Not verified'}</td>
                    <td>{formatDate(administrator.createdAt)}</td>
                    {isSuperAdmin && (
                      <td>
                        <div className="admin-team-controls">
                          <select
                            aria-label={`Change role for ${administrator.name}`}
                            value={administrator.role}
                            disabled={saving}
                            onChange={(event) => changeRole(administrator, event.target.value)}
                          >
                            {administrator.role === 'admin' && (
                              <option value="admin">Admin</option>
                            )}
                            {administrator.role === 'super_admin' && (
                              <option value="super_admin">Super Admin</option>
                            )}
                            <option value={administrator.role === 'super_admin' ? 'admin' : 'super_admin'}>
                              {administrator.role === 'super_admin' ? 'Admin' : 'Super Admin'}
                            </option>
                            <option value="customer">Remove access</option>
                          </select>
                          <button
                            type="button"
                            className="admin-icon-button"
                            disabled={saving}
                            onClick={() => changeRole(administrator, 'customer')}
                            aria-label={`Remove administrator access from ${administrator.name}`}
                          >
                            <UserMinus size={16} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-panel admin-team-panel">
        <div className="admin-panel-heading">
          <h2>Invitation history</h2>
          <span className="admin-stat-note">
            {team.invitations.length} recorded invitations
          </span>
        </div>
        {loading ? (
          <p className="admin-empty">Loading invitation history…</p>
        ) : team.invitations.length === 0 ? (
          <p className="admin-empty">No administrator invitations have been sent.</p>
        ) : (
          <div className="admin-invitation-list">
            {team.invitations.map((invitation) => (
              <article className="admin-invitation-row" key={invitation.id}>
                <div>
                  <strong>{invitation.email}</strong>
                  <p>
                    Invited by {invitation.invitedBy?.name || 'Administrator'} · Sent {formatDate(invitation.createdAt)}
                  </p>
                  {invitation.acceptedAt && (
                    <p>Accepted {formatDate(invitation.acceptedAt)}</p>
                  )}
                  {invitation.status === 'pending' && (
                    <p>Expires {formatDate(invitation.expiresAt)}</p>
                  )}
                </div>
                <div className="admin-invitation-actions">
                  <span className={statusClass(invitation.status)}>{invitation.status}</span>
                  {isSuperAdmin && invitation.status === 'pending' && (
                    <button
                      type="button"
                      className="admin-button secondary"
                      disabled={saving}
                      onClick={() => revoke(invitation)}
                    >
                      Revoke
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </AdminLayout>
  )
}

export default AdminTeam
