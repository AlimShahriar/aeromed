import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, RefreshCw } from 'lucide-react'

import AdminLayout from '../components/AdminLayout'
import { getAdminOverview } from '../services/adminService'

function formatCurrency(value) {
  return `৳${Number(value || 0).toFixed(2)}`
}

function formatDate(value) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function AdminDashboard() {
  const [overview, setOverview] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadOverview = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setOverview(await getAdminOverview())
    } catch (requestError) {
      setError(requestError.message || 'Unable to load current operations data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(loadOverview, 0)
    return () => clearTimeout(timer)
  }, [loadOverview])

  const stats = overview
    ? [
        {
          label: 'Active medicines',
          value: overview.inventory.activeMedicines,
          note: `${overview.inventory.inactiveMedicines} inactive`,
        },
        {
          label: 'Out of stock',
          value: overview.inventory.outOfStockMedicines,
          note: 'Inventory records',
        },
        {
          label: 'Customers',
          value: overview.customers,
          note: 'Registered accounts',
        },
        {
          label: 'Open orders',
          value: overview.orders.pending,
          note: 'Pending, confirmed or preparing',
        },
        {
          label: 'Dispatched',
          value: overview.orders.dispatched,
          note: 'Orders in transit',
        },
        {
          label: 'Delivered',
          value: overview.orders.delivered,
          note: 'Completed orders',
        },
      ]
    : []

  return (
    <AdminLayout
      title="Operations overview"
      subtitle="Live inventory, customer, and fulfilment data from AeroMed records."
    >
      {error && (
        <div className="admin-notice error" role="alert">
          {error}
        </div>
      )}

      <div className="admin-toolbar">
        <p className="admin-page-subtitle" aria-live="polite">
          {loading ? 'Updating operational data…' : 'Current database snapshot'}
        </p>
        <button
          type="button"
          className="admin-button secondary"
          onClick={loadOverview}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <section className="admin-stat-grid" aria-label="Operational statistics">
        {stats.map((stat) => (
          <article className="admin-stat" key={stat.label}>
            <span className="admin-stat-label">{stat.label}</span>
            <strong className="admin-stat-value">
              {loading ? '—' : Number(stat.value).toLocaleString()}
            </strong>
            <span className="admin-stat-note">{stat.note}</span>
          </article>
        ))}
        {!overview && loading && Array.from({ length: 6 }, (_, index) => (
          <article className="admin-stat" key={`loading-${index}`} aria-hidden="true">
            <span className="admin-stat-label">Loading records</span>
            <strong className="admin-stat-value">—</strong>
            <span className="admin-stat-note">Live database data</span>
          </article>
        ))}
      </section>

      <div className="admin-grid-two">
        <section className="admin-panel">
          <div className="admin-panel-heading">
            <h2>Recent orders</h2>
            <Link to="/admin/orders" className="admin-button secondary">
              Manage orders <ArrowUpRight size={15} />
            </Link>
          </div>
          {loading && !overview ? (
            <p className="admin-empty">Loading recent orders…</p>
          ) : !overview?.recentOrders.length ? (
            <p className="admin-empty">No orders have been placed yet.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Status</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <strong>{order.orderNumber}</strong>
                        <br />
                        <span className="admin-stat-note">{formatDate(order.createdAt)}</span>
                      </td>
                      <td>{order.customer?.name || order.customer?.email}</td>
                      <td>
                        <span className="admin-status">{order.status}</span>
                      </td>
                      <td>{formatCurrency(order.totalAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-panel-heading">
            <h2>Recently updated medicines</h2>
            <Link to="/admin/inventory" className="admin-button secondary">
              Inventory <ArrowUpRight size={15} />
            </Link>
          </div>
          {loading && !overview ? (
            <p className="admin-empty">Loading inventory activity…</p>
          ) : !overview?.recentMedicines.length ? (
            <p className="admin-empty">No medicine records are available.</p>
          ) : (
            <div>
              {overview.recentMedicines.map((medicine) => (
                <div className="admin-order-row" key={medicine.id}>
                  <div className="admin-order-meta">
                    <strong>{medicine.name}</strong>
                    Updated {formatDate(medicine.updatedAt)}
                  </div>
                  <span className={`admin-status${medicine.stockQuantity === 0 ? ' warn' : ''}`}>
                    {medicine.stockQuantity === 0
                      ? 'Out of stock'
                      : `${medicine.stockQuantity} in stock`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  )
}

export default AdminDashboard
