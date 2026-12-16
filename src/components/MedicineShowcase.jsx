import { useEffect, useState } from 'react'
import { ArrowRight, Check, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { getMedicines } from '../services/medicineService'

const CATALOGUE_LIMIT = 4

function formatPrice(price) {
  return `৳${Number(price).toLocaleString('en-BD', {
    maximumFractionDigits: 2,
  })}`
}

function MedicineShowcase() {
  const [medicines, setMedicines] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [notice, setNotice] = useState('')
  const { addToCart } = useCart()

  useEffect(() => {
    let cancelled = false

    async function loadCatalogue() {
      setLoading(true)
      setError('')

      try {
        const data = await getMedicines('', 'All', CATALOGUE_LIMIT, 0)
        if (!cancelled) {
          setMedicines(data.medicines || [])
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
    }

    loadCatalogue()
    return () => {
      cancelled = true
    }
  }, [retry])

  function handleAddToCart(medicine) {
    const added = addToCart(medicine)
    setNotice(
      added
        ? `${medicine.name} added to your cart.`
        : 'This medicine could not be added. Check its price and stock.'
    )
  }

  return (
    <section className="catalogue-section" id="categories">
      <div className="section-shell">
        <div className="catalogue-heading">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-rule" />
              Medicine catalogue
            </p>
            <h2>Available medicines</h2>
            <p className="section-intro">
              Review listed prices, stock, and product details.
            </p>
          </div>
          <Link to="/medicines" className="catalogue-all-link">
            View full catalogue <ArrowRight size={17} />
          </Link>
        </div>

        {notice && (
          <p className="catalogue-status" role="status" aria-live="polite">
            <Check size={15} /> {notice}
          </p>
        )}

        {loading && (
          <div className="catalogue-message" role="status">
            Loading medicines from the catalogue…
          </div>
        )}

        {!loading && error && (
          <div className="catalogue-message catalogue-error" role="alert">
            <p>We couldn’t load the medicine catalogue.</p>
            <span>{error}</span>
            <button type="button" onClick={() => setRetry((value) => value + 1)}>
              Try again
            </button>
          </div>
        )}

        {!loading && !error && medicines.length === 0 && (
          <div className="catalogue-message">
            No medicines are currently listed in the catalogue.
          </div>
        )}

        {!loading && !error && medicines.length > 0 && (
          <div className="medicine-grid">
            {medicines.slice(0, 4).map((medicine) => {
              const hasStock = medicine.stockQuantity > 0
              const canAddToCart = hasStock && medicine.price != null
              const medicineId = medicine._id || medicine.id

              return (
                <article className="medicine-card" key={medicineId}>
                  <div className="medicine-card-body">
                    <p className="medicine-maker">
                      {medicine.category} · {medicine.manufacturer}
                    </p>
                    <h3>
                      <Link to={`/medicines/${encodeURIComponent(medicineId)}`}>
                        {medicine.name}
                      </Link>
                    </h3>
                    <p className="medicine-description">
                      {[medicine.genericName, medicine.strength, medicine.dosageForm]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    <p className={`stock-label ${hasStock ? '' : 'stock-label-muted'}`}>
                      {hasStock ? `${medicine.stockQuantity} in stock` : 'Out of stock'}
                    </p>
                    <div className="medicine-card-bottom">
                      <strong>
                        {medicine.price == null ? 'Price unavailable' : formatPrice(medicine.price)}
                      </strong>
                      <button
                        type="button"
                        className="add-to-cart-button"
                        onClick={() => handleAddToCart(medicine)}
                        disabled={!canAddToCart}
                        aria-label={`Add ${medicine.name} to cart`}
                      >
                        <ShoppingBag size={16} aria-hidden="true" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        )}

      </div>
    </section>
  )
}

export default MedicineShowcase
