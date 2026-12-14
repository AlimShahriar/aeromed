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

      if (medicine.requiresPrescription !== false) {
        throw new Error(
          `${medicine.name} cannot be ordered until its prescription status is verified.`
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
          requiresPrescription: false,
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
