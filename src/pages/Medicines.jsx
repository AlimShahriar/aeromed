import { useEffect, useRef, useState } from 'react'
import { CheckCircle2, Search, ShoppingBag } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  getMedicineCategories,
  getMedicines,
} from '../services/medicineService'
import { useCart } from '../context/CartContext'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

const LIMIT = 20

function formatPrice(price) {
  return `৳${Number(price).toLocaleString('en-BD', {
    maximumFractionDigits: 2,
  })}`
}

function MedicineCatalogue({ initialSearch, initialCategory }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [medicines, setMedicines] = useState([])
  const [search, setSearch] = useState(initialSearch)
  const [category, setCategory] = useState(initialCategory)
  const [categories, setCategories] = useState([])
  const [categoryError, setCategoryError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState(0)
  const [retry, setRetry] = useState(0)
  const [toastMessage, setToastMessage] = useState('')
  const toastTimerRef = useRef(null)
  const { addToCart } = useCart()

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getMedicineCategories()
      .then(({ categories: availableCategories = [] }) => {
        if (!cancelled) setCategories(availableCategories)
      })
      .catch(() => {
        if (!cancelled) {
          setCategories([])
          setCategoryError('Medicine categories could not be loaded.')
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const timer = setTimeout(async () => {
      setLoading(true)
      setError('')

      try {
        const data = await getMedicines(
          search,
          category,
          LIMIT,
          page * LIMIT
        )

        if (!cancelled) {
          setMedicines(data.medicines || [])
          setTotal(data.total || 0)
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError.message)
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }, 250)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [search, category, page, retry])

  function handleSearch(event) {
    setSearch(event.target.value)
    setPage(0)
  }

  function handleCategoryChange(event) {
    const nextCategory = event.target.value
    setCategory(nextCategory)
    setPage(0)
    const nextParams = new URLSearchParams(searchParams)
    if (nextCategory === 'All') {
      nextParams.delete('category')
    } else {
      nextParams.set('category', nextCategory)
    }
    nextParams.delete('q')
    if (search.trim()) nextParams.set('q', search.trim())
    setSearchParams(nextParams, { replace: true })
  }

  function handleSearchSubmit(event) {
    event.preventDefault()
    const nextParams = new URLSearchParams(searchParams)
    if (search.trim()) nextParams.set('q', search.trim())
    else nextParams.delete('q')
    setSearchParams(nextParams, { replace: true })
  }

  function handleAddToCart(medicine) {
    const added = addToCart(medicine)
    setToastMessage(
      added
        ? `${medicine.name} added to your cart.`
        : 'Unable to add this medicine. Check its price and stock.'
    )

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('')
    }, 2500)
  }

  const totalPages = Math.ceil(total / LIMIT)

  return (
    <div className="catalog-page">
      <Navbar />

      {toastMessage && (
        <div className="catalog-toast" role="status" aria-live="polite">
          <CheckCircle2 size={17} />
          <span>{toastMessage}</span>
        </div>
      )}

      <main className="catalog-main">
        <div className="catalog-heading">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-rule" />
              Medicine catalogue
            </p>
            <h1>{category === 'All' ? 'Find your medicine.' : category}</h1>
            <p>
              Search by brand, generic name, manufacturer or strength.
            </p>
          </div>
        </div>

        <form className="catalog-toolbar" id="categories" onSubmit={handleSearchSubmit}>
          <label className="catalog-search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={handleSearch}
              placeholder="Search medicines"
              aria-label="Search medicines"
            />
          </label>
          <label className="catalog-category-select">
            <span>Category</span>
            <select value={category} onChange={handleCategoryChange}>
              <option value="All">All categories</option>
              {category !== 'All' && !categories.includes(category) && (
                <option value={category}>{category}</option>
              )}
              {categories.map((availableCategory) => (
                <option key={availableCategory} value={availableCategory}>
                  {availableCategory}
                </option>
              ))}
            </select>
          </label>
          <button className="catalog-toolbar-submit" type="submit">
            Search
          </button>
        </form>
        {categoryError && (
          <p className="catalog-category-error" role="status">
            {categoryError} You can still search all listings by name.
          </p>
        )}

        {!error && (
          <p className="catalog-results" aria-live="polite">
            {loading
              ? 'Searching catalogue…'
              : `${total.toLocaleString()} medicines found`}
          </p>
        )}

        {loading && (
          <div className="catalog-empty" role="status">
            Loading medicines…
          </div>
        )}

        {!loading && error && (
          <div className="catalog-empty" role="alert">
            <strong>Unable to load medicines</strong>
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setRetry((current) => current + 1)}
              className="catalog-retry"
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="catalog-grid">
              {medicines.map((medicine) => {
                const hasStock = medicine.stockQuantity > 0
                const canAddToCart = hasStock && medicine.price != null

                return (
                  <article
                    key={medicine._id || medicine.id}
                    className="catalog-card"
                  >
                    <div className="catalog-card-top">
                      <span className="catalog-card-category">
                        {medicine.category}
                      </span>
                      <span
                        className={`catalog-stock ${hasStock ? '' : 'catalog-stock-unavailable'}`}
                      >
                        {hasStock ? `${medicine.stockQuantity} in stock` : 'Out of stock'}
                      </span>
                    </div>
                    <h2>
                      <Link to={`/medicines/${encodeURIComponent(medicine._id || medicine.id)}`}>
                        {medicine.name}
                      </Link>
                    </h2>
                    <p className="catalog-card-manufacturer">{medicine.manufacturer}</p>
                    <p className="catalog-card-description">
                      {[medicine.genericName, medicine.strength, medicine.dosageForm]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <div className="catalog-card-footer">
                      <strong>
                        {medicine.price == null
                          ? 'Price unavailable'
                          : formatPrice(medicine.price)}
                      </strong>
                      <div className="catalog-card-actions">
                        <Link to={`/medicines/${encodeURIComponent(medicine._id || medicine.id)}`}>
                          Details
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleAddToCart(medicine)}
                          disabled={!canAddToCart}
                          aria-label={`Add ${medicine.name} to cart`}
                        >
                          <ShoppingBag size={15} />
                          Add to cart
                        </button>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>

            {medicines.length === 0 && (
              <div className="catalog-empty">
                <strong>No medicines found</strong>
                <p>Try a different search or browse another category.</p>
              </div>
            )}

            {totalPages > 1 && (
              <div className="catalog-pagination">
                <button
                  type="button"
                  onClick={() => setPage((current) => current - 1)}
                  disabled={page === 0}
                >
                  Previous
                </button>
                <span>Page {page + 1} of {totalPages}</span>
                <button
                  type="button"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={page + 1 >= totalPages}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  )
}

function Medicines() {
  const [searchParams] = useSearchParams()
  const initialSearch = searchParams.get('q') || ''
  const initialCategory = searchParams.get('category') || 'All'

  return (
    <MedicineCatalogue
      key={JSON.stringify([initialSearch, initialCategory])}
      initialSearch={initialSearch}
      initialCategory={initialCategory}
    />
  )
}

export default Medicines
