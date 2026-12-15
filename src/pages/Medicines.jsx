
import { useEffect, useRef, useState } from 'react'
import {
  Search,
  Pill,
  ShoppingCart,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { getMedicines } from '../services/medicineService'
import { useCart } from '../context/CartContext'

const LIMIT = 20

function Medicines() {
  const [medicines, setMedicines] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState(0)
  const [retry, setRetry] = useState(0)
  const [toastMessage, setToastMessage] = useState('')
  const toastTimerRef = useRef(null)

  const { addToCart, cartCount } = useCart()

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  // Fetch medicines
  useEffect(() => {
    let cancelled = false

    const timer = setTimeout(async () => {
      setLoading(true)
      setError('')

      try {
        const data = await getMedicines(
          search,
          'All',
          LIMIT,
          page * LIMIT
        )

        if (!cancelled) {
          setMedicines(data.medicines || [])
          setTotal(data.total || 0)
        }
      } catch (error) {
        if (!cancelled) {
          setError(error.message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }, 350)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [search, page, retry])

  function handleSearch(event) {
    setSearch(event.target.value)
    setPage(0)
  }

  function handleAddToCart(medicine) {
    const added = addToCart(medicine)

    if (!added) {
      alert('Unable to add this medicine. Check its price and stock.')
      return
    }

    setToastMessage('Added to cart successfully!')
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('')
    }, 2500)
  }

  const totalPages = Math.ceil(total / LIMIT)

  return (
    <div className="min-h-screen bg-slate-50">
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600"
          >
            <ArrowLeft size={18} />
            Dashboard
          </Link>

          <Link
            to="/cart"
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700"
          >
            <ShoppingCart size={20} />
            <span className="font-semibold">
              Cart ({cartCount})
            </span>
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Heading */}
        <div className="mb-10">
          <p className="text-sm font-bold tracking-widest text-blue-600 uppercase mb-3">
            Medicine Catalogue
          </p>

          <h1 className="text-4xl font-bold text-slate-900 mb-3">
            Find your medicine.
          </h1>

          <p className="text-slate-500">
            Search medicines by brand, generic name, manufacturer or strength.
          </p>
        </div>

        {/* Search */}
        <div className="relative mb-8">
          <Search
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            value={search}
            onChange={handleSearch}
            placeholder="Search by brand, generic, manufacturer..."
            className="w-full bg-white border border-slate-200 rounded-xl py-3 pl-12 pr-4 outline-none focus:border-blue-500"
          />
        </div>

        {/* Result Count */}
        {!error && (
          <p className="text-sm text-slate-500 mb-5">
            {loading
              ? 'Searching catalogue...'
              : `${total.toLocaleString()} medicines found`}
          </p>
        )}

        {/* Loading */}
        {loading && (
          <div className="text-center py-20 text-slate-500">
            Loading medicines...
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="text-center py-20">
            <p className="font-semibold text-red-600">
              Unable to load medicines
            </p>

            <p className="text-sm text-slate-500 mt-2">
              {error}
            </p>

            <button
              onClick={() => setRetry((current) => current + 1)}
              className="mt-4 text-blue-600 font-semibold"
            >
              Retry
            </button>
          </div>
        )}

        {/* Results */}
        {!loading && !error && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {medicines.map((medicine) => {
                const inStock =
                  medicine.stockQuantity > 0 &&
                  medicine.price != null

                return (
                  <div
                    key={medicine._id}
                    className="bg-white border border-slate-200 rounded-2xl p-6 hover:border-blue-300 transition"
                  >
                    {/* Icon and Stock */}
                    <div className="flex items-center justify-between mb-6">
                      <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Pill size={24} />
                      </div>

                      <span
                        className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
                          inStock
                            ? 'text-emerald-600 bg-emerald-50'
                            : 'text-red-600 bg-red-50'
                        }`}
                      >
                        {inStock
                          ? 'Available'
                          : medicine.price == null
                            ? 'Price unavailable'
                            : 'Out of stock'}
                      </span>
                    </div>

                    {/* Medicine Name */}
                    <h3 className="text-lg font-bold text-slate-900 mb-2">
                      {medicine.name}
                    </h3>

                    {/* Generic */}
                    <p className="text-sm text-slate-500 mb-1">
                      Generic: {medicine.genericName}
                    </p>

                    {/* Strength and Dosage */}
                    <p className="text-sm text-slate-500 mb-1">
                      {medicine.strength} {medicine.dosageForm}
                    </p>

                    {/* Manufacturer */}
                    <p className="text-xs text-slate-400 mb-3">
                      {medicine.manufacturer}
                    </p>

                    {/* Prescription Status */}
                    {medicine.requiresPrescription === true && (
                      <p className="text-xs font-semibold text-amber-600 mt-3">
                        Prescription required
                      </p>
                    )}

                    {medicine.requiresPrescription === null && (
                      <p className="text-xs text-slate-400 mt-3">
                        Prescription status not verified
                      </p>
                    )}

                    {/* Price and Cart */}
                    <div className="flex items-center justify-between mt-6 pt-5 border-t border-slate-100">
                      <p className="text-lg font-bold text-slate-900">
                        {medicine.price != null
                          ? `৳${medicine.price}`
                          : 'Price unavailable'}
                      </p>

                      <button
                        onClick={() => handleAddToCart(medicine)}
                        disabled={!inStock}
                        className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 transition disabled:bg-slate-300 disabled:cursor-not-allowed"
                      >
                        <ShoppingCart size={16} />
                        {medicine.price == null
                          ? 'Price unavailable'
                          : medicine.stockQuantity <= 0
                            ? 'Out of stock'
                            : 'Add'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Empty Results */}
            {medicines.length === 0 && (
              <div className="text-center py-20">
                <Pill
                  size={35}
                  className="mx-auto text-slate-300 mb-4"
                />

                <p className="font-semibold text-slate-700">
                  No medicines found
                </p>

                <p className="text-sm text-slate-500 mt-2">
                  Try another search.
                </p>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-5 mt-12">
                <button
                  onClick={() => setPage((current) => current - 1)}
                  disabled={page === 0}
                  className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-semibold disabled:opacity-40"
                >
                  Previous
                </button>

                <span className="text-sm text-slate-600">
                  Page {page + 1} of {totalPages}
                </span>

                <button
                  onClick={() => setPage((current) => current + 1)}
                  disabled={page + 1 >= totalPages}
                  className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-semibold disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default Medicines
