
import { searchMedicines } from '../services/medicineService.js'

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
