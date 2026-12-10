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
  ShieldCheck,
  Boxes,
  ClipboardList,
  Settings,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'

const customerStats = [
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

  const isAdmin = user?.role === 'admin'

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initials = user?.name
    ?.split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'U'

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
          {isAdmin ? 'Administration' : 'Workspace'}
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

          {isAdmin ? (
            <>
              <Link
                to="/admin/inventory"
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition"
              >
                <Boxes size={19} />
                Manage Inventory
              </Link>

              <Link
                to="/admin/orders"
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition"
              >
                <ClipboardList size={19} />
                Manage Orders
              </Link>

              <div className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-500">
                <Settings size={19} />
                Settings
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-500">
                <Package size={19} />
                My Orders
              </div>

              <div className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-500">
                <MapPin size={19} />
                Track Delivery
              </div>

              <div className="flex items-center gap-3 px-4 py-3 rounded-lg text-slate-500">
                <User size={19} />
                My Profile
              </div>
            </>
          )}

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
            <p className="text-sm text-slate-500">
              {isAdmin ? 'Administration Portal' : 'Customer Portal'}
            </p>
            <h1 className="text-xl font-bold text-slate-900">
              Dashboard
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-slate-900">
                {user?.name || 'User'}
              </p>
              <p className="text-xs text-slate-500">
                {isAdmin ? 'Administrator' : 'Customer Account'}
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
              Welcome back, {user?.name?.split(' ')[0] || 'User'}!
            </h2>

            <p className="text-slate-500">
              {isAdmin
                ? 'Manage AeroMed operations, medicine inventory and customer orders.'
                : 'Manage your medicine orders and monitor your deliveries.'}
            </p>
          </div>

          {isAdmin ? (
            <>
              {/* Admin Overview */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-6 mb-8 flex items-center gap-4">
                <div className="bg-blue-100 text-blue-700 p-3 rounded-xl">
                  <ShieldCheck size={28} />
                </div>

                <div>
                  <h3 className="font-bold text-slate-900">
                    Administrator Access
                  </h3>
                  <p className="text-sm text-slate-600">
                    You have administrative permissions for AeroMed.
                  </p>
                </div>
              </div>

              {/* Admin Actions */}
              <h3 className="text-lg font-bold text-slate-900 mb-4">
                Management
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-10">

                <Link
                  to="/admin/inventory"
                  className="bg-blue-600 text-white rounded-xl p-6 flex items-center justify-between hover:bg-blue-700 transition"
                >
                  <div>
                    <Boxes size={27} className="mb-4" />
                    <h4 className="text-lg font-bold mb-1">
                      Manage Inventory
                    </h4>
                    <p className="text-sm text-blue-100">
                      Set medicine prices and stock quantities.
                    </p>
                  </div>
                  <ArrowUpRight size={25} />
                </Link>

                <div className="bg-white border border-slate-200 rounded-xl p-6 flex items-center justify-between">
                  <div>
                    <ClipboardList size={27} className="text-blue-600 mb-4" />
                    <h4 className="text-lg font-bold mb-1 text-slate-900">
                      Manage Orders
                    </h4>
                    <p className="text-sm text-slate-500">
                      Review and process customer orders.
                    </p>
                  </div>
                  <ArrowUpRight size={25} className="text-slate-400" />
                </div>

              </div>
            </>
          ) : (
            <>
              {/* Customer Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
                {customerStats.map((stat) => {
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

              {/* Customer Quick Actions */}
              <div className="mb-10">
                <h3 className="text-lg font-bold text-slate-900 mb-4">
                  Quick Actions
                </h3>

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
              </div>

              {/* Recent Orders */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-6 border-b border-slate-200">
                  <h3 className="text-lg font-bold text-slate-900">
                    Recent Orders
                  </h3>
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
            </>
          )}

        </div>
      </main>
    </div>
  )
}

export default Dashboard