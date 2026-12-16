import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { resetPassword } from '../services/authService'

function ResetPassword() {
  const location = useLocation()
  const token = new URLSearchParams(location.search).get('token') || ''
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const result = await resetPassword(token, password)
      setMessage(result.message)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-stone-50 px-5 py-16">
      <section className="mx-auto max-w-md border border-slate-200 bg-white p-8">
        <h1 className="text-2xl font-bold text-slate-900">Choose a new password</h1>
        {!token ? (
          <p className="mt-4 text-red-700" role="alert">This reset link is missing its token.</p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block text-sm font-medium text-slate-800" htmlFor="new-password">
              New password
            </label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="w-full border border-slate-300 px-3 py-2"
            />
            {message && <p className="text-sm text-emerald-800" role="status">{message}</p>}
            {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-950 px-4 py-3 font-semibold text-white disabled:opacity-60"
            >
              {loading ? 'Saving…' : 'Reset password'}
            </button>
          </form>
        )}
        {message && (
          <Link to="/login" className="mt-5 inline-block font-semibold text-emerald-800 underline">
            Sign in
          </Link>
        )}
      </section>
    </main>
  )
}

export default ResetPassword
