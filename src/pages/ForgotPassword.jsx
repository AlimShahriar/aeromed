import { useState } from 'react'
import { Link } from 'react-router-dom'
import { requestPasswordReset } from '../services/authService'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const result = await requestPasswordReset(email)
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
        <Link to="/login" className="text-sm font-semibold text-emerald-800 underline">Back to sign in</Link>
        <h1 className="mt-6 text-2xl font-bold text-slate-900">Reset your password</h1>
        <p className="mt-2 text-sm text-slate-600">
          Enter your account email. If it matches an account, we’ll send reset instructions.
        </p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-slate-800" htmlFor="reset-email">
            Email address
          </label>
          <input
            id="reset-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full border border-slate-300 px-3 py-2"
          />
          {message && <p className="text-sm text-emerald-800" role="status">{message}</p>}
          {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-950 px-4 py-3 font-semibold text-white disabled:opacity-60"
          >
            {loading ? 'Requesting…' : 'Send reset instructions'}
          </button>
        </form>
      </section>
    </main>
  )
}

export default ForgotPassword
