
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Search,
  Package,
  Save,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react'

import {
  getAdminInventory,
  updateMedicineInventory,
} from '../services/adminInventoryService'

const LIMIT = 20

function formatPrescriptionDraft(requiresPrescription) {
  if (requiresPrescription === true) return 'true'
  if (requiresPrescription === false) return 'false'
  return 'unknown'
}

function parsePrescriptionDraft(value) {
  if (value === 'true') return true
  if (value === 'false') return false
  return null
}

function buildMedicineDraft(medicine) {
  return {
    price: medicine.price ?? '',
    stockQuantity: medicine.stockQuantity ?? 0,
    requiresPrescription: formatPrescriptionDraft(
      medicine.requiresPrescription
    ),
    isActive: medicine.isActive ?? true,
  }
}

function AdminInventory() {
  const [medicines, setMedicines] = useState([])
  const [drafts, setDrafts] = useState({})
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadInventory = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await getAdminInventory(
        search,
        LIMIT,
        page * LIMIT
      )

      setMedicines(data.medicines || [])
      setTotal(data.total || 0)

      const initialDrafts = {}

      for (const medicine of data.medicines || []) {
        initialDrafts[medicine._id] = buildMedicineDraft(medicine)
      }

      setDrafts(initialDrafts)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [search, page])

  useEffect(() => {
    const timer = setTimeout(() => {
      loadInventory()
    }, 350)

    return () => clearTimeout(timer)
  }, [loadInventory])

  const updateDraft = (id, field, value) => {
    setDrafts((previous) => ({
      ...previous,
      [id]: {
        ...previous[id],
        [field]: value,
      },
    }))
  }

  const saveMedicine = async (id) => {
    const draft = drafts[id]

    if (!draft) return

    const price =
      draft.price === '' ? null : Number(draft.price)

    const stockQuantity = Number(draft.stockQuantity)

    if (
      price !== null &&
      (!Number.isFinite(price) || price < 0)
    ) {
      setError('Price must be a valid non-negative number.')
      return
    }

    if (
      !Number.isInteger(stockQuantity) ||
      stockQuantity < 0
    ) {
      setError('Stock must be a non-negative whole number.')
      return
    }

    const requiresPrescription = parsePrescriptionDraft(
      draft.requiresPrescription
    )

    setSavingId(id)
    setError('')
    setMessage('')

    try {
      const data = await updateMedicineInventory(id, {
        price,
        stockQuantity,
        requiresPrescription,
        isActive: draft.isActive,
      })

      if (data?.medicine) {
        const updatedMedicine = data.medicine

        setMedicines((previous) =>
          previous.map((item) =>
            item._id === id ? updatedMedicine : item
          )
        )

        setDrafts((previous) => ({
          ...previous,
          [id]: buildMedicineDraft(updatedMedicine),
        }))
      } else {
        await loadInventory()
      }

      setMessage(data?.message || 'Inventory updated successfully.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingId(null)
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / LIMIT))

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-blue-400">
              <ShieldCheck size={19} />
              <span className="text-sm font-semibold">AeroMed Administration</span>
            </div>
            <h1 className="text-2xl font-bold mt-2">
              Medicine Inventory
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Manage catalogue prices, stock and availability.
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
            <p className="text-sm text-slate-500">Catalogue records</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {total.toLocaleString()}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-sm text-slate-500">Loaded on this page</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {medicines.length}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-sm text-slate-500">Current page</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {page + 1} / {totalPages}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 mb-6">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              size={19}
            />
            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(0)
              }}
              placeholder="Search by medicine, generic name or manufacturer..."
              className="w-full border border-slate-200 rounded-lg pl-10 pr-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-4">
            {error}
          </div>
        )}

        {message && (
          <div className="bg-green-50 border border-green-200 text-green-700 rounded-lg p-4 mb-4">
            {message}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package size={19} className="text-blue-600" />
              <h2 className="font-semibold text-slate-900">
                Medicine Records
              </h2>
            </div>

            <button
              onClick={loadInventory}
              disabled={loading}
              className="flex items-center gap-2 text-sm text-slate-600 hover:text-blue-600 disabled:opacity-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-500">
              Loading inventory...
            </div>
          ) : medicines.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              No medicines found.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {medicines.map((medicine) => {
                const draft = drafts[medicine._id]

                if (!draft) return null

                return (
                  <div
                    key={medicine._id}
                    className="p-5"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-slate-900">
                          {medicine.name}
                        </h3>

                        <p className="text-sm text-slate-500 mt-1">
                          {medicine.genericName || 'Generic name unavailable'}
                        </p>

                        <div className="flex flex-wrap gap-2 mt-2 text-xs text-slate-500">
                          {medicine.strength && (
                            <span className="bg-slate-100 px-2 py-1 rounded">
                              {medicine.strength}
                            </span>
                          )}

                          {medicine.dosageForm && (
                            <span className="bg-slate-100 px-2 py-1 rounded">
                              {medicine.dosageForm}
                            </span>
                          )}

                          {medicine.manufacturer && (
                            <span className="bg-slate-100 px-2 py-1 rounded">
                              {medicine.manufacturer}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-400 mt-2">
                          Source MRP: {medicine.sourceMrp != null
                            ? `৳${medicine.sourceMrp}`
                            : 'Not available'}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:w-3/5">
                        <label className="text-xs text-slate-500">
                          AeroMed price (৳)
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={draft.price}
                            onChange={(event) =>
                              updateDraft(
                                medicine._id,
                                'price',
                                event.target.value
                              )
                            }
                            placeholder="Not set"
                            className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900"
                          />
                        </label>

                        <label className="text-xs text-slate-500">
                          Stock quantity
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={draft.stockQuantity}
                            onChange={(event) =>
                              updateDraft(
                                medicine._id,
                                'stockQuantity',
                                event.target.value
                              )
                            }
                            className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900"
                          />
                        </label>

                        <label className="text-xs text-slate-500">
                          Prescription
                          <select
                            value={draft.requiresPrescription}
                            onChange={(event) =>
                              updateDraft(
                                medicine._id,
                                'requiresPrescription',
                                event.target.value
                              )
                            }
                            className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 bg-white"
                          >
                            <option value="unknown">Unknown</option>
                            <option value="true">Required</option>
                            <option value="false">Not required</option>
                          </select>
                        </label>

                        <label className="text-xs text-slate-500">
                          Catalogue status
                          <select
                            value={String(draft.isActive)}
                            onChange={(event) =>
                              updateDraft(
                                medicine._id,
                                'isActive',
                                event.target.value === 'true'
                              )
                            }
                            className="mt-1 w-full border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-900 bg-white"
                          >
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                          </select>
                        </label>
                      </div>
                    </div>

                    <div className="flex justify-end mt-4">
                      <button
                        onClick={() => saveMedicine(medicine._id)}
                        disabled={savingId === medicine._id}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg"
                      >
                        <Save size={16} />
                        {savingId === medicine._id ? 'Saving...' : 'Save changes'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div className="px-5 py-4 border-t border-slate-200 flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Showing {total === 0 ? 0 : page * LIMIT + 1}
              {' '}to {Math.min((page + 1) * LIMIT, total)}
              {' '}of {total.toLocaleString()}
            </p>

            <div className="flex gap-2">
              <button
                onClick={() => setPage((current) => Math.max(0, current - 1))}
                disabled={page === 0 || loading}
                className="p-2 border border-slate-200 rounded-lg disabled:opacity-30"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                onClick={() =>
                  setPage((current) =>
                    Math.min(totalPages - 1, current + 1)
                  )
                }
                disabled={page >= totalPages - 1 || loading}
                className="p-2 border border-slate-200 rounded-lg disabled:opacity-30"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default AdminInventory
