
import mongoose from 'mongoose'

import {
  searchMedicines,
  getInventory,
  updateInventory,
} from '../services/medicineService.js'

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

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: 'Invalid medicine ID.',
      })
    }

    const allowedFields = [
      'price',
      'stockQuantity',
      'requiresPrescription',
      'isActive',
    ]

    const updates = {}
    const submittedFields = Object.keys(req.body || {})

    if (submittedFields.length === 0) {
      return res.status(400).json({
        message: 'No inventory updates provided.',
      })
    }

    for (const field of submittedFields) {
      if (!allowedFields.includes(field)) {
        return res.status(400).json({
          message: `Field "${field}" cannot be updated here.`,
        })
      }
    }

    if (Object.hasOwn(req.body, 'price')) {
      const price = req.body.price

      if (
        price !== null &&
        (typeof price !== 'number' ||
          !Number.isFinite(price) ||
          price < 0)
      ) {
        return res.status(400).json({
          message: 'Price must be a non-negative number or null.',
        })
      }

      updates.price = price
    }

    if (Object.hasOwn(req.body, 'stockQuantity')) {
      const stock = req.body.stockQuantity

      if (
        typeof stock !== 'number' ||
        !Number.isInteger(stock) ||
        stock < 0
      ) {
        return res.status(400).json({
          message: 'Stock quantity must be a non-negative integer.',
        })
      }

      updates.stockQuantity = stock
    }

    if (Object.hasOwn(req.body, 'requiresPrescription')) {
      const value = req.body.requiresPrescription

      if (value !== null && typeof value !== 'boolean') {
        return res.status(400).json({
          message: 'Prescription status must be true, false, or null.',
        })
      }

      updates.requiresPrescription = value
    }

    if (Object.hasOwn(req.body, 'isActive')) {
      if (typeof req.body.isActive !== 'boolean') {
        return res.status(400).json({
          message: 'isActive must be true or false.',
        })
      }

      updates.isActive = req.body.isActive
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
