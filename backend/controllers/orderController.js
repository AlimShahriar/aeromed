import prisma from '../config/prisma.js'
import {
  createCustomerOrder,
} from '../services/orderService.js'

function formatOrder(order) {
  return {
    ...order,
    _id: order.id,
    customer: order.customerId,
    subtotal: Number(order.subtotal),
    deliveryFee: Number(order.deliveryFee),
    totalAmount: Number(order.totalAmount),
    items: order.items.map((item) => ({
      ...item,
      _id: item.id,
      medicine: item.medicineId,
      unitPrice: Number(item.unitPrice),
      subtotal: Number(item.subtotal),
    })),
  }
}

// Customer: create an order
export async function createOrder(req, res) {
  try {
    const order = await createCustomerOrder({
      customerId: req.user.id,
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
    const orders = await prisma.order.findMany({
      where: {
        customerId: req.user.id,
      },
      include: {
        items: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return res.json({
      orders: orders.map(formatOrder),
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

    if (typeof id !== 'string' || !id.trim()) {
      return res.status(400).json({
        message: 'Invalid order ID.',
      })
    }

    const order = await prisma.order.findFirst({
      where: {
        id,
        customerId: req.user.id,
      },
      include: {
        items: true,
      },
    })

    if (!order) {
      return res.status(404).json({
        message: 'Order not found.',
      })
    }

    return res.json({
      order: formatOrder(order),
    })
  } catch (error) {
    console.error('Order retrieval error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve this order.',
    })
  }
}
