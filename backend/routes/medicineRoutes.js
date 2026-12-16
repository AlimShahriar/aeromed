
import express from 'express'

import {
  getMedicines,
  getAdminInventory,
  updateMedicineInventory,
  createAdminMedicine,
  updateAdminMedicine,
  getMedicineCategories,
  getMedicineDetails,
} from '../controllers/medicineController.js'

import {
  protect,
  adminOnly,
} from '../middleware/authMiddleware.js'

const router = express.Router()

// Public catalogue
router.get('/', getMedicines)
router.get('/categories', getMedicineCategories)
router.get('/:id', getMedicineDetails)

// Admin inventory management
router.get(
  '/admin/inventory',
  protect,
  adminOnly,
  getAdminInventory
)

router.post(
  '/admin',
  protect,
  adminOnly,
  createAdminMedicine
)

router.patch(
  '/admin/:id',
  protect,
  adminOnly,
  updateAdminMedicine
)

router.patch(
  '/:id/inventory',
  protect,
  adminOnly,
  updateMedicineInventory
)

export default router
