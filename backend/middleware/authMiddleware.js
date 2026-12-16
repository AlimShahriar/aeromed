import jwt from 'jsonwebtoken'
import prisma from '../config/prisma.js'
import { readCookie } from '../services/authToken.js'

export const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    const cookieToken = readCookie(req.headers.cookie, 'aeromed_access')
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : null
    const token = cookieToken || bearerToken

    if (!token) {
      return res.status(401).json({
        message: 'Not authorized. Please log in.',
      })
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    if (
      decoded.type !== 'access' ||
      typeof decoded.id !== 'string' ||
      typeof decoded.sid !== 'string'
    ) {
      return res.status(401).json({
        message: 'Invalid or expired token.',
      })
    }

    const session = await prisma.authSession.findUnique({
      where: { id: decoded.sid },
      select: {
        userId: true,
        expiresAt: true,
        revokedAt: true,
      },
    })
    if (
      !session ||
      session.userId !== decoded.id ||
      session.revokedAt ||
      session.expiresAt <= new Date()
    ) {
      return res.status(401).json({
        message: 'Invalid or expired token.',
      })
    }

    const user = await prisma.user.findUnique({
      where: {
        id: decoded.id,
      },
    })

    if (!user) {
      return res.status(401).json({
        message: 'User account no longer exists.',
      })
    }

    req.user = user
    next()
  } catch {
    return res.status(401).json({
      message: 'Invalid or expired token.',
    })
  }
}

export const adminOnly = (req, res, next) => {
  if (req.user && ['admin', 'super_admin'].includes(req.user.role)) {
    return next()
  }

  return res.status(403).json({
    message: 'Access denied. Admin privileges required.',
  })
}

export const superAdminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'super_admin') {
    return next()
  }

  return res.status(403).json({
    message: 'Access denied. Super Admin privileges required.',
  })
}
