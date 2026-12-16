import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { updateOrderStatusByAdmin } from '../services/orderService.js'

function createOrderClient({ status = 'confirmed', stockQuantity = 4 } = {}) {
  const state = {
    order: {
      id: 'order-1',
      orderNumber: 'AER-1001',
      customerId: 'customer-1',
      orderStatus: status,
      paymentMethod: 'cash_on_delivery',
      paymentStatus: 'unpaid',
      deliveryAddress: 'Dhaka',
      subtotal: '200.00',
      deliveryFee: '0.00',
      totalAmount: '200.00',
      items: [
        {
          id: 'item-1',
          orderId: 'order-1',
          medicineId: 'medicine-1',
          name: 'Medicine',
          genericName: 'Generic',
          strength: '10mg',
          quantity: 2,
          unitPrice: '100.00',
          subtotal: '200.00',
        },
      ],
      customer: {
        id: 'customer-1',
        name: 'Customer',
        email: 'customer@example.test',
        phone: '+8801712345678',
        address: 'Dhaka',
      },
    },
    stockQuantity,
    lockCount: 0,
    inventoryUpdateCount: 0,
  }
  let lockQueue = Promise.resolve()

  function cloneOrder() {
    return {
      ...state.order,
      items: state.order.items.map((item) => ({ ...item })),
      customer: { ...state.order.customer },
    }
  }

  const client = {
    $transaction: async (callback) => {
      let releaseLock
      let acquiredLock = false
      const tx = {
        $queryRaw: async (strings, orderId) => {
          assert.match(strings.join(''), /FOR UPDATE/)
          state.lockCount += 1
          if (orderId !== state.order.id) return []

          const previousLock = lockQueue
          let unlock
          lockQueue = new Promise((resolve) => { unlock = resolve })
          await previousLock
          releaseLock = unlock
          acquiredLock = true
          return [{ id: orderId }]
        },
        order: {
          findUnique: async ({ where }) =>
            where.id === state.order.id ? cloneOrder() : null,
          update: async ({ where, data }) => {
            assert.equal(where.id, state.order.id)
            Object.assign(state.order, data)
            return cloneOrder()
          },
        },
        medicine: {
          update: async ({ where, data }) => {
            assert.equal(where.id, 'medicine-1')
            state.inventoryUpdateCount += 1
            state.stockQuantity += data.stockQuantity.increment
            return { stockQuantity: state.stockQuantity }
          },
          updateMany: async ({ where, data }) => {
            if (
              where.id !== 'medicine-1' ||
              state.stockQuantity < where.stockQuantity.gte
            ) {
              return { count: 0 }
            }
            state.inventoryUpdateCount += 1
            state.stockQuantity -= data.stockQuantity.decrement
            return { count: 1 }
          },
        },
      }

      try {
        return await callback(tx)
      } finally {
        if (acquiredLock) releaseLock()
      }
    },
  }

  return { client, state }
}

describe('race-safe admin order status transitions', () => {
  it('restores stock only once when two cancellation requests race', async () => {
    const { client, state } = createOrderClient()

    const results = await Promise.all([
      updateOrderStatusByAdmin('order-1', 'cancelled', client),
      updateOrderStatusByAdmin('order-1', 'cancelled', client),
    ])

    assert.equal(state.lockCount, 2)
    assert.equal(state.order.orderStatus, 'cancelled')
    assert.equal(state.stockQuantity, 6)
    assert.equal(state.inventoryUpdateCount, 1)
    assert.ok(results.every((order) => order.orderStatus === 'cancelled'))
  })

  it('decrements stock only once when two reactivation requests race', async () => {
    const { client, state } = createOrderClient({
      status: 'cancelled',
      stockQuantity: 10,
    })

    const results = await Promise.all([
      updateOrderStatusByAdmin('order-1', 'confirmed', client),
      updateOrderStatusByAdmin('order-1', 'confirmed', client),
    ])

    assert.equal(state.lockCount, 2)
    assert.equal(state.order.orderStatus, 'confirmed')
    assert.equal(state.stockQuantity, 8)
    assert.equal(state.inventoryUpdateCount, 1)
    assert.ok(results.every((order) => order.orderStatus === 'confirmed'))
  })
})
