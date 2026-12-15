
import express from 'express'

import {
  createOrder,
  getMyOrders,
  getMyOrderById,
  getAllOrders,
  getAdminOrderById,
  updateAdminOrderStatus,
} from '../controllers/orderController.js'

import { adminOnly, protect } from '../middleware/authMiddleware.js'

const router = express.Router()

// All order routes require authentication
router.use(protect)

// Admin order management routes
router.get('/admin', adminOnly, getAllOrders)
router.get('/admin/:id', adminOnly, getAdminOrderById)
router.patch('/admin/:id/status', adminOnly, updateAdminOrderStatus)

// Customer order routes
router.post('/', createOrder)
router.get('/my-orders', getMyOrders)
router.get('/my-orders/:id', getMyOrderById)

export default router
