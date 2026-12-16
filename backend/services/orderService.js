import { randomBytes } from 'node:crypto'
import prisma from '../config/prisma.js'

const DELIVERY_FEE = 0
const MAX_ORDER_PRICE = 99999999.99

function formatOrder(order) {
  if (!order) return null

  return {
    ...order,
    _id: order.id,
    customer: order.customerId,
    subtotal: Number(order.subtotal),
    deliveryFee: Number(order.deliveryFee),
    totalAmount: Number(order.totalAmount),
    items: order.items.map((item) => ({
      ...item,
      _id: item.id,
      medicine: item.medicineId,
      unitPrice: Number(item.unitPrice),
      subtotal: Number(item.subtotal),
    })),
  }
}

export async function createCustomerOrder({
  customerId,
  items,
  deliveryAddress,
  paymentMethod = 'cash_on_delivery',
  notes = '',
}) {
  if (typeof customerId !== 'string' || !customerId.trim()) {
    throw new Error('Invalid customer account.')
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Your cart is empty.')
  }

  if (typeof deliveryAddress !== 'string' || !deliveryAddress.trim()) {
    throw new Error('A delivery address is required.')
  }

  if (paymentMethod !== 'cash_on_delivery') {
    throw new Error('Online payment is not available yet.')
  }

  if (typeof notes !== 'string') {
    throw new Error('Invalid order notes.')
  }

  // Combine duplicate medicine entries.
  const quantities = new Map()

  for (const item of items) {
    const medicineId = String(item.medicineId || '')
    const quantity = item.quantity

    if (!medicineId.trim()) {
      throw new Error('Invalid medicine in your cart.')
    }

    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      throw new Error('Medicine quantities must be positive whole numbers.')
    }

    const combinedQuantity = (quantities.get(medicineId) || 0) + quantity

    if (!Number.isSafeInteger(combinedQuantity)) {
      throw new Error('Invalid medicine quantity.')
    }

    quantities.set(medicineId, combinedQuantity)
  }

  return prisma.$transaction(async (tx) => {
    const customer = await tx.user.findUnique({
      where: { id: customerId },
      select: { emailVerifiedAt: true, phoneVerifiedAt: true },
    })
    if (!customer) {
      const error = new Error('Invalid customer account.')
      error.statusCode = 401
      throw error
    }
    if (!customer.emailVerifiedAt || !customer.phoneVerifiedAt) {
      const error = new Error(
        'Verify your email address and phone number before placing an order.',
      )
      error.statusCode = 403
      error.code = 'VERIFICATION_REQUIRED'
      throw error
    }

    const medicineIds = [...quantities.keys()]

    const medicines = await tx.medicine.findMany({
      where: {
        id: { in: medicineIds },
      },
    })

    const medicineMap = new Map(
      medicines.map((medicine) => [medicine.id, medicine])
    )

    const orderItems = []
    let subtotal = 0

    // Validate all items before changing inventory.
    for (const [medicineId, quantity] of quantities) {
      const medicine = medicineMap.get(medicineId)

      if (!medicine || !medicine.isActive) {
        throw new Error('One or more medicines are unavailable.')
      }

      if (medicine.price === null) {
        throw new Error(
          `${medicine.name} does not have an AeroMed selling price yet.`
        )
      }

      if (medicine.stockQuantity < quantity) {
        throw new Error(
          `Insufficient stock for ${medicine.name}. Available: ${medicine.stockQuantity}.`
        )
      }

      const unitPrice = Number(medicine.price)

      // Order and OrderItem currently use Decimal(10, 2).
      if (
        !Number.isFinite(unitPrice) ||
        unitPrice < 0 ||
        unitPrice > MAX_ORDER_PRICE
      ) {
        throw new Error(
          `${medicine.name} has a price outside the supported order price range.`
        )
      }

      const itemSubtotal = Math.round(unitPrice * quantity * 100) / 100

      if (!Number.isFinite(itemSubtotal) || itemSubtotal > MAX_ORDER_PRICE) {
        throw new Error(`${medicine.name} order subtotal is too large.`)
      }

      orderItems.push({
        medicineId,
        name: medicine.name,
        genericName: medicine.genericName || '',
        strength: medicine.strength || '',
        quantity,
        unitPrice,
        subtotal: itemSubtotal,
      })

      subtotal += itemSubtotal
    }

    subtotal = Math.round(subtotal * 100) / 100

    const totalAmount = Math.round(
      (subtotal + DELIVERY_FEE) * 100
    ) / 100

    if (
      !Number.isFinite(totalAmount) ||
      totalAmount > MAX_ORDER_PRICE
    ) {
      throw new Error('The order total exceeds the supported amount.')
    }

    // Conditional updates prevent purchases using stale stock or prices.
    for (const [medicineId, quantity] of quantities) {
      const medicine = medicineMap.get(medicineId)

      const result = await tx.medicine.updateMany({
        where: {
          id: medicineId,
          isActive: true,
          price: medicine.price,
          stockQuantity: { gte: quantity },
        },
        data: {
          stockQuantity: { decrement: quantity },
        },
      })

      if (result.count !== 1) {
        throw new Error(
          `Stock or price changed for ${medicine.name}. Please refresh your cart.`
        )
      }
    }

    const order = await tx.order.create({
      data: {
        orderNumber: `AER-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`,
        customerId,
        deliveryAddress: deliveryAddress.trim(),
        subtotal,
        deliveryFee: DELIVERY_FEE,
        totalAmount,
        paymentMethod: 'cash_on_delivery',
        paymentStatus: 'unpaid',
        orderStatus: 'pending',
        notes: notes.trim(),
        items: {
          create: orderItems,
        },
      },
      include: {
        items: true,
      },
    })

    return formatOrder(order)
  })
}

export const VALID_ORDER_STATUSES = [
  'pending',
  'confirmed',
  'preparing',
  'dispatched',
  'delivered',
  'cancelled',
]

function formatAdminOrder(order) {
  if (!order) return null

  return {
    ...formatOrder(order),
    customer: order.customer
      ? {
          id: order.customer.id,
          name: order.customer.name,
          email: order.customer.email,
          phone: order.customer.phone,
          address: order.customer.address,
        }
      : null,
  }
}

export async function listAdminOrders({ query = '', status = 'all' } = {}) {
  const where = {}

  if (status && status !== 'all') {
    if (!VALID_ORDER_STATUSES.includes(status)) {
      const error = new Error('Invalid order status filter.')
      error.statusCode = 400
      throw error
    }
    where.orderStatus = status
  }

  const trimmedQuery = String(query || '').trim()

  if (trimmedQuery) {
    where.OR = [
      { orderNumber: { contains: trimmedQuery, mode: 'insensitive' } },
      { deliveryAddress: { contains: trimmedQuery, mode: 'insensitive' } },
      {
        customer: {
          name: { contains: trimmedQuery, mode: 'insensitive' },
        },
      },
      {
        customer: {
          email: { contains: trimmedQuery, mode: 'insensitive' },
        },
      },
      {
        customer: {
          phone: { contains: trimmedQuery, mode: 'insensitive' },
        },
      },
    ]
  }

  const orders = await prisma.order.findMany({
    where,
    include: {
      items: true,
      customer: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  })

  return {
    orders: orders.map(formatAdminOrder),
    total: orders.length,
  }
}

export async function findAdminOrderById(orderId) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      customer: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
        },
      },
    },
  })

  return formatAdminOrder(order)
}

export async function updateOrderStatusByAdmin(
  orderId,
  nextStatus,
  prismaClient = prisma
) {
  if (!VALID_ORDER_STATUSES.includes(nextStatus)) {
    const error = new Error(
      `Order status must be one of: ${VALID_ORDER_STATUSES.join(', ')}.`
    )
    error.statusCode = 400
    throw error
  }

  return prismaClient.$transaction(async (tx) => {
    const lockedOrders = await tx.$queryRaw`
      SELECT "id" FROM "Order" WHERE "id" = ${orderId} FOR UPDATE
    `
    if (lockedOrders.length === 0) {
      const error = new Error('Order not found.')
      error.statusCode = 404
      throw error
    }

    const existingOrder = await tx.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            address: true,
          },
        },
      },
    })

    if (!existingOrder) {
      const error = new Error('Order not found.')
      error.statusCode = 404
      throw error
    }

    if (existingOrder.orderStatus === nextStatus) {
      return formatAdminOrder(existingOrder)
    }

    if (
      existingOrder.orderStatus !== 'cancelled' &&
      nextStatus === 'cancelled'
    ) {
      for (const item of existingOrder.items) {
        await tx.medicine.update({
          where: { id: item.medicineId },
          data: {
            stockQuantity: { increment: item.quantity },
          },
        })
      }
    } else if (
      existingOrder.orderStatus === 'cancelled' &&
      nextStatus !== 'cancelled'
    ) {
      for (const item of existingOrder.items) {
        const result = await tx.medicine.updateMany({
          where: {
            id: item.medicineId,
            stockQuantity: { gte: item.quantity },
          },
          data: {
            stockQuantity: { decrement: item.quantity },
          },
        })

        if (result.count !== 1) {
          const error = new Error(
            `Insufficient stock for ${item.name} to reactivate this cancelled order.`
          )
          error.statusCode = 400
          throw error
        }
      }
    }

    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: {
        orderStatus: nextStatus,
      },
      include: {
        items: true,
        customer: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            address: true,
          },
        },
      },
    })

    return formatAdminOrder(updatedOrder)
  })
}
