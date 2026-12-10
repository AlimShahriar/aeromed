
import Medicine from '../models/Medicine.js'

export async function searchMedicines(
  query = '',
  category = '',
  limit = 20,
  offset = 0
) {
  const filter = { isActive: true }

  if (query) {
    filter.$or = [
      { name: { $regex: query, $options: 'i' } },
      { genericName: { $regex: query, $options: 'i' } },
      { manufacturer: { $regex: query, $options: 'i' } },
      { strength: { $regex: query, $options: 'i' } },
      { dosageForm: { $regex: query, $options: 'i' } },
      { category: { $regex: query, $options: 'i' } },
    ]
  }

  if (category && category !== 'All') {
    filter.category = category
  }

  const [medicines, total] = await Promise.all([
    Medicine.find(filter)
      .sort({ name: 1 })
      .skip(offset)
      .limit(limit)
      .lean(),

    Medicine.countDocuments(filter),
  ])

  return { medicines, total, limit, offset }
}

// Admin: retrieve all medicines, including inactive ones
export async function getInventory(
  query = '',
  limit = 20,
  offset = 0
) {
  const filter = {}

  if (query) {
    filter.$or = [
      { name: { $regex: query, $options: 'i' } },
      { genericName: { $regex: query, $options: 'i' } },
      { manufacturer: { $regex: query, $options: 'i' } },
      { strength: { $regex: query, $options: 'i' } },
    ]
  }

  const [medicines, total] = await Promise.all([
    Medicine.find(filter)
      .sort({ name: 1 })
      .skip(offset)
      .limit(limit)
      .lean(),

    Medicine.countDocuments(filter),
  ])

  return { medicines, total, limit, offset }
}

// Admin: update inventory fields
export async function updateInventory(medicineId, updates) {
  return Medicine.findByIdAndUpdate(
    medicineId,
    { $set: updates },
    {
      new: true,
      runValidators: true,
    }
  )
}
