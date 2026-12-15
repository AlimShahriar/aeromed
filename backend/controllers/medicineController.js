
import {
  searchMedicines,
  getInventory,
  updateInventory,
} from '../services/medicineService.js'

export const MAX_MEDICINE_PRICE = 99999999.99

export function validateInventoryUpdatePayload(body) {
  const allowedFields = [
    'price',
    'stockQuantity',
    'isActive',
  ]

  const updates = {}
  const submittedFields = Object.keys(body || {})

  if (submittedFields.length === 0) {
    return { error: 'No inventory updates provided.' }
  }

  for (const field of submittedFields) {
    if (!allowedFields.includes(field)) {
      return { error: `Field "${field}" cannot be updated here.` }
    }
  }

  if (Object.hasOwn(body, 'price')) {
    const price = body.price

    if (
      price !== null &&
      (typeof price !== 'number' ||
        !Number.isFinite(price) ||
        price < 0 ||
        price > MAX_MEDICINE_PRICE)
    ) {
      return {
        error: `Price must be null or a non-negative number up to ${MAX_MEDICINE_PRICE}.`,
      }
    }

    updates.price = price
  }

  if (Object.hasOwn(body, 'stockQuantity')) {
    const stock = body.stockQuantity

    if (
      typeof stock !== 'number' ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      return { error: 'Stock quantity must be a non-negative integer.' }
    }

    updates.stockQuantity = stock
  }

  if (Object.hasOwn(body, 'isActive')) {
    if (typeof body.isActive !== 'boolean') {
      return { error: 'isActive must be true or false.' }
    }

    updates.isActive = body.isActive
  }

  return { updates }
}

export async function getMedicines(req, res) {
  try {
    const query = String(req.query.q || '').trim()
    const category = String(req.query.category || '').trim()

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      50
    )

    const offset = Math.max(
      parseInt(req.query.offset, 10) || 0,
      0
    )

    const data = await searchMedicines(
      query,
      category,
      limit,
      offset
    )

    res.json(data)
  } catch (error) {
    console.error('Medicine retrieval error:', error.message)

    res.status(500).json({
      message: 'Unable to retrieve medicines right now.',
    })
  }
}

// Admin: get inventory
export async function getAdminInventory(req, res) {
  try {
    const query = String(req.query.q || '').trim()

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      50
    )

    const offset = Math.max(
      parseInt(req.query.offset, 10) || 0,
      0
    )

    const data = await getInventory(query, limit, offset)

    res.json(data)
  } catch (error) {
    console.error('Inventory retrieval error:', error.message)

    res.status(500).json({
      message: 'Unable to retrieve inventory.',
    })
  }
}

// Admin: update a medicine's inventory
export async function updateMedicineInventory(req, res) {
  try {
    const { id } = req.params

    if (typeof id !== 'string' || !id.trim()) {
      return res.status(400).json({
        message: 'Invalid medicine ID.',
      })
    }

    const { updates, error } = validateInventoryUpdatePayload(req.body)

    if (error) {
      return res.status(400).json({ message: error })
    }

    const medicine = await updateInventory(id, updates)

    if (!medicine) {
      return res.status(404).json({
        message: 'Medicine not found.',
      })
    }

    return res.json({
      message: 'Inventory updated successfully.',
      medicine,
    })
  } catch (error) {
    console.error('Inventory update error:', error.message)

    return res.status(500).json({
      message: 'Unable to update inventory.',
    })
  }
}
