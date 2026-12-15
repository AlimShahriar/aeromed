import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  Calendar,
  Loader2,
  MapPin,
  Package,
} from 'lucide-react'

import { getMyOrderById } from '../services/orderService'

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

function formatDateTime(dateString) {
  if (!dateString) return '—'
  return new Date(dateString).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function OrderDetails() {
  const { id } = useParams()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let cancelled = false

    const fetchOrder = async () => {
      try {
        const data = await getMyOrderById(id)
        if (!cancelled) {
          setOrder(data.order || null)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load order details.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    fetchOrder()

    return () => {
      cancelled = true
    }
  }, [id, retry])

  const handleRetry = () => {
    setLoading(true)
    setError('')
    setRetry((current) => current + 1)
  }

  const badgeClass =
    STATUS_BADGE_CLASSES[order?.orderStatus] ||
    'bg-slate-100 text-slate-700 border-slate-200'

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link
            to="/orders"
            className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600"
          >
            <ArrowLeft size={18} />
            Back to My Orders
          </Link>

          <Link
            to="/dashboard"
            className="text-sm font-semibold text-slate-600 hover:text-blue-600"
          >
            Dashboard
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10">
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500">
            <Loader2 size={28} className="animate-spin mx-auto mb-3 text-blue-600" />
            Loading order details...
          </div>
        ) : error || !order ? (
          <div className="bg-white border border-red-200 rounded-2xl p-10 text-center">
            <AlertCircle size={32} className="mx-auto text-red-500 mb-3" />
            <h1 className="text-lg font-bold text-slate-900 mb-1">
              Unable to display order
            </h1>
            <p className="text-sm text-slate-500 mb-5">
              {error || 'Order not found.'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleRetry}
                className="bg-blue-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 transition"
              >
                Retry
              </button>
              <Link
                to="/orders"
                className="border border-slate-200 text-slate-700 px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-slate-50 transition"
              >
                My Orders
              </Link>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Package size={22} />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                    Order Details
                  </p>
                  <h1 className="text-2xl font-bold text-slate-900">
                    {order.orderNumber}
                  </h1>
                </div>
              </div>

              <span
                className={`self-start sm:self-auto text-xs font-semibold capitalize px-3.5 py-1.5 rounded-full border ${badgeClass}`}
              >
                {order.orderStatus}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-5 text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar size={17} className="text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-slate-500">Placed On</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {formatDateTime(order.createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Banknote size={17} className="text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-slate-500">Payment</p>
                  <p className="font-semibold text-slate-900 mt-0.5 capitalize">
                    {order.paymentMethod?.replaceAll('_', ' ') || 'Cash on Delivery'}{' '}
                    ({order.paymentStatus})
                  </p>
                </div>
              </div>

              <div className="sm:col-span-2 flex items-start gap-2.5">
                <MapPin size={17} className="text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-slate-500">Delivery Address</p>
                  <p className="font-medium text-slate-900 mt-0.5">
                    {order.deliveryAddress}
                  </p>
                </div>
              </div>

              {order.notes && (
                <div className="sm:col-span-2 pt-2 border-t border-slate-200">
                  <p className="text-slate-500">Order Notes</p>
                  <p className="text-slate-800 mt-0.5">{order.notes}</p>
                </div>
              )}
            </div>

            <div>
              <h2 className="text-base font-bold text-slate-900 mb-3">
                Medicines ({(order.items || []).length})
              </h2>

              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                {(order.items || []).map((item) => (
                  <div
                    key={item._id || item.id || item.medicineId}
                    className="p-4 flex items-center justify-between gap-4 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.genericName}
                        {item.strength ? ` · ${item.strength}` : ''}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {item.quantity} × {formatCurrency(item.unitPrice)}
                      </p>
                    </div>

                    <p className="font-bold text-slate-900">
                      {formatCurrency(item.subtotal)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(order.subtotal)}</span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>Delivery fee</span>
                <span>{formatCurrency(order.deliveryFee)}</span>
              </div>

              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-100">
                <span>Total</span>
                <span className="text-blue-600">
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default OrderDetails
