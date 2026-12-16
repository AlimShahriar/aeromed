
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Plane, ArrowLeft, Mail, Lock } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { loginUser } from '../services/authService'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { setAuth } = useAuth()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (event) => {
    event.preventDefault()

    setLoading(true)
    setError('')

    const formData = new FormData(event.currentTarget)

    const credentials = {
      email: formData.get('email'),
      password: formData.get('password'),
    }

    try {
      const data = await loginUser(credentials)

      // Store authentication data
      setAuth(data)

      const returnLocation = location.state?.from
      const returnPath = returnLocation?.pathname
      const destination =
        typeof returnPath === 'string' &&
        returnPath.startsWith('/') &&
        !returnPath.startsWith('//')
          ? `${returnPath}${returnLocation.search || ''}${returnLocation.hash || ''}`
          : '/dashboard'
      navigate(destination, { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page min-h-screen bg-slate-50 flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">

        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600 mb-8"
        >
          <ArrowLeft size={16} />
          Back to homepage
        </Link>

        <div className="auth-card bg-white border border-slate-200 rounded-2xl p-8 shadow-sm">

          <div className="flex items-center gap-2 mb-8">
            <div className="bg-blue-600 text-white p-2 rounded-lg">
              <Plane size={22} />
            </div>
            <span className="text-2xl font-bold text-slate-900">
              Aero<span className="text-blue-600">Med</span>
            </span>
          </div>

          <h1 className="text-3xl font-bold text-slate-900 mb-2">
            Welcome back
          </h1>

          <p className="text-slate-500 mb-8">
            Sign in to continue to your AeroMed account and saved cart.
          </p>

          <form onSubmit={handleLogin} className="space-y-5">

            <div>
              <label htmlFor="login-email" className="block text-sm font-semibold text-slate-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  id="login-email"
                  placeholder="you@example.com"
                  className="w-full border border-slate-200 rounded-lg py-3 pl-10 pr-4 outline-none focus:border-blue-500"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  id="login-password"
                  placeholder="Enter your password"
                  className="w-full border border-slate-200 rounded-lg py-3 pl-10 pr-4 outline-none focus:border-blue-500"
                  required
                />
              </div>
            </div>

            {error && (
              <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white font-semibold py-3 rounded-lg hover:bg-blue-700 transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing In...' : 'Sign In'}
            </button>

          </form>

          <p className="text-sm text-right mt-4">
            <Link to="/forgot-password" className="font-semibold text-blue-600 hover:text-blue-700">
              Forgot password?
            </Link>
          </p>

          <p className="text-sm text-center text-slate-500 mt-8">
            Don't have an account?{' '}
            <Link to="/register" state={location.state} className="font-semibold text-blue-600 hover:text-blue-700">
              Create one
            </Link>
          </p>

        </div>
      </div>
    </div>
  )
}

export default Login
