import prisma from '../config/prisma.js'
import {
  createCustomerOrder,
  findAdminOrderById,
  listAdminOrders,
  updateOrderStatusByAdmin,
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
    if (error.code !== 'VERIFICATION_REQUIRED') {
      console.error('Order creation error:', error.message)
    }

    return res.status(error.statusCode || 400).json({
      message: error.message || 'Unable to place your order.',
      ...(error.code ? { code: error.code } : {}),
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

// Admin: list all customer orders
export async function getAllOrders(req, res) {
  try {
    const query = String(req.query.q || '').trim()
    const status = String(req.query.status || 'all').trim()

    const data = await listAdminOrders({ query, status })

    return res.json(data)
  } catch (error) {
    console.error('Admin order retrieval error:', error.message)

    return res.status(error.statusCode || 500).json({
      message: error.statusCode ? error.message : 'Unable to retrieve orders.',
    })
  }
}

// Admin: retrieve any order by ID
export async function getAdminOrderById(req, res) {
  try {
    const { id } = req.params

    if (typeof id !== 'string' || !id.trim()) {
      return res.status(400).json({
        message: 'Invalid order ID.',
      })
    }

    const order = await findAdminOrderById(id)

    if (!order) {
      return res.status(404).json({
        message: 'Order not found.',
      })
    }

    return res.json({ order })
  } catch (error) {
    console.error('Admin order detail error:', error.message)

    return res.status(500).json({
      message: 'Unable to retrieve this order.',
    })
  }
}

// Admin: update an order's status
export async function updateAdminOrderStatus(req, res) {
  try {
    const { id } = req.params
    const nextStatus = req.body?.orderStatus ?? req.body?.status

    if (typeof id !== 'string' || !id.trim()) {
      return res.status(400).json({
        message: 'Invalid order ID.',
      })
    }

    if (typeof nextStatus !== 'string' || !nextStatus.trim()) {
      return res.status(400).json({
        message: 'Order status is required.',
      })
    }

    const order = await updateOrderStatusByAdmin(id, nextStatus.trim())

    return res.json({
      message: 'Order status updated successfully.',
      order,
    })
  } catch (error) {
    console.error('Admin order status update error:', error.message)

    return res.status(error.statusCode || 500).json({
      message: error.statusCode
        ? error.message
        : 'Unable to update order status.',
    })
  }
}
