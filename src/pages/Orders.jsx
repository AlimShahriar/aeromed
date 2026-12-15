import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Loader2,
  Package,
  Pill,
  ShoppingCart,
} from 'lucide-react'

import { getMyOrders } from '../services/orderService'

const STATUS_BADGE_CLASSES = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  preparing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  dispatched: 'bg-purple-50 text-purple-700 border-purple-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
}

function formatCurrency(value) {
  return `৳${Number(value || 0).toFixed(2)}`
}

function formatDate(dateString) {
  if (!dateString) return '—'
  return new Date(dateString).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let cancelled = false

    const fetchOrders = async () => {
      try {
        const data = await getMyOrders()
        if (!cancelled) {
          setOrders(data.orders || [])
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load your orders.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchOrders()

    return () => {
      cancelled = true
    }
  }, [retry])

  const handleRetry = () => {
    setLoading(true)
    setError('')
    setRetry((current) => current + 1)
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600"
          >
            <ArrowLeft size={18} />
            Dashboard
          </Link>

          <div className="flex items-center gap-5 text-sm font-semibold">
            <Link to="/medicines" className="text-slate-600 hover:text-blue-600">
              Medicines
            </Link>
            <Link
              to="/cart"
              className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700"
            >
              <ShoppingCart size={18} />
              Cart
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10">
        <div className="mb-8">
          <p className="text-sm font-bold tracking-widest text-blue-600 uppercase mb-2">
            Customer Account
          </p>
          <h1 className="text-3xl font-bold text-slate-900">My Orders</h1>
          <p className="text-slate-500 mt-1">
            Track your medicine orders and view full order details.
          </p>
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500">
            <Loader2 size={28} className="animate-spin mx-auto mb-3 text-blue-600" />
            Loading your orders...
          </div>
        ) : error ? (
          <div className="bg-white border border-red-200 rounded-2xl p-10 text-center">
            <AlertCircle size={32} className="mx-auto text-red-500 mb-3" />
            <p className="font-semibold text-slate-900 mb-1">
              Unable to load orders
            </p>
            <p className="text-sm text-slate-500 mb-5">{error}</p>
            <button
              type="button"
              onClick={handleRetry}
              className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 transition"
            >
              Try again
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4">
              <Clock size={26} className="text-slate-400" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-2">
              No orders yet
            </h2>
            <p className="text-sm text-slate-500 mb-6">
              When you place an order, it will appear here with live status updates.
            </p>
            <Link
              to="/medicines"
              className="inline-flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 transition"
            >
              <Pill size={17} />
              Browse Medicines
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const orderId = order._id || order.id
              const badgeClass =
                STATUS_BADGE_CLASSES[order.orderStatus] ||
                'bg-slate-100 text-slate-700 border-slate-200'
              const itemCount = (order.items || []).reduce(
                (sum, item) => sum + Number(item.quantity || 0),
                0
              )

              return (
                <div
                  key={orderId}
                  className="bg-white border border-slate-200 rounded-2xl p-6 hover:border-blue-200 transition"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <Package size={20} />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Placed on {formatDate(order.createdAt)} · {itemCount}{' '}
                          {itemCount === 1 ? 'unit' : 'units'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`text-xs font-semibold capitalize px-3 py-1 rounded-full border ${badgeClass}`}
                      >
                        {order.orderStatus}
                      </span>
                      <span className="text-lg font-bold text-slate-900">
                        {formatCurrency(order.totalAmount)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm">
                    <p className="text-slate-600 truncate">
                      <span className="text-slate-400">Deliver to: </span>
                      {order.deliveryAddress}
                    </p>

                    <Link
                      to={`/orders/${orderId}`}
                      className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:text-blue-700 shrink-0"
                    >
                      View details
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}

export default Orders
