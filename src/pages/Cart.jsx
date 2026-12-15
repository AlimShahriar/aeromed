import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Loader2,
  MapPin,
  Minus,
  Pill,
  Plus,
  ShoppingCart,
  Trash2,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { createOrder } from '../services/orderService'

const DELIVERY_FEE = 0

function formatCurrency(value) {
  return `৳${Number(value || 0).toFixed(2)}`
}

function Cart() {
  const { user } = useAuth()
  const {
    cart,
    cartCount,
    cartTotal,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart()

  const [deliveryAddress, setDeliveryAddress] = useState(
    () => user?.address || ''
  )
  const [addressEdited, setAddressEdited] = useState(false)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [confirmedOrder, setConfirmedOrder] = useState(null)

  const resolvedAddress = addressEdited
    ? deliveryAddress
    : deliveryAddress || user?.address || ''

  const estimatedSubtotal = Math.round(cartTotal * 100) / 100
  const estimatedTotal = Math.round((estimatedSubtotal + DELIVERY_FEE) * 100) / 100

  const handleCheckout = async (event) => {
    event.preventDefault()

    if (submitting || cart.length === 0) {
      return
    }

    const trimmedAddress = resolvedAddress.trim()

    if (!trimmedAddress) {
      setError('Please enter a delivery address.')
      return
    }

    for (const item of cart) {
      const qty = Number(item.quantity)

      if (!Number.isSafeInteger(qty) || qty < 1) {
        setError(`Invalid quantity for ${item.name}.`)
        return
      }

      if (
        typeof item.stockQuantity === 'number' &&
        qty > item.stockQuantity
      ) {
        setError(
          `Only ${item.stockQuantity} unit(s) of ${item.name} are available in stock.`
        )
        return
      }
    }

    setSubmitting(true)
    setError('')

    try {
      const payload = {
        items: cart.map((item) => ({
          medicineId: item._id,
          quantity: Number(item.quantity),
        })),
        deliveryAddress: trimmedAddress,
        paymentMethod: 'cash_on_delivery',
        notes: notes.trim(),
      }

      const data = await createOrder(payload)

      setConfirmedOrder(data.order)
      clearCart()
      setNotes('')
    } catch (err) {
      setError(err.message || 'Unable to place your order. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link
            to="/medicines"
            className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600"
          >
            <ArrowLeft size={18} />
            Continue shopping
          </Link>

          <Link
            to="/dashboard"
            className="text-sm font-semibold text-slate-600 hover:text-blue-600"
          >
            Dashboard
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {confirmedOrder ? (
          <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 size={26} />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-600">
                  Order Confirmed
                </p>
                <h1 className="text-2xl font-bold text-slate-900">
                  Thank you for your order
                </h1>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-5 mb-6 text-sm">
              <div>
                <p className="text-slate-500">Order Number</p>
                <p className="font-bold text-slate-900 mt-1">
                  {confirmedOrder.orderNumber}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Status</p>
                <p className="font-semibold text-amber-600 capitalize mt-1">
                  {confirmedOrder.orderStatus}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Payment Method</p>
                <p className="font-semibold text-slate-900 mt-1">
                  Cash on Delivery ({confirmedOrder.paymentStatus})
                </p>
              </div>

              <div>
                <p className="text-slate-500">Delivery Address</p>
                <p className="font-medium text-slate-900 mt-1">
                  {confirmedOrder.deliveryAddress}
                </p>
              </div>

              {confirmedOrder.notes && (
                <div className="sm:col-span-2">
                  <p className="text-slate-500">Order Notes</p>
                  <p className="text-slate-800 mt-1">{confirmedOrder.notes}</p>
                </div>
              )}
            </div>

            <h2 className="text-base font-bold text-slate-900 mb-3">
              Items Ordered
            </h2>

            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl mb-6">
              {(confirmedOrder.items || []).map((item) => (
                <div
                  key={item._id || item.id || item.medicineId}
                  className="p-4 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    <p className="text-slate-500 text-xs mt-0.5">
                      {item.genericName}
                      {item.strength ? ` · ${item.strength}` : ''}
                    </p>
                    <p className="text-slate-500 text-xs mt-1">
                      {item.quantity} × {formatCurrency(item.unitPrice)}
                    </p>
                  </div>

                  <p className="font-bold text-slate-900">
                    {formatCurrency(item.subtotal)}
                  </p>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-4 mb-8 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(confirmedOrder.subtotal)}</span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>Delivery fee</span>
                <span>{formatCurrency(confirmedOrder.deliveryFee)}</span>
              </div>

              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-100">
                <span>Total Payable (Cash on Delivery)</span>
                <span className="text-blue-600">
                  {formatCurrency(confirmedOrder.totalAmount)}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                to="/dashboard"
                className="flex-1 text-center bg-blue-600 text-white px-5 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                Go to Dashboard
              </Link>

              <Link
                to="/medicines"
                className="flex-1 text-center border border-slate-200 text-slate-700 px-5 py-3 rounded-lg font-semibold hover:bg-slate-50 transition"
              >
                Browse More Medicines
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-10">
              <p className="text-sm font-bold tracking-widest text-blue-600 uppercase mb-3">
                Your selection
              </p>

              <h1 className="text-4xl font-bold text-slate-900 mb-3">
                Shopping Cart
              </h1>

              <p className="text-slate-500">
                {cartCount} {cartCount === 1 ? 'item' : 'items'} in your cart.
              </p>
            </div>

            {/* Empty Cart */}
            {cart.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl text-center py-20 px-6">
                <ShoppingCart
                  size={48}
                  className="mx-auto text-slate-300 mb-5"
                />

                <h2 className="text-xl font-bold text-slate-800 mb-2">
                  Your cart is empty
                </h2>

                <p className="text-slate-500 mb-6">
                  You haven&apos;t added any medicines yet.
                </p>

                <Link
                  to="/medicines"
                  className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
                >
                  <Pill size={18} />
                  Browse medicines
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Cart Items */}
                <div className="lg:col-span-2 space-y-4">
                  {cart.map((item) => (
                    <div
                      key={item._id}
                      className="bg-white border border-slate-200 rounded-2xl p-6"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 shrink-0 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                            <Pill size={24} />
                          </div>

                          <div>
                            <h3 className="font-bold text-slate-900">
                              {item.name}
                            </h3>

                            <p className="text-sm text-slate-500 mt-1">
                              {item.genericName}
                            </p>

                            <p className="text-xs text-slate-400 mt-1">
                              {item.strength} {item.dosageForm}
                            </p>

                            <p className="text-sm font-semibold text-slate-700 mt-2">
                              {formatCurrency(item.price)} each ·{' '}
                              <span className="text-slate-400 font-normal">
                                {item.stockQuantity} in stock
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-6">
                          {/* Quantity Controls */}
                          <div className="flex items-center border border-slate-200 rounded-lg">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item._id, item.quantity - 1)
                              }
                              disabled={submitting || item.quantity <= 1}
                              className="p-2 text-slate-600 hover:text-blue-600 disabled:opacity-30"
                              aria-label="Decrease quantity"
                            >
                              <Minus size={16} />
                            </button>

                            <span className="w-8 text-center text-sm font-semibold">
                              {item.quantity}
                            </span>

                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item._id, item.quantity + 1)
                              }
                              disabled={
                                submitting ||
                                item.quantity >= item.stockQuantity
                              }
                              className="p-2 text-slate-600 hover:text-blue-600 disabled:opacity-30"
                              aria-label="Increase quantity"
                            >
                              <Plus size={16} />
                            </button>
                          </div>

                          {/* Item Total */}
                          <p className="font-bold text-slate-900 min-w-20 text-right">
                            {formatCurrency(item.price * item.quantity)}
                          </p>

                          {/* Remove */}
                          <button
                            type="button"
                            onClick={() => removeFromCart(item._id)}
                            disabled={submitting}
                            className="text-slate-400 hover:text-red-600 transition disabled:opacity-30"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={clearCart}
                    disabled={submitting}
                    className="text-sm font-semibold text-red-500 hover:text-red-700 disabled:opacity-40"
                  >
                    Clear entire cart
                  </button>
                </div>

                {/* Order Summary & COD Checkout Form */}
                <div className="lg:col-span-1">
                  <form
                    onSubmit={handleCheckout}
                    className="bg-white border border-slate-200 rounded-2xl p-6 sticky top-6"
                  >
                    <h2 className="text-lg font-bold text-slate-900 mb-6">
                      Checkout &amp; Summary
                    </h2>

                    <div className="flex justify-between text-sm text-slate-500 mb-4">
                      <span>Items</span>
                      <span>{cartCount}</span>
                    </div>

                    <div className="flex justify-between text-sm text-slate-500 mb-4">
                      <span>Subtotal</span>
                      <span>{formatCurrency(estimatedSubtotal)}</span>
                    </div>

                    <div className="flex justify-between text-sm text-slate-500 mb-5">
                      <span>Delivery fee</span>
                      <span>{formatCurrency(DELIVERY_FEE)}</span>
                    </div>

                    <div className="border-t border-slate-200 pt-5 mb-6">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-slate-900">
                          Estimated total
                        </span>

                        <span className="text-xl font-bold text-blue-600">
                          {formatCurrency(estimatedTotal)}
                        </span>
                      </div>
                    </div>

                    <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 flex items-center gap-3">
                      <Banknote size={20} className="text-blue-600 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Cash on Delivery
                        </p>
                        <p className="text-xs text-slate-500">
                          Pay upon medicine delivery.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4 mb-5">
                      <div>
                        <label
                          htmlFor="deliveryAddress"
                          className="block text-sm font-semibold text-slate-700 mb-1.5"
                        >
                          Delivery Address
                        </label>

                        <div className="relative">
                          <MapPin
                            size={16}
                            className="absolute left-3 top-3 text-slate-400"
                          />
                          <textarea
                            id="deliveryAddress"
                            rows={3}
                            required
                            disabled={submitting}
                            value={resolvedAddress}
                            onChange={(event) => {
                              setAddressEdited(true)
                              setDeliveryAddress(event.target.value)
                            }}
                            placeholder="House, road, area, and contact landmarks..."
                            className="w-full border border-slate-200 rounded-lg pl-9 pr-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="orderNotes"
                          className="block text-sm font-semibold text-slate-700 mb-1.5"
                        >
                          Order Notes{' '}
                          <span className="font-normal text-slate-400">
                            (optional)
                          </span>
                        </label>

                        <textarea
                          id="orderNotes"
                          rows={2}
                          disabled={submitting}
                          value={notes}
                          onChange={(event) => setNotes(event.target.value)}
                          placeholder="Any special delivery instructions..."
                          className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50"
                        />
                      </div>
                    </div>

                    {error && (
                      <div
                        role="alert"
                        className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 flex items-start gap-2"
                      >
                        <AlertCircle size={18} className="shrink-0 mt-0.5" />
                        <span>{error}</span>
                      </div>
                    )}

                    <p className="text-xs text-slate-400 mb-5">
                      Final prices, prescription eligibility, and stock
                      availability are verified by the server when placing your
                      order.
                    </p>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:bg-slate-400 disabled:cursor-not-allowed"
                    >
                      {submitting ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          Placing Order...
                        </>
                      ) : (
                        'Place Order (Cash on Delivery)'
                      )}
                    </button>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default Cart
