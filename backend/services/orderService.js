
import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'

import Medicine from '../models/Medicine.js'
import Order from '../models/Order.js'

const DELIVERY_FEE = 0

export async function createCustomerOrder({
  customerId,
  items,
  deliveryAddress,
  paymentMethod = 'cash_on_delivery',
  notes = '',
}) {
  if (!mongoose.Types.ObjectId.isValid(customerId)) {
    throw new Error('Invalid customer account.')
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Your cart is empty.')
  }

  if (!deliveryAddress?.trim()) {
    throw new Error('A delivery address is required.')
  }

  if (paymentMethod !== 'cash_on_delivery') {
    throw new Error('Online payment is not available yet.')
  }

  // Combine duplicate medicine entries.
  const quantities = new Map()

  for (const item of items) {
    const medicineId = String(item.medicineId || '')
    const quantity = item.quantity

    if (!mongoose.Types.ObjectId.isValid(medicineId)) {
      throw new Error('Invalid medicine in your cart.')
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new Error('Medicine quantities must be positive whole numbers.')
    }

    const currentQuantity = quantities.get(medicineId) || 0
    quantities.set(medicineId, currentQuantity + quantity)
  }

  const medicineIds = [...quantities.keys()]

  const medicines = await Medicine.find({
    _id: { $in: medicineIds },
  }).lean()

  const medicineMap = new Map(
    medicines.map((medicine) => [
      String(medicine._id),
      medicine,
    ])
  )

  const orderItems = []
  let subtotal = 0

  // Validate every medicine before changing inventory.
  for (const [medicineId, quantity] of quantities) {
    const medicine = medicineMap.get(medicineId)

    if (!medicine || !medicine.isActive) {
      throw new Error('One or more medicines are unavailable.')
    }

    if (medicine.price === null || medicine.price === undefined) {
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

    const unitPrice = medicine.price
    const itemSubtotal = Math.round(unitPrice * quantity * 100) / 100

    orderItems.push({
      medicine: medicine._id,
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

  // Atomically decrement each medicine's stock.
  // The price and availability conditions prevent stale-cart purchases.
  const decrementedItems = []

  try {
    for (const [medicineId, quantity] of quantities) {
      const medicine = medicineMap.get(medicineId)

      const updatedMedicine = await Medicine.findOneAndUpdate(
        {
          _id: medicineId,
          isActive: true,
          price: medicine.price,
          requiresPrescription: false,
          stockQuantity: { $gte: quantity },
        },
        {
          $inc: { stockQuantity: -quantity },
        },
        { new: true }
      )

      if (!updatedMedicine) {
        throw new Error(
          `Stock or price changed for ${medicine.name}. Please refresh your cart.`
        )
      }

      decrementedItems.push({
        medicineId,
        quantity,
      })
    }

    const totalAmount = Math.round(
      (subtotal + DELIVERY_FEE) * 100
    ) / 100

    const order = new Order({
      orderNumber: `AER-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`,
      customer: customerId,
      items: orderItems,
      deliveryAddress: deliveryAddress.trim(),
      subtotal,
      deliveryFee: DELIVERY_FEE,
      totalAmount,
      paymentMethod,
      paymentStatus: 'unpaid',
      orderStatus: 'pending',
      notes: notes.trim(),
    })

    await order.save()

    return order
  } catch (error) {
    // Restore inventory if any part of order creation fails.
    for (const item of decrementedItems) {
      try {
        await Medicine.updateOne(
          { _id: item.medicineId },
          { $inc: { stockQuantity: item.quantity } }
        )
      } catch (rollbackError) {
        console.error(
          'CRITICAL: Inventory rollback failed:',
          item.medicineId,
          rollbackError.message
        )
      }
    }

    throw error
  }
}
