
import express from 'express'

import {
  getMedicines,
  getAdminInventory,
  updateMedicineInventory,
} from '../controllers/medicineController.js'

import {
  protect,
  adminOnly,
} from '../middleware/authMiddleware.js'

const router = express.Router()

// Public catalogue
router.get('/', getMedicines)

// Admin inventory management
router.get(
  '/admin/inventory',
  protect,
  adminOnly,
  getAdminInventory
)

router.patch(
  '/:id/inventory',
  protect,
  adminOnly,
  updateMedicineInventory
)

export default router
