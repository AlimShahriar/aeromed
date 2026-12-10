
import express from 'express'

import {
  createOrder,
  getMyOrders,
  getMyOrderById,
} from '../controllers/orderController.js'

import { protect } from '../middleware/authMiddleware.js'

const router = express.Router()

// All order routes require authentication
router.use(protect)

router.post('/', createOrder)
router.get('/my-orders', getMyOrders)
router.get('/my-orders/:id', getMyOrderById)

export default router
