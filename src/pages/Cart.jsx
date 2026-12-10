
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Minus,
  Plus,
  Pill,
  ShoppingCart,
  Trash2,
} from 'lucide-react'

import { useCart } from '../context/CartContext'

function Cart() {
  const {
    cart,
    cartCount,
    cartTotal,
    updateQuantity,
    removeFromCart,
    clearCart,
  } = useCart()

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-5">
          <Link
            to="/medicines"
            className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600"
          >
            <ArrowLeft size={18} />
            Continue shopping
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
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
              You haven't added any medicines yet.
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
                          ৳{item.price} each
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-6">
                      {/* Quantity Controls */}
                      <div className="flex items-center border border-slate-200 rounded-lg">
                        <button
                          onClick={() =>
                            updateQuantity(item._id, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                          className="p-2 text-slate-600 hover:text-blue-600 disabled:opacity-30"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={16} />
                        </button>

                        <span className="w-8 text-center text-sm font-semibold">
                          {item.quantity}
                        </span>

                        <button
                          onClick={() =>
                            updateQuantity(item._id, item.quantity + 1)
                          }
                          disabled={item.quantity >= item.stockQuantity}
                          className="p-2 text-slate-600 hover:text-blue-600 disabled:opacity-30"
                          aria-label="Increase quantity"
                        >
                          <Plus size={16} />
                        </button>
                      </div>

                      {/* Item Total */}
                      <p className="font-bold text-slate-900 min-w-20 text-right">
                        ৳{(item.price * item.quantity).toFixed(2)}
                      </p>

                      {/* Remove */}
                      <button
                        onClick={() => removeFromCart(item._id)}
                        className="text-slate-400 hover:text-red-600 transition"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              <button
                onClick={clearCart}
                className="text-sm font-semibold text-red-500 hover:text-red-700"
              >
                Clear entire cart
              </button>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 sticky top-6">
                <h2 className="text-lg font-bold text-slate-900 mb-6">
                  Order Summary
                </h2>

                <div className="flex justify-between text-sm text-slate-500 mb-4">
                  <span>Items</span>
                  <span>{cartCount}</span>
                </div>

                <div className="flex justify-between text-sm text-slate-500 mb-4">
                  <span>Subtotal</span>
                  <span>৳{cartTotal.toFixed(2)}</span>
                </div>

                <div className="flex justify-between text-sm text-slate-500 mb-5">
                  <span>Delivery fee</span>
                  <span>Calculated later</span>
                </div>

                <div className="border-t border-slate-200 pt-5 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-900">
                      Estimated total
                    </span>

                    <span className="text-xl font-bold text-blue-600">
                      ৳{cartTotal.toFixed(2)}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-400 mb-5">
                  Final prices and stock availability will be verified by
                  AeroMed before order confirmation.
                </p>

                <button
                  disabled
                  className="w-full bg-slate-300 text-slate-500 py-3 rounded-lg font-semibold cursor-not-allowed"
                >
                  Checkout coming next
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default Cart
