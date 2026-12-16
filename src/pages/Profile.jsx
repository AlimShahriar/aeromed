import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Mail,
  MapPin,
  Package,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import AccountVerification from '../components/AccountVerification'

function Profile() {
  const { user, loading, setAuth } = useAuth()
  const [verificationOpen, setVerificationOpen] = useState(false)

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600"
          >
            <ArrowLeft size={18} />
            Dashboard
          </Link>

          <Link
            to="/orders"
            className="flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            <Package size={17} />
            My Orders
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10">
        <div className="mb-8">
          <p className="text-sm font-bold tracking-widest text-blue-600 uppercase mb-2">
            Account Information
          </p>
          <h1 className="text-3xl font-bold text-slate-900">My Profile</h1>
          <p className="text-slate-500 mt-1">
            Your registered AeroMed account and default delivery details.
          </p>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500">
            Loading profile...
          </div>
        ) : !user ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500">
            Unable to load account details.
          </div>
        ) : (
          <>
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-4 pb-6 border-b border-slate-200">
              <div className="w-14 h-14 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xl font-bold shrink-0">
                {user.name
                  ?.split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase() || 'U'}
              </div>

              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {user.name}
                </h2>
                <p className="text-sm text-slate-500 capitalize">
                  {user.role || 'customer'} account
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
              <div className="flex items-start gap-3">
                <User size={18} className="text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-slate-500">Full Name</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {user.name || '—'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail size={18} className="text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-slate-500">Email Address</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {user.email || '—'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone size={18} className="text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-slate-500">Phone Number</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {user.phone || '—'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ShieldCheck
                  size={18}
                  className="text-slate-400 mt-0.5 shrink-0"
                />
                <div>
                  <p className="text-slate-500">Account Role</p>
                  <p className="font-semibold text-slate-900 mt-0.5 capitalize">
                    {user.role || 'customer'}
                  </p>
                </div>
              </div>

              <div className="sm:col-span-2 flex items-start gap-3 pt-2 border-t border-slate-100">
                <MapPin size={18} className="text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-slate-500">Default Delivery Address</p>
                  <p className="font-medium text-slate-900 mt-0.5">
                    {user.address || 'No default address saved.'}
                  </p>
                </div>
              </div>
            </div>
            </div>
            <div className="mt-6">
              <AccountVerification
                user={user}
                onUserUpdate={(updatedUser) => setAuth({ user: updatedUser })}
                isOpen={verificationOpen}
                onOpen={() => setVerificationOpen(true)}
                onClose={() => setVerificationOpen(false)}
              />
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default Profile
