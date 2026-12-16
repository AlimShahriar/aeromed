import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  CheckCircle2,
  Pill,
  ShoppingBag,
} from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { useCart } from '../context/CartContext'
import { getMedicineDetails } from '../services/medicineService'

function formatPrice(price) {
  return `৳${Number(price).toLocaleString('en-BD', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function MedicineDetail({ id }) {
  const { addToCart } = useCart()
  const [medicine, setMedicine] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let cancelled = false

    getMedicineDetails(id)
      .then(({ medicine: record }) => {
        if (!record) throw new Error('Medicine not found.')
        if (!cancelled) setMedicine(record)
      })
      .catch((requestError) => {
        if (!cancelled) setError(requestError.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id, retry])

  const hasStock = medicine?.stockQuantity > 0
  const canAddToCart = hasStock && medicine?.price != null

  function handleAddToCart() {
    const added = addToCart(medicine)
    setNotice(
      added
        ? `${medicine.name} added to your cart.`
        : 'This medicine could not be added. Check its price and stock.'
    )
  }

  return (
    <div className="store-page medicine-detail-page">
      <Navbar />
      <main className="section-shell medicine-detail-main">
        <Link className="medicine-detail-back" to="/medicines">
          <ArrowLeft size={16} /> Back to medicines
        </Link>

        {loading && (
          <p className="medicine-detail-state" role="status">
            Loading medicine details…
          </p>
        )}

        {!loading && error && (
          <div className="medicine-detail-state" role="alert">
            <strong>Unable to load this medicine</strong>
            <p>{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true)
                setError('')
                setRetry((value) => value + 1)
              }}
            >
              Try again
            </button>
          </div>
        )}

        {!loading && medicine && (
          <article className="medicine-detail">
            <div className="medicine-detail-heading">
              <span className="medicine-detail-symbol" aria-hidden="true">
                <Pill size={30} />
              </span>
              <div>
                <p className="eyebrow">
                  <span className="eyebrow-rule" />
                  {medicine.category}
                </p>
                <h1>{medicine.name}</h1>
                <p className="medicine-detail-maker">{medicine.manufacturer}</p>
              </div>
            </div>

            {notice && (
              <p className="medicine-detail-notice" role="status" aria-live="polite">
                <CheckCircle2 size={16} /> {notice}
              </p>
            )}

            <div className="medicine-detail-content">
              <dl className="medicine-detail-facts">
                <div>
                  <dt>Generic name</dt>
                  <dd>{medicine.genericName || 'Not listed'}</dd>
                </div>
                <div>
                  <dt>Strength</dt>
                  <dd>{medicine.strength || 'Not listed'}</dd>
                </div>
                <div>
                  <dt>Dosage form</dt>
                  <dd>{medicine.dosageForm || 'Not listed'}</dd>
                </div>
                <div>
                  <dt>Category</dt>
                  <dd>{medicine.category || 'Not listed'}</dd>
                </div>
                <div>
                  <dt>Availability</dt>
                  <dd>
                    {hasStock
                      ? `${medicine.stockQuantity} in stock`
                      : 'Out of stock'}
                  </dd>
                </div>
              </dl>

              <aside className="medicine-detail-purchase">
                <span className="medicine-detail-label">Listed price</span>
                <strong>
                  {medicine.price == null
                    ? 'Price unavailable'
                    : formatPrice(medicine.price)}
                </strong>
                <p>
                  {hasStock
                    ? `${medicine.stockQuantity} unit(s) currently listed in stock.`
                    : 'This listing is currently out of stock.'}
                </p>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!canAddToCart}
                >
                  <ShoppingBag size={17} /> Add to cart
                </button>
              </aside>
            </div>

            {medicine.description && (
              <section className="medicine-detail-description">
                <h2>Listing information</h2>
                <p>{medicine.description}</p>
              </section>
            )}
          </article>
        )}
      </main>
      <Footer />
    </div>
  )
}

function MedicineDetails() {
  const { id } = useParams()
  return <MedicineDetail key={id} id={id} />
}

export default MedicineDetails
