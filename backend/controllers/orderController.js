
import mongoose from 'mongoose'

import Order from '../models/Order.js'
import { createCustomerOrder } from '../services/orderService.js'

// Customer: create an order
export async function createOrder(req, res) {
  try {
    const order = await createCustomerOrder({
      customerId: req.user._id,
      items: req.body.items,
      deliveryAddress: req.body.deliveryAddress,
      paymentMethod: req.body.paymentMethod,
      notes: req.body.notes || '',
    })

    return res.status(201).json({
      message: 'Your order has been placed successfully.',
      order,
    })
  } catch (error) {
    console.error('Order creation error:', error.message)

    return res.status(400).json({
      message: error.message || 'Unable to place your order.',
    })
  }
}

// Customer: retrieve their own orders
export async function getMyOrders(req, res) {
  try {
    const orders = await Order.find({
      customer: req.user._id,
    })
      .sort({ createdAt: -1 })
      .lean()

    return res.json({
      orders,
      total: orders.length,
    })
  } catch (error) {
    console.error('Customer order retrieval error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve your orders.',
    })
  }
}

// Customer: retrieve one of their own orders
export async function getMyOrderById(req, res) {
  try {
    const { id } = req.params

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: 'Invalid order ID.',
      })
    }

    const order = await Order.findOne({
      _id: id,
      customer: req.user._id,
    }).lean()

    if (!order) {
      return res.status(404).json({
        message: 'Order not found.',
      })
    }

    return res.json({ order })
  } catch (error) {
    console.error('Order retrieval error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve this order.',
    })
  }
}
