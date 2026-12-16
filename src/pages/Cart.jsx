import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
} from 'lucide-react'

import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import AccountVerification from '../components/AccountVerification'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { createOrder } from '../services/orderService'

const DELIVERY_FEE = 0

function formatCurrency(value) {
  return `৳${Number(value || 0).toLocaleString('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function Cart() {
  const { user, logout, setAuth } = useAuth()
  const {
    cart,
    cartCount,
    cartTotal,
    storageWarning,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart()
  const location = useLocation()
  const navigate = useNavigate()

  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '')
  const [addressEdited, setAddressEdited] = useState(false)
  const [notes, setNotes] = useState('')
  const [reviewingOrder, setReviewingOrder] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [verificationRequired, setVerificationRequired] = useState(false)
  const [verificationOpen, setVerificationOpen] = useState(false)
  const [confirmedOrder, setConfirmedOrder] = useState(null)

  const resolvedAddress = addressEdited
    ? deliveryAddress
    : deliveryAddress || user?.address || ''
  const estimatedSubtotal = Math.round(cartTotal * 100) / 100
  const estimatedTotal = Math.round((estimatedSubtotal + DELIVERY_FEE) * 100) / 100

  function validateCheckout() {
    const trimmedAddress = resolvedAddress.trim()
    if (!trimmedAddress) {
      setError('Please enter a delivery address.')
      return false
    }

    for (const item of cart) {
      if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) {
        setError(`Invalid quantity for ${item.name}.`)
        return false
      }

      if (item.quantity > item.stockQuantity) {
        setError(
          `Only ${item.stockQuantity} unit(s) of ${item.name} are listed in stock.`
        )
        return false
      }
    }

    return true
  }

  async function handleCheckout(event) {
    event.preventDefault()
    if (submitting || cart.length === 0) return

    if (!user) {
      navigate('/login', { state: { from: location } })
      return
    }

    if (!user.emailVerified || !user.phoneVerified) {
      setVerificationRequired(true)
      setVerificationOpen(true)
      return
    }

    if (!reviewingOrder) {
      setError('')
      setVerificationRequired(false)
      if (validateCheckout()) setReviewingOrder(true)
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const data = await createOrder({
        items: cart.map((item) => ({
          medicineId: item._id,
          quantity: Number(item.quantity),
        })),
        deliveryAddress: resolvedAddress.trim(),
        paymentMethod: 'cash_on_delivery',
        notes: notes.trim(),
      })

      setConfirmedOrder(data.order)
      clearCart()
      setNotes('')
    } catch (requestError) {
      if (requestError.status === 401) {
        logout()
        navigate('/login', { state: { from: location } })
        return
      }
      const needsVerification = requestError.code === 'VERIFICATION_REQUIRED'
      setVerificationRequired(needsVerification)
      if (needsVerification) setVerificationOpen(true)
      setError(requestError.message || 'Unable to place your order. Please try again.')
      setReviewingOrder(false)
    } finally {
      setSubmitting(false)
    }
  }

  function returnToEditing() {
    setReviewingOrder(false)
    setError('')
  }

  function updateVerifiedUser(updatedUser) {
    setAuth({ user: updatedUser })
    if (updatedUser.emailVerified && updatedUser.phoneVerified) {
      setVerificationRequired(false)
      setError('')
    }
  }

  return (
    <div className="store-page store-cart-page">
      <Navbar />
      <main className="section-shell store-cart-main">
        {storageWarning && (
          <p className="store-cart-warning" role="status">
            {storageWarning}
          </p>
        )}

        {user && (
          <AccountVerification
            user={user}
            onUserUpdate={updateVerifiedUser}
            isOpen={verificationOpen}
            onClose={() => setVerificationOpen(false)}
            showTrigger={false}
          />
        )}

        {confirmedOrder ? (
          <section className="store-order-confirmed">
            <p className="store-cart-kicker">
              <CheckCircle2 size={17} /> Order confirmed
            </p>
            <h1>Thank you for your order.</h1>
            <dl>
              <div><dt>Order number</dt><dd>{confirmedOrder.orderNumber}</dd></div>
              <div><dt>Status</dt><dd>{confirmedOrder.orderStatus}</dd></div>
              <div><dt>Payment</dt><dd>Cash on delivery · {confirmedOrder.paymentStatus}</dd></div>
              <div><dt>Delivery address</dt><dd>{confirmedOrder.deliveryAddress}</dd></div>
              <div><dt>Total</dt><dd>{formatCurrency(confirmedOrder.totalAmount)}</dd></div>
            </dl>
            <div className="store-cart-actions">
              <Link to="/orders">View order history</Link>
              <Link to="/medicines">Continue browsing</Link>
            </div>
          </section>
        ) : (
          <>
            <div className="store-cart-heading">
              <div>
                <Link to="/medicines" className="store-cart-back">
                  <ArrowLeft size={15} /> Continue shopping
                </Link>
                <p className="eyebrow">
                  <span className="eyebrow-rule" />
                  Your selection
                </p>
                <h1>Shopping cart</h1>
              </div>
              <p>{cartCount} {cartCount === 1 ? 'item' : 'items'}</p>
            </div>

            {cart.length === 0 ? (
              <section className="store-cart-empty">
                <ShoppingCart size={34} aria-hidden="true" />
                <h2>Your cart is empty</h2>
                <p>Browse the catalogue and add medicines to your selection.</p>
                <Link to="/medicines">Browse medicines</Link>
              </section>
            ) : (
              <div className="store-cart-layout">
                <section className="store-cart-items" aria-label="Items in your cart">
                  {cart.map((item) => (
                    <article className="store-cart-item" key={item._id}>
                      <div className="store-cart-item-copy">
                        <Link to={`/medicines/${encodeURIComponent(item._id)}`}>
                          {item.name}
                        </Link>
                        <p>
                          {[item.genericName, item.strength, item.dosageForm]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                        <span>
                          {formatCurrency(item.price)} each · {item.stockQuantity} listed in stock
                        </span>
                      </div>
                      <div className="store-cart-item-controls">
                        <div className="store-quantity-controls" aria-label={`Quantity for ${item.name}`}>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item._id, item.quantity - 1)}
                            disabled={submitting || reviewingOrder || item.quantity <= 1}
                            aria-label={`Decrease ${item.name} quantity`}
                          >
                            <Minus size={16} />
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item._id, item.quantity + 1)}
                            disabled={submitting || reviewingOrder || item.quantity >= item.stockQuantity}
                            aria-label={`Increase ${item.name} quantity`}
                          >
                            <Plus size={16} />
                          </button>
                        </div>
                        <strong>{formatCurrency(item.price * item.quantity)}</strong>
                        <button
                          className="store-cart-remove"
                          type="button"
                          onClick={() => removeFromCart(item._id)}
                          disabled={submitting || reviewingOrder}
                          aria-label={`Remove ${item.name} from cart`}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </article>
                  ))}
                  <button
                    className="store-cart-clear"
                    type="button"
                    onClick={clearCart}
                    disabled={submitting || reviewingOrder}
                  >
                    Clear cart
                  </button>
                </section>

                <form className="store-checkout" onSubmit={handleCheckout}>
                  <h2>Order summary</h2>
                  <dl className="store-checkout-totals">
                    <div><dt>Items</dt><dd>{cartCount}</dd></div>
                    <div><dt>Subtotal</dt><dd>{formatCurrency(estimatedSubtotal)}</dd></div>
                    <div><dt>Delivery fee</dt><dd>{formatCurrency(DELIVERY_FEE)}</dd></div>
                    <div className="store-checkout-total">
                      <dt>Estimated total</dt><dd>{formatCurrency(estimatedTotal)}</dd>
                    </div>
                  </dl>
                  <p className="store-payment-method">
                    <Banknote size={18} aria-hidden="true" />
                    Cash on delivery · online payment is not available
                  </p>

                  {!user ? (
                    <div className="store-guest-checkout">
                      <p>Your cart is saved on this device. Sign in or register to continue to checkout.</p>
                      <button type="submit">Sign in to checkout</button>
                      <Link to="/register" state={{ from: location }}>
                        Create an account
                      </Link>
                    </div>
                  ) : reviewingOrder ? (
                    <div className="store-order-review">
                      <h3>Review before placing your order</h3>
                      <p><strong>Delivery address</strong>{resolvedAddress}</p>
                      <p><strong>Order notes</strong>{notes || 'None'}</p>
                      <p>
                        The server will check current prices and stock when you
                        place the order.
                      </p>
                      <button
                        className="store-order-edit"
                        type="button"
                        onClick={returnToEditing}
                      >
                        Edit order details
                      </button>
                      <button type="submit" disabled={submitting}>
                        {submitting ? (
                          <><Loader2 size={17} className="animate-spin" /> Placing order…</>
                        ) : (
                          'Place order · Cash on delivery'
                        )}
                      </button>
                    </div>
                  ) : (
                    <>
                      <label className="store-checkout-field">
                        Delivery address
                        <textarea
                          rows={3}
                          required
                          disabled={submitting}
                          value={resolvedAddress}
                          onChange={(event) => {
                            setAddressEdited(true)
                            setDeliveryAddress(event.target.value)
                          }}
                          placeholder="House, road, area and nearby landmark"
                        />
                      </label>
                      <label className="store-checkout-field">
                        Order notes <span>(optional)</span>
                        <textarea
                          rows={2}
                          disabled={submitting}
                          value={notes}
                          onChange={(event) => setNotes(event.target.value)}
                          placeholder="Additional delivery instructions"
                        />
                      </label>
                      <p className="store-checkout-note">
                        Prices and stock are confirmed before order placement.
                      </p>
                      <button type="submit" disabled={submitting}>
                        Review order
                      </button>
                    </>
                  )}

                  {error && !reviewingOrder && !submitting && user && !verificationRequired && (
                    <p className="store-checkout-error" role="alert">
                      <AlertCircle size={17} /> {error}
                    </p>
                  )}
                </form>
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  )
}

export default Cart
