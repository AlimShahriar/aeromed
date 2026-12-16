
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Plane,
  ArrowLeft,
  User,
  Mail,
  Lock,
  Phone,
  MapPin,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { registerUser } from '../services/authService'

function Register() {
  const { setAuth } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleRegister = async (event) => {
    event.preventDefault()

    setLoading(true)
    setError('')

    const formData = new FormData(event.currentTarget)
    const enteredPhone = String(formData.get('phone') || '').trim()
    const phoneDigits = enteredPhone.replace(/\D/g, '')
    const normalizedPhone = phoneDigits.startsWith('880')
      ? `+${phoneDigits}`
      : phoneDigits.startsWith('0')
        ? `+880${phoneDigits.slice(1)}`
        : `+880${phoneDigits}`

    const userData = {
      name: formData.get('name'),
      email: formData.get('email'),
      phone: normalizedPhone,
      address: formData.get('address'),
      password: formData.get('password'),
    }

    try {
      const data = await registerUser(userData)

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
      <div className="w-full max-w-lg">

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
            Create your account
          </h1>

          <p className="text-slate-500 mb-8">
            Create an account to save your cart and manage medicine orders.
          </p>

          <form onSubmit={handleRegister} className="space-y-5">

            <div>
              <label htmlFor="register-name" className="block text-sm font-semibold text-slate-700 mb-2">
                Full Name
              </label>
              <div className="relative">
                <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  name="name"
                  id="register-name"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  required
                  className="w-full border border-slate-200 rounded-lg py-3 pl-10 pr-4 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="register-email" className="block text-sm font-semibold text-slate-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  name="email"
                  id="register-email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  className="w-full border border-slate-200 rounded-lg py-3 pl-10 pr-4 outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="register-phone" className="block text-sm font-semibold text-slate-700 mb-2">
                Phone Number
              </label>
              <div className="relative">
                <Phone size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <span className="absolute left-10 top-1/2 -translate-y-1/2 text-sm text-slate-500 border-r border-slate-200 pr-2">
                  +880
                </span>
                <input
                  type="tel"
                  name="phone"
                  id="register-phone"
                  autoComplete="tel-national"
                  inputMode="numeric"
                  maxLength={14}
                  placeholder="1XXXXXXXXX"
                  required
                  className="w-full border border-slate-200 rounded-lg py-3 pl-[5.5rem] pr-4 outline-none focus:border-blue-500"
                />
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Enter a Bangladesh mobile number after +880.
              </p>
            </div>

            <div>
              <label htmlFor="register-address" className="block text-sm font-semibold text-slate-700 mb-2">
                Delivery Address
              </label>
              <div className="relative">
                <MapPin size={18} className="absolute left-3 top-4 text-slate-400" />
                <textarea
                  name="address"
                  id="register-address"
                  autoComplete="street-address"
                  rows="2"
                  placeholder="Enter your delivery address"
                  required
                  className="w-full border border-slate-200 rounded-lg py-3 pl-10 pr-4 outline-none focus:border-blue-500 resize-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="register-password" className="block text-sm font-semibold text-slate-700 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  name="password"
                  id="register-password"
                  autoComplete="new-password"
                  placeholder="Create a password"
                  required
                  minLength={8}
                  className="w-full border border-slate-200 rounded-lg py-3 pl-10 pr-4 outline-none focus:border-blue-500"
                />
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Use at least 8 characters.
              </p>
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
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>

          </form>

          <p className="text-sm text-center text-slate-500 mt-8">
            Already have an account?{' '}
            <Link to="/login" state={location.state} className="font-semibold text-blue-600 hover:text-blue-700">
              Sign in
            </Link>
          </p>

        </div>
      </div>
    </div>
  )
}

export default Register
