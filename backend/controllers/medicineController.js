
import {
  searchMedicines,
  getInventory,
  updateInventory,
  createMedicineRecord,
  updateMedicineRecord,
  listMedicineCategories,
  findPublicMedicineById,
} from '../services/medicineService.js'

export const MAX_MEDICINE_PRICE = 99999999.99

export function validateInventoryUpdatePayload(body) {
  const allowedFields = ['price', 'stockQuantity', 'isActive']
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

const medicineTextFieldLimits = {
  name: 160,
  genericName: 160,
  strength: 80,
  dosageForm: 80,
  category: 120,
  description: 2000,
  manufacturer: 160,
}

export function validateMedicinePayload(body, { partial = false } = {}) {
  const allowedFields = [
    ...Object.keys(medicineTextFieldLimits),
    'price',
    'stockQuantity',
    'isActive',
  ]
  const payload = body || {}
  const submittedFields = Object.keys(payload)

  if (submittedFields.length === 0) {
    return { error: 'Provide medicine details to save.' }
  }

  for (const field of submittedFields) {
    if (!allowedFields.includes(field)) {
      return { error: `Field "${field}" cannot be updated here.` }
    }
  }

  const data = {}
  for (const [field, maxLength] of Object.entries(medicineTextFieldLimits)) {
    if (!Object.hasOwn(payload, field)) continue
    if (
      typeof payload[field] !== 'string' ||
      payload[field].trim().length > maxLength ||
      (['name', 'genericName'].includes(field) && !payload[field].trim())
    ) {
      return {
        error: `${field} must be a non-empty string of at most ${maxLength} characters.`,
      }
    }
    data[field] = payload[field].trim()
  }

  if (!partial && (!data.name || !data.genericName)) {
    return { error: 'Medicine name and generic name are required.' }
  }

  const inventoryPayload = Object.fromEntries(
    ['price', 'stockQuantity', 'isActive']
      .filter((field) => Object.hasOwn(payload, field))
      .map((field) => [field, payload[field]])
  )

  if (Object.keys(inventoryPayload).length > 0) {
    const inventory = validateInventoryUpdatePayload(inventoryPayload)
    if (inventory.error) return inventory
    Object.assign(data, inventory.updates)
  }

  return { data }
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

export async function getMedicineCategories(req, res) {
  try {
    const categories = await listMedicineCategories()
    return res.json({ categories })
  } catch (error) {
    console.error('Medicine category retrieval error:', error.message)
    return res.status(500).json({
      message: 'Unable to retrieve medicine categories right now.',
    })
  }
}

export async function getMedicineDetails(req, res) {
  const id = typeof req.params.id === 'string' ? req.params.id.trim() : ''
  if (!id) {
    return res.status(400).json({ message: 'Invalid medicine ID.' })
  }

  try {
    const medicine = await findPublicMedicineById(id)
    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found.' })
    }

    return res.json({ medicine })
  } catch (error) {
    console.error('Medicine detail retrieval error:', error.message)
    return res.status(500).json({
      message: 'Unable to retrieve this medicine right now.',
    })
  }
}

// Admin: get inventory
export async function getAdminInventory(req, res) {
  try {
    const query = String(req.query.q || '').trim()
    const status = String(req.query.status || 'all').trim()

    if (!['all', 'active', 'inactive', 'out-of-stock'].includes(status)) {
      return res.status(400).json({
        message: 'Invalid inventory status filter.',
      })
    }

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      50
    )

    const offset = Math.max(
      parseInt(req.query.offset, 10) || 0,
      0
    )

    const data = await getInventory(query, limit, offset, status)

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

export async function createAdminMedicine(req, res) {
  const { data, error } = validateMedicinePayload(req.body)
  if (error) return res.status(400).json({ message: error })

  try {
    const medicine = await createMedicineRecord(data)
    return res.status(201).json({
      message: 'Medicine created successfully.',
      medicine,
    })
  } catch (error) {
    console.error('Medicine creation error:', error.message)
    return res.status(500).json({ message: 'Unable to create medicine.' })
  }
}

export async function updateAdminMedicine(req, res) {
  if (typeof req.params.id !== 'string' || !req.params.id.trim()) {
    return res.status(400).json({ message: 'Invalid medicine ID.' })
  }

  const { data, error } = validateMedicinePayload(req.body, { partial: true })
  if (error) return res.status(400).json({ message: error })

  try {
    const medicine = await updateMedicineRecord(req.params.id, data)
    if (!medicine) {
      return res.status(404).json({ message: 'Medicine not found.' })
    }

    return res.json({
      message: 'Medicine updated successfully.',
      medicine,
    })
  } catch (error) {
    console.error('Medicine update error:', error.message)
    return res.status(500).json({ message: 'Unable to update medicine.' })
  }
}
