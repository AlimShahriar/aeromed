import { useCallback, useEffect, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'

import AdminLayout from '../components/AdminLayout'
import {
  createMedicine,
  getAdminInventory,
  updateMedicine,
} from '../services/adminInventoryService'

const LIMIT = 20

const EMPTY_MEDICINE = {
  name: '',
  genericName: '',
  strength: '',
  dosageForm: 'Other',
  category: 'Uncategorized',
  description: '',
  manufacturer: '',
  price: '',
  stockQuantity: '0',
  isActive: true,
}

function buildDraft(medicine) {
  return {
    name: medicine.name || '',
    genericName: medicine.genericName || '',
    strength: medicine.strength || '',
    dosageForm: medicine.dosageForm || '',
    category: medicine.category || '',
    description: medicine.description || '',
    manufacturer: medicine.manufacturer || '',
    price: medicine.price ?? '',
    stockQuantity: medicine.stockQuantity ?? 0,
    isActive: Boolean(medicine.isActive),
  }
}

function preparePayload(draft) {
  const price = draft.price === '' ? null : Number(draft.price)
  const stockQuantity = Number(draft.stockQuantity)

  if (price !== null && (!Number.isFinite(price) || price < 0)) {
    throw new Error('Price must be a non-negative number.')
  }
  if (!Number.isSafeInteger(stockQuantity) || stockQuantity < 0) {
    throw new Error('Stock must be a non-negative whole number.')
  }

  return {
    ...draft,
    price,
    stockQuantity,
  }
}

function MedicineForm({ medicine, onClose, onSave, saving }) {
  const [draft, setDraft] = useState(() =>
    medicine ? buildDraft(medicine) : { ...EMPTY_MEDICINE }
  )
  const [error, setError] = useState('')

  const change = (field, value) => {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    try {
      await onSave(preparePayload(draft))
    } catch (saveError) {
      setError(saveError.message || 'Unable to save this medicine.')
    }
  }

  return (
    <div className="admin-modal-backdrop" role="presentation">
      <section
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="medicine-form-title"
      >
        <div className="admin-panel-heading">
          <div>
            <p className="admin-eyebrow">{medicine ? 'Catalogue record' : 'New record'}</p>
            <h2 id="medicine-form-title">
              {medicine ? 'Edit medicine' : 'Add medicine'}
            </h2>
          </div>
          <button
            type="button"
            className="admin-button secondary"
            onClick={onClose}
            aria-label="Close medicine form"
          >
            <X size={17} />
          </button>
        </div>
        <form className="admin-panel-body admin-form" onSubmit={submit}>
          <div className="admin-form-grid">
            <label>
              Medicine name
              <input
                autoFocus
                required
                maxLength={160}
                value={draft.name}
                onChange={(event) => change('name', event.target.value)}
              />
            </label>
            <label>
              Generic name
              <input
                required
                maxLength={160}
                value={draft.genericName}
                onChange={(event) => change('genericName', event.target.value)}
              />
            </label>
            <label>
              Strength
              <input
                maxLength={80}
                value={draft.strength}
                onChange={(event) => change('strength', event.target.value)}
              />
            </label>
            <label>
              Dosage form
              <input
                maxLength={80}
                value={draft.dosageForm}
                onChange={(event) => change('dosageForm', event.target.value)}
              />
            </label>
            <label>
              Category
              <input
                maxLength={120}
                value={draft.category}
                onChange={(event) => change('category', event.target.value)}
              />
            </label>
            <label>
              Manufacturer
              <input
                maxLength={160}
                value={draft.manufacturer}
                onChange={(event) => change('manufacturer', event.target.value)}
              />
            </label>
            <label>
              Price (৳)
              <input
                type="number"
                min="0"
                max="99999999.99"
                step="0.01"
                value={draft.price}
                onChange={(event) => change('price', event.target.value)}
              />
            </label>
            <label>
              Stock quantity
              <input
                type="number"
                min="0"
                step="1"
                value={draft.stockQuantity}
                onChange={(event) => change('stockQuantity', event.target.value)}
              />
            </label>
            <label>
              Catalogue status
              <select
                value={String(draft.isActive)}
                onChange={(event) => change('isActive', event.target.value === 'true')}
              >
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </label>
            <label className="span-two">
              Description
              <textarea
                maxLength={2000}
                value={draft.description}
                onChange={(event) => change('description', event.target.value)}
              />
            </label>
          </div>

          {error && <p className="admin-notice error" role="alert">{error}</p>}

          <div className="admin-modal-footer">
            <button type="button" className="admin-button secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="admin-button" disabled={saving}>
              {saving ? 'Saving…' : medicine ? 'Save changes' : 'Create medicine'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function AdminInventory() {
  const [medicines, setMedicines] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingMedicine, setEditingMedicine] = useState(null)
  const [addingMedicine, setAddingMedicine] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const totalPages = Math.max(1, Math.ceil(total / LIMIT))

  const loadInventory = useCallback(async (isCurrent = () => true) => {
    setLoading(true)
    setError('')
    try {
      const data = await getAdminInventory(
        search,
        LIMIT,
        page * LIMIT,
        statusFilter
      )
      if (isCurrent()) {
        setMedicines(data.medicines || [])
        setTotal(data.total || 0)
      }
    } catch (requestError) {
      if (isCurrent()) {
        setError(requestError.message || 'Unable to load inventory.')
      }
    } finally {
      if (isCurrent()) setLoading(false)
    }
  }, [page, search, statusFilter])

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => loadInventory(() => active), 250)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [loadInventory])

  const saveMedicine = async (draft) => {
    setSaving(true)
    setError('')
    try {
      const response = editingMedicine
        ? await updateMedicine(editingMedicine._id, draft)
        : await createMedicine(draft)
      setMessage(response.message || 'Medicine record saved.')
      setEditingMedicine(null)
      setAddingMedicine(false)
      if (!editingMedicine && page !== 0) setPage(0)
      await loadInventory()
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminLayout
      title="Medicine inventory"
      subtitle="Search the live catalogue, manage pricing and stock, or maintain medicine details."
    >
      {error && <div className="admin-notice error" role="alert">{error}</div>}
      {message && <div className="admin-notice" role="status">{message}</div>}

      <div className="admin-stat-grid">
        <article className="admin-stat">
          <span className="admin-stat-label">Matching records</span>
          <strong className="admin-stat-value">{total.toLocaleString()}</strong>
          <span className="admin-stat-note">Matches current search</span>
        </article>
        <article className="admin-stat">
          <span className="admin-stat-label">Loaded on this page</span>
          <strong className="admin-stat-value">{loading ? '—' : medicines.length}</strong>
          <span className="admin-stat-note">Database results</span>
        </article>
        <article className="admin-stat">
          <span className="admin-stat-label">Page</span>
          <strong className="admin-stat-value">{page + 1}</strong>
          <span className="admin-stat-note">of {totalPages}</span>
        </article>
        <article className="admin-stat admin-stat-action">
          <span className="admin-stat-label">Catalogue maintenance</span>
          <button
            type="button"
            className="admin-button"
            onClick={() => {
              setMessage('')
              setAddingMedicine(true)
            }}
          >
            <Plus size={16} /> Add medicine
          </button>
        </article>
      </div>

      <div className="admin-toolbar">
        <div className="admin-search-field">
          <Search size={17} aria-hidden="true" />
          <input
            className="admin-filter-control"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(0)
            }}
            placeholder="Search name, generic, manufacturer or strength"
            aria-label="Search medicine inventory"
          />
        </div>
        <select
          className="admin-filter-control admin-inventory-status-filter"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value)
            setPage(0)
          }}
          aria-label="Filter inventory by status"
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="out-of-stock">Out of stock</option>
        </select>
        <button
          type="button"
          className="admin-button secondary"
          onClick={() => loadInventory()}
          disabled={loading}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <section className="admin-panel" aria-label="Medicine inventory records">
        <div className="admin-panel-heading">
          <h2>Catalogue records</h2>
          <span className="admin-stat-note">
            {total.toLocaleString()} matching records
          </span>
        </div>
        {loading ? (
          <p className="admin-empty" aria-live="polite">Loading medicine records…</p>
        ) : medicines.length === 0 ? (
          <p className="admin-empty">No medicine records match this search.</p>
        ) : (
          <div className="admin-medicine-list">
            {medicines.map((medicine) => (
              <article className="admin-medicine-row" key={medicine._id}>
                <div className="admin-medicine-copy">
                  <h3>{medicine.name}</h3>
                  <p>{medicine.genericName}</p>
                  <div className="admin-medicine-tags">
                    <span>{medicine.strength || 'Strength not listed'}</span>
                    <span>{medicine.dosageForm || 'Form not listed'}</span>
                    <span>{medicine.category || 'Uncategorized'}</span>
                    <span>{medicine.manufacturer || 'Manufacturer not listed'}</span>
                  </div>
                </div>
                <div className="admin-medicine-values">
                  <span>{medicine.price == null ? 'Price not set' : `৳${Number(medicine.price).toFixed(2)}`}</span>
                  <span className={medicine.stockQuantity < 1 ? 'is-out-of-stock' : ''}>
                    {medicine.stockQuantity} in stock
                  </span>
                  <span className={`admin-status${medicine.isActive ? '' : ' muted'}`}>
                    {medicine.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <button
                  type="button"
                  className="admin-button secondary admin-medicine-edit"
                  onClick={() => {
                    setMessage('')
                    setEditingMedicine(medicine)
                  }}
                  aria-label={`Edit ${medicine.name}`}
                >
                  <Edit3 size={15} />
                  Edit
                </button>
              </article>
            ))}
          </div>
        )}
        <div className="admin-pagination">
          <span>
            Showing {total === 0 ? 0 : page * LIMIT + 1}–{Math.min((page + 1) * LIMIT, total)} of {total}
          </span>
          <div className="admin-pagination-actions">
            <button
              type="button"
              className="admin-button secondary"
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              disabled={page === 0 || loading}
              aria-label="Previous inventory page"
            >
              <ChevronLeft size={17} />
            </button>
            <button
              type="button"
              className="admin-button secondary"
              onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))}
              disabled={page >= totalPages - 1 || loading}
              aria-label="Next inventory page"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </section>

      {(addingMedicine || editingMedicine) && (
        <MedicineForm
          medicine={editingMedicine}
          saving={saving}
          onClose={() => {
            setAddingMedicine(false)
            setEditingMedicine(null)
          }}
          onSave={saveMedicine}
        />
      )}
    </AdminLayout>
  )
}

export default AdminInventory
