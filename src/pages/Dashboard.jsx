
import { Link, useNavigate } from 'react-router-dom'
import {
  Plane,
  LayoutDashboard,
  Pill,
  Package,
  MapPin,
  User,
  LogOut,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  Truck,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'

const stats = [
  {
    label: 'Total Orders',
    value: '12',
    icon: Package,
    color: 'bg-blue-50 text-blue-600',
  },
  {
    label: 'Active Deliveries',
    value: '1',
    icon: Truck,
    color: 'bg-amber-50 text-amber-600',
  },
  {
    label: 'Completed',
    value: '11',
    icon: CheckCircle2,
    color: 'bg-emerald-50 text-emerald-600',
  },
]

function Dashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initials = user?.name
    ?.split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'C'

  return (
    <div className="min-h-screen bg-slate-50 flex">

      {/* Sidebar */}
      <aside className="hidden md:flex w-64 bg-slate-950 text-slate-300 flex-col p-5">

        <Link to="/" className="flex items-center gap-2 mb-12">
          <div className="bg-blue-600 text-white p-2 rounded-lg">
            <Plane size={22} />
          </div>
          <span className="text-2xl font-bold text-white">
            Aero<span className="text-blue-500">Med</span>
          </span>
        </Link>

        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-4">
          Workspace
        </p>

        <nav className="space-y-2">
          <Link
            to="/dashboard"
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-blue-600 text-white"
          >
            <LayoutDashboard size={19} />
            Dashboard
          </Link>

          <Link
            to="/medicines"
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition"
          >
            <Pill size={19} />
            Medicines
          </Link>

          <a
            href="#"
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition"
          >
            <Package size={19} />
            My Orders
          </a>

          <a
            href="#"
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition"
          >
            <MapPin size={19} />
            Track Delivery
          </a>

          <a
            href="#"
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition"
          >
            <User size={19} />
            My Profile
          </a>
        </nav>

        <div className="mt-auto">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition text-left"
          >
            <LogOut size={19} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">

        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-6 md:px-10">
          <div>
            <p className="text-sm text-slate-500">Customer Portal</p>
            <h1 className="text-xl font-bold text-slate-900">
              Dashboard
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-900">
                {user?.name || 'Customer'}
              </p>
              <p className="text-xs text-slate-500">
                Customer Account
              </p>
            </div>

            <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              {initials}
            </div>
          </div>
        </header>

        <div className="p-6 md:p-10 max-w-7xl mx-auto">

          {/* Welcome */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              Welcome back, {user?.name?.split(' ')[0] || 'Customer'}!
            </h2>
            <p className="text-slate-500">
              Manage your medicine orders and monitor your deliveries.
            </p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
            {stats.map((stat) => {
              const Icon = stat.icon

              return (
                <div
                  key={stat.label}
                  className="bg-white border border-slate-200 rounded-xl p-6"
                >
                  <div className="flex items-center justify-between mb-5">
                    <p className="text-sm text-slate-500">
                      {stat.label}
                    </p>
                    <div className={`p-2.5 rounded-lg ${stat.color}`}>
                      <Icon size={20} />
                    </div>
                  </div>

                  <p className="text-3xl font-bold text-slate-900">
                    {stat.value}
                  </p>
                </div>
              )
            })}
          </div>

          {/* Quick Actions */}
          <div className="mb-10">
            <h3 className="text-lg font-bold text-slate-900 mb-4">
              Quick Actions
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

              <Link
                to="/medicines"
                className="bg-blue-600 text-white rounded-xl p-6 flex items-center justify-between hover:bg-blue-700 transition"
              >
                <div>
                  <Pill size={25} className="mb-4" />
                  <h4 className="text-lg font-bold mb-1">
                    Browse Medicines
                  </h4>
                  <p className="text-sm text-blue-100">
                    Find the medicines you need.
                  </p>
                </div>
                <ArrowUpRight size={25} />
              </Link>

              <div className="bg-white border border-slate-200 rounded-xl p-6 flex items-center justify-between">
                <div>
                  <MapPin size={25} className="text-blue-600 mb-4" />
                  <h4 className="text-lg font-bold text-slate-900 mb-1">
                    Track Your Delivery
                  </h4>
                  <p className="text-sm text-slate-500">
                    Monitor your active delivery.
                  </p>
                </div>
                <ArrowUpRight size={25} className="text-slate-400" />
              </div>

            </div>
          </div>

          {/* Recent Orders */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Recent Orders
              </h3>
              <button className="text-sm font-semibold text-blue-600">
                View All
              </button>
            </div>

            <div className="p-10 text-center">
              <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
                <Clock size={25} className="text-slate-400" />
              </div>

              <h4 className="font-semibold text-slate-900 mb-2">
                No orders yet
              </h4>

              <p className="text-sm text-slate-500">
                Your medicine orders will appear here.
              </p>
            </div>
          </div>

        </div>
      </main>
    </div>
  )
}

export default Dashboard
