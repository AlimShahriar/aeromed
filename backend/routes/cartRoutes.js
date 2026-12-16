import express from 'express'
import { protect } from '../middleware/authMiddleware.js'
import {
  getCart,
  mergeCart,
  replaceCart,
  updateCartItem,
  removeCartItem,
} from '../controllers/cartController.js'

const router = express.Router()

router.use(protect)
router.get('/', getCart)
router.put('/', replaceCart)
router.post('/merge', mergeCart)
router.patch('/:medicineId', updateCartItem)
router.delete('/:medicineId', removeCartItem)

export default router
