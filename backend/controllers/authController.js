import prisma from '../config/prisma.js'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'node:crypto'
import {
  clearSessionCookies,
  generateRefreshToken,
  generateToken,
  hashToken,
  publicUser,
  readCookie,
  setSessionCookies,
} from '../services/authToken.js'
import {
  normalizeBangladeshPhone,
  sendEmailVerificationForUser,
} from '../services/accountVerificationService.js'

export async function issueSession(res, user) {
  const session = await prisma.authSession.create({
    data: {
      userId: user.id,
      tokenHash: crypto.randomUUID(),
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  })

  const refreshToken = generateRefreshToken(user, session.id)
  await prisma.authSession.update({
    where: { id: session.id },
    data: { tokenHash: hashToken(refreshToken) },
  })

  setSessionCookies(res, generateToken(user, session.id), refreshToken)
  return refreshToken
}

// Get logged-in user
export const getMe = async (req, res) => {
  return res.status(200).json({
    user: publicUser(req.user),
  })
}

// Register customer
export const registerUser = async (req, res) => {
  try {
    const { name, email, phone, address, password } = req.body

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof phone !== 'string' ||
      typeof address !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !address.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Please provide all required fields.',
      })
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: 'Password must contain at least 8 characters.',
      })
    }

    const normalizedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: 'Enter a valid email address.' })
    }

    let phoneDetails
    try {
      phoneDetails = normalizeBangladeshPhone(phone)
    } catch (error) {
      return res.status(400).json({ message: error.message })
    }
    const normalizedPhone = phoneDetails.normalized

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (existingUser) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      })
    }

    const existingPhone = await prisma.user.findFirst({
      where: {
        OR: [
          { phoneNormalized: normalizedPhone },
          { phone: { in: phoneDetails.variants } },
        ],
      },
      select: { id: true },
    })
    if (existingPhone) {
      return res.status(409).json({
        message: 'An account with this phone number already exists.',
      })
    }

    const hashedPassword = await bcrypt.hash(password, 12)

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        phone: normalizedPhone,
        phoneNormalized: normalizedPhone,
        address: address.trim(),
        password: hashedPassword,
        role: 'customer',
      },
    })

    await issueSession(res, user)

    let verificationEmailAccepted = true
    try {
      await sendEmailVerificationForUser(user)
    } catch (error) {
      if (error.code !== 'EMAIL_DELIVERY_FAILED') throw error
      verificationEmailAccepted = false
    }

    return res.status(201).json({
      message: verificationEmailAccepted
        ? 'Account created. A verification email request was accepted; check your inbox.'
        : 'Account created, but the verification email request failed. Request another from your profile.',
      verificationEmailAccepted,
      user: publicUser(user),
    })
  } catch (error) {
    console.error('Registration error:', error.message)

    if (error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target)
        ? error.meta.target.join(',')
        : String(error.meta?.target || '')
      if (target.includes('phoneNormalized')) {
        return res.status(409).json({
          message: 'An account with this phone number already exists.',
        })
      }
      return res.status(409).json({
        message: 'An account with this email already exists.',
      })
    }

    return res.status(500).json({
      message: 'Registration failed.',
    })
  }
}

// Login user
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body || {}

    if (
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: 'Please provide email and password.',
      })
    }

    const user = await prisma.user.findUnique({
      where: {
        email: email.trim().toLowerCase(),
      },
    })

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      })
    }

    await issueSession(res, user)

    return res.status(200).json({
      message: 'Login successful.',
      user: publicUser(user),
    })
  } catch (error) {
    console.error('Login error:', error.message)

    return res.status(500).json({
      message: 'Login failed.',
    })
  }
}

export const refreshSession = async (req, res) => {
  const refreshToken = readCookie(req.headers.cookie, 'aeromed_refresh')
  if (!refreshToken) {
    clearSessionCookies(res)
    return res.status(401).json({ message: 'Session expired. Please log in again.' })
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET)
    if (decoded.type !== 'refresh' || !decoded.sid) {
      throw new Error('Invalid refresh session')
    }

    const session = await prisma.authSession.findUnique({
      where: { id: decoded.sid },
    })

    if (
      !session ||
      session.userId !== decoded.id ||
      session.revokedAt ||
      session.expiresAt <= new Date() ||
      session.tokenHash !== hashToken(refreshToken)
    ) {
      clearSessionCookies(res)
      return res.status(401).json({ message: 'Session expired. Please log in again.' })
    }

    const revoked = await prisma.authSession.updateMany({
      where: { id: session.id, revokedAt: null },
      data: { revokedAt: new Date() },
    })

    if (revoked.count !== 1) {
      clearSessionCookies(res)
      return res.status(401).json({ message: 'Session expired. Please log in again.' })
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.id } })
    if (!user) {
      clearSessionCookies(res)
      return res.status(401).json({ message: 'User account no longer exists.' })
    }

    await issueSession(res, user)
    return res.status(200).json({ user: publicUser(user) })
  } catch {
    clearSessionCookies(res)
    return res.status(401).json({ message: 'Session expired. Please log in again.' })
  }
}

export const logoutUser = async (req, res) => {
  const accessToken =
    readCookie(req.headers.cookie, 'aeromed_access') ||
    (req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice('Bearer '.length)
      : null)
  const refreshToken = readCookie(req.headers.cookie, 'aeromed_refresh')
  const sessionOwners = new Map()

  for (const token of [accessToken, refreshToken]) {
    if (!token) continue

    let decoded
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET)
    } catch {
      continue
    }

    if (
      !['access', 'refresh'].includes(decoded.type) ||
      typeof decoded.sid !== 'string' ||
      typeof decoded.id !== 'string'
    ) {
      continue
    }

    sessionOwners.set(decoded.sid, decoded.id)
  }

  for (const [sessionId, userId] of sessionOwners) {
    await prisma.authSession.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    })
  }

  clearSessionCookies(res)
  return res.status(200).json({ message: 'Logged out successfully.' })
}

export const updateProfile = async (req, res) => {
  const allowed = {}
  for (const field of ['name', 'phone', 'address']) {
    if (req.body?.[field] !== undefined) {
      if (typeof req.body[field] !== 'string' || !req.body[field].trim()) {
        return res.status(400).json({ message: `${field} must be a non-empty string.` })
      }
      allowed[field] = req.body[field].trim()
    }
  }

  if (allowed.phone) {
    let phoneDetails
    try {
      phoneDetails = normalizeBangladeshPhone(allowed.phone)
    } catch (error) {
      return res.status(400).json({ message: error.message })
    }
    const normalizedPhone = phoneDetails.normalized

    const duplicate = await prisma.user.findFirst({
      where: {
        id: { not: req.user.id },
        OR: [
          { phoneNormalized: normalizedPhone },
          { phone: { in: phoneDetails.variants } },
        ],
      },
      select: { id: true },
    })
    if (duplicate) {
      return res.status(409).json({
        message: 'An account with this phone number already exists.',
      })
    }

    const currentPhone = req.user.phoneNormalized ||
      (() => {
        try {
          return normalizeBangladeshPhone(req.user.phone).normalized
        } catch {
          return null
        }
      })()
    allowed.phone = normalizedPhone
    allowed.phoneNormalized = normalizedPhone
    if (normalizedPhone !== currentPhone) {
      allowed.phoneVerifiedAt = null
      allowed.phoneOtpHash = null
      allowed.phoneOtpExpiresAt = null
      allowed.phoneOtpAttempts = 0
    }
  }

  if (Object.keys(allowed).length === 0) {
    return res.status(400).json({ message: 'No profile fields were provided.' })
  }

  let user
  try {
    user = await prisma.user.update({
      where: { id: req.user.id },
      data: allowed,
    })
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        message: 'An account with this phone number already exists.',
      })
    }
    throw error
  }

  return res.status(200).json({ user: publicUser(user) })
}
