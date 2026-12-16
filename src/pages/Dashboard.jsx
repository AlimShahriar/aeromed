import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  Plane,
  LayoutDashboard,
  Pill,
  Package,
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
  ShoppingCart,
  AlertCircle,
  Loader2,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { getMyOrders } from '../services/orderService'

const ACTIVE_ORDER_STATUSES = new Set([
  'pending',
  'confirmed',
  'preparing',
  'dispatched',
])

const STATUS_BADGE_CLASSES = {
  pending: 'bg-amber-50 text-amber-700',
  confirmed: 'bg-blue-50 text-blue-700',
  preparing: 'bg-indigo-50 text-indigo-700',
  dispatched: 'bg-purple-50 text-purple-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-red-50 text-red-700',
}

function formatCurrency(value) {
  return `৳${Number(value || 0).toFixed(2)}`
}

function Dashboard() {
  const { user, logout, sessionWarning } = useAuth()
  const navigate = useNavigate()

  const isAdmin = ['admin', 'super_admin'].includes(user?.role)

  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(!isAdmin)
  const [ordersError, setOrdersError] = useState('')
  const [ordersRetry, setOrdersRetry] = useState(0)

  useEffect(() => {
    if (isAdmin) {
      return
    }

    let cancelled = false

    const fetchOrders = async () => {
      try {
        const data = await getMyOrders()
        if (!cancelled) {
          setOrders(data.orders || [])
          setOrdersError('')
        }
      } catch (err) {
        if (!cancelled) {
          setOrdersError(err.message || 'Unable to load your orders.')
        }
      } finally {
        if (!cancelled) {
          setOrdersLoading(false)
        }
      }
    }

    fetchOrders()

    return () => {
      cancelled = true
    }
  }, [isAdmin, ordersRetry])

  const handleRetryOrders = () => {
    setOrdersLoading(true)
    setOrdersError('')
    setOrdersRetry((current) => current + 1)
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initials =
    user?.name
      ?.split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'U'

  const totalOrdersCount = orders.length
  const activeDeliveriesCount = orders.filter((order) =>
    ACTIVE_ORDER_STATUSES.has(order.orderStatus)
  ).length
  const completedOrdersCount = orders.filter(
    (order) => order.orderStatus === 'delivered'
  ).length

  const customerStats = [
    {
      label: 'Total Orders',
      value: ordersLoading ? '—' : String(totalOrdersCount),
      icon: Package,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Active Deliveries',
      value: ordersLoading ? '—' : String(activeDeliveriesCount),
      icon: Truck,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Completed',
      value: ordersLoading ? '—' : String(completedOrdersCount),
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-600',
    },
  ]

  const recentOrders = orders.slice(0, 5)

  if (isAdmin) {
    return <Navigate to="/admin" replace />
  }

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
              <Link
                to="/orders"
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition"
              >
                <Package size={19} />
                My Orders
              </Link>

              <Link
                to="/cart"
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition"
              >
                <ShoppingCart size={19} />
                Cart
              </Link>

              <Link
                to="/profile"
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-slate-800 transition"
              >
                <User size={19} />
                My Profile
              </Link>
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
            <h1 className="text-xl font-bold text-slate-900">Dashboard</h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/profile"
              className="flex items-center gap-3 hover:opacity-85 transition"
            >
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
            </Link>
          </div>
        </header>

        <div className="p-6 md:p-10 max-w-7xl mx-auto">
          {sessionWarning && (
            <p className="cart-storage-warning" role="status">
              {sessionWarning}
            </p>
          )}
          {!isAdmin && (!user?.emailVerified || !user?.phoneVerified) && (
            <div className="mb-6 border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
              Verify your email and Bangladesh mobile number before placing an order.{' '}
              <Link to="/profile" className="font-semibold underline">
                Complete verification
              </Link>
            </div>
          )}
          {/* Welcome */}
          <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">
                Welcome back, {user?.name?.split(' ')[0] || 'User'}!
              </h2>

              <p className="text-slate-500">
                {isAdmin
                  ? 'Manage AeroMed operations, medicine inventory and customer orders.'
                  : 'Manage your medicine orders and monitor your deliveries.'}
              </p>
            </div>

            {!isAdmin && (
              <nav className="customer-mobile-actions" aria-label="Account actions">
                <Link to="/orders">Orders</Link>
                <Link to="/cart">Cart</Link>
                <Link to="/profile">Profile</Link>
                <button type="button" onClick={handleLogout}>Sign out</button>
              </nav>
            )}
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

                <Link
                  to="/admin/orders"
                  className="bg-white border border-slate-200 rounded-xl p-6 flex items-center justify-between hover:border-blue-300 transition"
                >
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
                </Link>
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
                        <p className="text-sm text-slate-500">{stat.label}</p>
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

                  <Link
                    to="/orders"
                    className="bg-white border border-slate-200 rounded-xl p-6 flex items-center justify-between hover:border-blue-300 transition"
                  >
                    <div>
                      <Package size={25} className="text-blue-600 mb-4" />
                      <h4 className="text-lg font-bold mb-1 text-slate-900">
                        My Orders
                      </h4>
                      <p className="text-sm text-slate-500">
                        View order history and delivery status.
                      </p>
                    </div>
                    <ArrowUpRight size={25} className="text-slate-400" />
                  </Link>
                </div>
              </div>

              {/* Recent Orders */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">
                    Recent Orders
                  </h3>
                  {orders.length > 0 && (
                    <Link
                      to="/orders"
                      className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      View all
                    </Link>
                  )}
                </div>

                {ordersLoading ? (
                  <div className="p-10 text-center text-slate-500">
                    <Loader2
                      size={24}
                      className="animate-spin mx-auto mb-3 text-blue-600"
                    />
                    Loading recent orders...
                  </div>
                ) : ordersError ? (
                  <div className="p-10 text-center">
                    <AlertCircle
                      size={25}
                      className="mx-auto text-red-500 mb-3"
                    />
                    <p className="font-semibold text-slate-900 mb-1">
                      Unable to load orders
                    </p>
                    <p className="text-sm text-slate-500 mb-4">{ordersError}</p>
                    <button
                      type="button"
                      onClick={handleRetryOrders}
                      className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      Try again
                    </button>
                  </div>
                ) : recentOrders.length === 0 ? (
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
                ) : (
                  <div className="divide-y divide-slate-200">
                    {recentOrders.map((order) => {
                      const orderId = order._id || order.id
                      const badgeClass =
                        STATUS_BADGE_CLASSES[order.orderStatus] ||
                        'bg-slate-100 text-slate-700'

                      return (
                        <Link
                          key={orderId}
                          to={`/orders/${orderId}`}
                          className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">
                              {order.orderNumber}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {order.createdAt
                                ? new Date(order.createdAt).toLocaleDateString()
                                : '—'}{' '}
                              · {(order.items || []).length}{' '}
                              {(order.items || []).length === 1
                                ? 'item'
                                : 'items'}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <span
                              className={`text-xs font-semibold capitalize px-3 py-1 rounded-full ${badgeClass}`}
                            >
                              {order.orderStatus}
                            </span>
                            <span className="font-bold text-slate-900">
                              {formatCurrency(order.totalAmount)}
                            </span>
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  )
}

export default Dashboard
