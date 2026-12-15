import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Loader2,
  Mail,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react'

import {
  getAdminOrderById,
  getAdminOrders,
  updateAdminOrderStatus,
} from '../services/orderService'

const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'preparing',
  'dispatched',
  'delivered',
  'cancelled',
]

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

function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [statusDrafts, setStatusDrafts] = useState({})
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)

  const [expandedOrderId, setExpandedOrderId] = useState(null)
  const [selectedOrderDetail, setSelectedOrderDetail] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')

  useEffect(() => {
    let cancelled = false

    const timer = setTimeout(async () => {
      try {
        const data = await getAdminOrders(search, statusFilter)

        if (!cancelled) {
          const loadedOrders = data.orders || []
          setOrders(loadedOrders)

          const drafts = {}
          for (const order of loadedOrders) {
            const id = order._id || order.id
            drafts[id] = order.orderStatus
          }
          setStatusDrafts(drafts)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load customer orders.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }, 300)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [search, statusFilter, refreshTick])

  const triggerRefresh = () => {
    setLoading(true)
    setError('')
    setRefreshTick((current) => current + 1)
  }

  const handleToggleDetails = async (orderId) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null)
      setSelectedOrderDetail(null)
      setDetailError('')
      return
    }

    setExpandedOrderId(orderId)
    setSelectedOrderDetail(null)
    setDetailError('')
    setDetailLoading(true)

    try {
      const data = await getAdminOrderById(orderId)
      setSelectedOrderDetail(data.order || null)
    } catch (err) {
      setDetailError(err.message || 'Unable to load order details.')
    } finally {
      setDetailLoading(false)
    }
  }

  const handleSaveStatus = async (orderId) => {
    const nextStatus = statusDrafts[orderId]
    if (!nextStatus) return

    setSavingId(orderId)
    setError('')
    setMessage('')

    try {
      const data = await updateAdminOrderStatus(orderId, nextStatus)
      const updatedOrder = data.order

      setOrders((previous) =>
        previous.map((order) =>
          (order._id || order.id) === orderId ? updatedOrder : order
        )
      )

      if (
        selectedOrderDetail &&
        (selectedOrderDetail._id || selectedOrderDetail.id) === orderId
      ) {
        setSelectedOrderDetail(updatedOrder)
      }

      setMessage(
        `Order ${updatedOrder.orderNumber} updated to ${updatedOrder.orderStatus}.`
      )
    } catch (err) {
      setError(err.message || 'Unable to update order status.')
    } finally {
      setSavingId(null)
    }
  }

  const pendingCount = orders.filter(
    (order) => order.orderStatus === 'pending'
  ).length
  const activeCount = orders.filter((order) =>
    ['confirmed', 'preparing', 'dispatched'].includes(order.orderStatus)
  ).length

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-blue-400">
              <ShieldCheck size={19} />
              <span className="text-sm font-semibold">
                AeroMed Administration
              </span>
            </div>
            <h1 className="text-2xl font-bold mt-2">Manage Orders</h1>
            <p className="text-slate-400 text-sm mt-1">
              Review customer orders, inspect details, and update fulfillment
              status.
            </p>
          </div>

          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-sm text-slate-300 hover:text-white"
          >
            <ArrowLeft size={17} />
            Dashboard
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-sm text-slate-500">Matching orders</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {orders.length.toLocaleString()}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-sm text-slate-500">Pending review</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">
              {pendingCount}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-sm text-slate-500">In fulfillment</p>
            <p className="text-2xl font-bold text-blue-600 mt-1">
              {activeCount}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative md:col-span-2">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={19}
            />
            <input
              type="text"
              value={search}
              onChange={(event) => {
                setLoading(true)
                setSearch(event.target.value)
              }}
              placeholder="Search by order number, customer name, email, phone or address..."
              className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => {
              setLoading(true)
              setStatusFilter(event.target.value)
            }}
            aria-label="Filter orders by status"
            className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm bg-white text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 capitalize"
          >
            <option value="all">All statuses</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status} className="capitalize">
                {status}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-4 flex items-start gap-2 text-sm"
          >
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-4 mb-4 text-sm"
          >
            {message}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClipboardList size={19} className="text-blue-600" />
              <h2 className="font-semibold text-slate-900">Customer Orders</h2>
            </div>

            <button
              type="button"
              onClick={triggerRefresh}
              disabled={loading}
              className="flex items-center gap-2 text-sm text-slate-600 hover:text-blue-600 disabled:opacity-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-500">
              <Loader2
                size={24}
                className="animate-spin mx-auto mb-3 text-blue-600"
              />
              Loading customer orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              <Package size={30} className="mx-auto text-slate-300 mb-3" />
              <p className="font-semibold text-slate-700">No orders found</p>
              <p className="text-sm text-slate-500 mt-1">
                Try adjusting your search or status filter.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {orders.map((order) => {
                const orderId = order._id || order.id
                const isExpanded = expandedOrderId === orderId
                const badgeClass =
                  STATUS_BADGE_CLASSES[order.orderStatus] ||
                  'bg-slate-100 text-slate-700 border-slate-200'
                const draftStatus = statusDrafts[orderId] || order.orderStatus
                const isSaving = savingId === orderId
                const unitCount = (order.items || []).reduce(
                  (sum, item) => sum + Number(item.quantity || 0),
                  0
                )

                return (
                  <div key={orderId} className="p-5">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-bold text-slate-900">
                            {order.orderNumber}
                          </h3>
                          <span
                            className={`text-xs font-semibold capitalize px-2.5 py-0.5 rounded-full border ${badgeClass}`}
                          >
                            {order.orderStatus}
                          </span>
                        </div>

                        <p className="text-sm text-slate-600 mt-1">
                          {order.customer?.name || 'Customer'} ·{' '}
                          <span className="text-slate-500">
                            {order.customer?.email || '—'}
                          </span>
                        </p>

                        <p className="text-xs text-slate-400 mt-1">
                          {formatDateTime(order.createdAt)} · {unitCount}{' '}
                          {unitCount === 1 ? 'unit' : 'units'} · Total{' '}
                          <span className="font-semibold text-slate-700">
                            {formatCurrency(order.totalAmount)}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <select
                          value={draftStatus}
                          disabled={isSaving}
                          onChange={(event) =>
                            setStatusDrafts((previous) => ({
                              ...previous,
                              [orderId]: event.target.value,
                            }))
                          }
                          aria-label={`Status for ${order.orderNumber}`}
                          className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 capitalize outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option
                              key={status}
                              value={status}
                              className="capitalize"
                            >
                              {status}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => handleSaveStatus(orderId)}
                          disabled={
                            isSaving || draftStatus === order.orderStatus
                          }
                          className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-medium px-4 py-2 rounded-lg transition"
                        >
                          <Save size={15} />
                          {isSaving ? 'Updating...' : 'Update'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleDetails(orderId)}
                          className="flex items-center gap-1.5 border border-slate-200 hover:border-blue-300 text-slate-700 text-sm font-medium px-3.5 py-2 rounded-lg transition"
                        >
                          {isExpanded ? (
                            <>
                              Hide details
                              <ChevronUp size={16} />
                            </>
                          ) : (
                            <>
                              View details
                              <ChevronDown size={16} />
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-5">
                        {detailLoading ? (
                          <div className="py-6 text-center text-sm text-slate-500">
                            <Loader2
                              size={20}
                              className="animate-spin mx-auto mb-2 text-blue-600"
                            />
                            Loading order details...
                          </div>
                        ) : detailError ? (
                          <div className="py-4 text-sm text-red-600">
                            {detailError}
                          </div>
                        ) : selectedOrderDetail ? (
                          <div className="space-y-5">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                  Customer Information
                                </p>
                                <p className="flex items-center gap-2 font-semibold text-slate-900">
                                  <User size={15} className="text-slate-400" />
                                  {selectedOrderDetail.customer?.name || '—'}
                                </p>
                                <p className="flex items-center gap-2 text-slate-600">
                                  <Mail size={15} className="text-slate-400" />
                                  {selectedOrderDetail.customer?.email || '—'}
                                </p>
                                <p className="flex items-center gap-2 text-slate-600">
                                  <Phone size={15} className="text-slate-400" />
                                  {selectedOrderDetail.customer?.phone || '—'}
                                </p>
                              </div>

                              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2">
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                  Delivery &amp; Payment
                                </p>
                                <p className="flex items-start gap-2 text-slate-700">
                                  <MapPin
                                    size={15}
                                    className="text-slate-400 mt-0.5 shrink-0"
                                  />
                                  <span>
                                    {selectedOrderDetail.deliveryAddress}
                                  </span>
                                </p>
                                <p className="flex items-center gap-2 text-slate-700 capitalize">
                                  <Banknote
                                    size={15}
                                    className="text-slate-400 shrink-0"
                                  />
                                  <span>
                                    {selectedOrderDetail.paymentMethod?.replaceAll(
                                      '_',
                                      ' '
                                    )}{' '}
                                    ({selectedOrderDetail.paymentStatus})
                                  </span>
                                </p>
                                {selectedOrderDetail.notes && (
                                  <p className="text-xs text-slate-500 pt-1 border-t border-slate-100">
                                    Notes: {selectedOrderDetail.notes}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                              <div className="px-4 py-3 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                                Ordered Medicines
                              </div>
                              <div className="divide-y divide-slate-200">
                                {(selectedOrderDetail.items || []).map(
                                  (item) => (
                                    <div
                                      key={
                                        item._id || item.id || item.medicineId
                                      }
                                      className="px-4 py-3 flex items-center justify-between gap-4 text-sm"
                                    >
                                      <div>
                                        <p className="font-semibold text-slate-900">
                                          {item.name}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                          {item.genericName}
                                          {item.strength
                                            ? ` · ${item.strength}`
                                            : ''}{' '}
                                          · {item.quantity} ×{' '}
                                          {formatCurrency(item.unitPrice)}
                                        </p>
                                      </div>

                                      <p className="font-bold text-slate-900">
                                        {formatCurrency(item.subtotal)}
                                      </p>
                                    </div>
                                  )
                                )}
                              </div>
                              <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 text-sm space-y-1">
                                <div className="flex justify-between text-slate-600">
                                  <span>Subtotal</span>
                                  <span>
                                    {formatCurrency(
                                      selectedOrderDetail.subtotal
                                    )}
                                  </span>
                                </div>
                                <div className="flex justify-between text-slate-600">
                                  <span>Delivery fee</span>
                                  <span>
                                    {formatCurrency(
                                      selectedOrderDetail.deliveryFee
                                    )}
                                  </span>
                                </div>
                                <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-200">
                                  <span>Total</span>
                                  <span className="text-blue-600">
                                    {formatCurrency(
                                      selectedOrderDetail.totalAmount
                                    )}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default AdminOrders
