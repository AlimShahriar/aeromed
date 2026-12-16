import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import prisma from '../config/prisma.js'
import {
  sendEmailVerification,
  sendPasswordResetEmail,
} from './emailService.js'
import { sendAlphaSms } from './smsService.js'

const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000
const PHONE_OTP_TTL_MS = 5 * 60 * 1000
const RESEND_COOLDOWN_MS = 60 * 1000
const MAX_PHONE_OTP_ATTEMPTS = 5

export class VerificationError extends Error {
  constructor(message, statusCode = 400, code = 'VERIFICATION_FAILED', retryAfter) {
    super(message)
    this.name = 'VerificationError'
    this.statusCode = statusCode
    this.code = code
    this.retryAfter = retryAfter
  }
}

export function normalizeBangladeshPhone(value) {
  if (typeof value !== 'string' || !/^[+\d\s().-]+$/.test(value.trim())) {
    throw new VerificationError('Enter a valid Bangladesh mobile number.')
  }

  let digits = value.replace(/\D/g, '')
  if (digits.startsWith('880')) digits = digits.slice(3)
  else if (digits.startsWith('0')) digits = digits.slice(1)

  if (!/^1[3-9]\d{8}$/.test(digits)) {
    throw new VerificationError('Enter a valid Bangladesh mobile number.')
  }

  return {
    normalized: `+880${digits}`,
    smsNumber: `880${digits}`,
    variants: [`+880${digits}`, `880${digits}`, `0${digits}`],
  }
}

export function hashVerificationToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export function generateVerificationToken() {
  return crypto.randomBytes(32).toString('base64url')
}

export function generatePhoneOtp() {
  return String(crypto.randomInt(100000, 1000000))
}

export function hashPhoneOtp(userId, phone, otp, secret = process.env.JWT_SECRET) {
  if (!secret) throw new Error('JWT_SECRET is required to hash phone OTPs.')
  return crypto
    .createHmac('sha256', secret)
    .update(`${userId}\0${phone}\0${otp}`)
    .digest('hex')
}

export function maskBangladeshPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '')
  return digits.length < 4 ? 'your number' : `****${digits.slice(-4)}`
}

function retryAfterSeconds(sentAt, now) {
  return Math.max(
    1,
    Math.ceil((sentAt.getTime() + RESEND_COOLDOWN_MS - now.getTime()) / 1000),
  )
}

async function reserveResend({
  userId,
  verifiedField,
  sentField,
  data,
  now,
  alreadyVerifiedMessage,
}) {
  const cutoff = new Date(now.getTime() - RESEND_COOLDOWN_MS)
  const result = await prisma.user.updateMany({
    where: {
      id: userId,
      ...(verifiedField ? { [verifiedField]: null } : {}),
      OR: [{ [sentField]: null }, { [sentField]: { lte: cutoff } }],
    },
    data,
  })

  if (result.count === 1) return

  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      ...(verifiedField ? { [verifiedField]: true } : {}),
      [sentField]: true,
    },
  })
  if (!current) throw new VerificationError('Account not found.', 404, 'ACCOUNT_NOT_FOUND')
  if (verifiedField && current[verifiedField]) {
    throw new VerificationError(alreadyVerifiedMessage, 409, 'ALREADY_VERIFIED')
  }
  if (current[sentField]) {
    throw new VerificationError(
      'Please wait before requesting another verification message.',
      429,
      'RESEND_COOLDOWN',
      retryAfterSeconds(current[sentField], now),
    )
  }

  throw new VerificationError('Unable to request verification. Please try again.', 409)
}

function isUniqueConstraintError(error) {
  return error?.code === 'P2002'
}

export async function sendEmailVerificationForUser(user) {
  if (user.emailVerifiedAt) {
    throw new VerificationError('Email address is already verified.', 409, 'ALREADY_VERIFIED')
  }

  const now = new Date()
  const token = generateVerificationToken()
  await reserveResend({
    userId: user.id,
    verifiedField: 'emailVerifiedAt',
    sentField: 'emailVerificationSentAt',
    data: {
      emailVerificationTokenHash: hashVerificationToken(token),
      emailVerificationExpiresAt: new Date(now.getTime() + EMAIL_VERIFICATION_TTL_MS),
      emailVerificationSentAt: now,
    },
    now,
    alreadyVerifiedMessage: 'Email address is already verified.',
  })

  try {
    await sendEmailVerification({ email: user.email, name: user.name, token })
  } catch {
    throw new VerificationError(
      'The verification email could not be sent. Please try again later.',
      503,
      'EMAIL_DELIVERY_FAILED',
    )
  }
}

export async function verifyEmailToken(token) {
  if (typeof token !== 'string' || token.length < 32 || token.length > 128) {
    throw new VerificationError('Verification link is invalid or expired.')
  }

  const now = new Date()
  const tokenHash = hashVerificationToken(token)
  const user = await prisma.user.findFirst({
    where: {
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpiresAt: { gt: now },
      emailVerifiedAt: null,
    },
    select: { id: true },
  })
  if (!user) {
    throw new VerificationError('Verification link is invalid or expired.')
  }

  const result = await prisma.user.updateMany({
    where: {
      id: user.id,
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpiresAt: { gt: now },
      emailVerifiedAt: null,
    },
    data: {
      emailVerifiedAt: now,
      emailVerificationTokenHash: null,
      emailVerificationExpiresAt: null,
    },
  })

  if (result.count !== 1) {
    throw new VerificationError('Verification link is invalid or expired.')
  }

  return prisma.user.findUnique({ where: { id: user.id } })
}

export async function requestPasswordReset(email) {
  const normalizedEmail =
    typeof email === 'string' ? email.trim().toLowerCase() : ''
  if (!normalizedEmail) return

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, email: true, name: true, passwordResetSentAt: true },
  })
  if (!user) return

  const now = new Date()
  const token = generateVerificationToken()
  try {
    await reserveResend({
      userId: user.id,
      verifiedField: null,
      sentField: 'passwordResetSentAt',
      data: {
        passwordResetTokenHash: hashVerificationToken(token),
        passwordResetExpiresAt: new Date(now.getTime() + PASSWORD_RESET_TTL_MS),
        passwordResetSentAt: now,
      },
      now,
    })
  } catch (error) {
    if (error.code === 'RESEND_COOLDOWN') return
    throw error
  }

  try {
    await sendPasswordResetEmail({ email: user.email, name: user.name, token })
  } catch {
    throw new VerificationError(
      'Password reset email delivery failed.',
      503,
      'EMAIL_DELIVERY_FAILED',
    )
  }
}

export async function resetPasswordWithToken(token, password) {
  if (typeof token !== 'string' || token.length < 32 || token.length > 128) {
    throw new VerificationError('Password reset link is invalid or expired.')
  }
  if (typeof password !== 'string' || password.length < 8) {
    throw new VerificationError('Password must contain at least 8 characters.')
  }

  const now = new Date()
  const tokenHash = hashVerificationToken(token)
  const user = await prisma.user.findFirst({
    where: {
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { gt: now },
    },
    select: { id: true },
  })
  if (!user) {
    throw new VerificationError('Password reset link is invalid or expired.')
  }

  const passwordHash = await bcrypt.hash(password, 12)
  await prisma.$transaction(async (tx) => {
    const result = await tx.user.updateMany({
      where: {
        id: user.id,
        passwordResetTokenHash: tokenHash,
        passwordResetExpiresAt: { gt: now },
      },
      data: {
        password: passwordHash,
        passwordResetTokenHash: null,
        passwordResetExpiresAt: null,
        passwordResetSentAt: null,
      },
    })
    if (result.count !== 1) {
      throw new VerificationError('Password reset link is invalid or expired.')
    }
    await tx.authSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: now },
    })
  })
}

export async function sendPhoneVerificationOtp(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new VerificationError('Account not found.', 404, 'ACCOUNT_NOT_FOUND')
  if (user.phoneVerifiedAt) {
    throw new VerificationError('Phone number is already verified.', 409, 'ALREADY_VERIFIED')
  }

  const { normalized, smsNumber } = normalizeBangladeshPhone(user.phone)
  const duplicate = await prisma.user.findFirst({
    where: {
      id: { not: userId },
      OR: [
        { phoneNormalized: normalized },
        { phone: { in: normalizeBangladeshPhone(user.phone).variants } },
      ],
    },
    select: { id: true },
  })
  if (duplicate) {
    throw new VerificationError(
      'This phone number is linked to another account.',
      409,
      'PHONE_ALREADY_REGISTERED',
    )
  }

  const now = new Date()
  const otp = generatePhoneOtp()
  const otpHash = hashPhoneOtp(userId, normalized, otp)
  try {
    await reserveResend({
      userId,
      verifiedField: 'phoneVerifiedAt',
      sentField: 'phoneOtpSentAt',
      data: {
        phoneNormalized: normalized,
        phoneOtpHash: otpHash,
        phoneOtpExpiresAt: new Date(now.getTime() + PHONE_OTP_TTL_MS),
        phoneOtpSentAt: now,
        phoneOtpAttempts: 0,
      },
      now,
      alreadyVerifiedMessage: 'Phone number is already verified.',
    })
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new VerificationError(
        'This phone number is linked to another account.',
        409,
        'PHONE_ALREADY_REGISTERED',
      )
    }
    throw error
  }

  try {
    await sendAlphaSms({
      to: smsNumber,
      message: `Your AeroMed verification code is ${otp}. It expires in 5 minutes.`,
    })
  } catch (error) {
    await prisma.user.updateMany({
      where: { id: userId, phoneOtpHash: otpHash },
      data: {
        phoneOtpHash: null,
        phoneOtpExpiresAt: null,
        phoneOtpAttempts: 0,
      },
    })
    throw new VerificationError(
      error.code === 'SMS_NOT_CONFIGURED'
        ? 'SMS delivery is not configured.'
        : 'The verification code could not be sent. Please try again later.',
      error.code === 'SMS_NOT_CONFIGURED' ? 503 : 502,
      error.code || 'SMS_DELIVERY_FAILED',
    )
  }

  return { phone: maskBangladeshPhone(normalized) }
}

export async function verifyPhoneOtp(userId, otp) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw new VerificationError('Account not found.', 404, 'ACCOUNT_NOT_FOUND')
  if (user.phoneVerifiedAt) {
    throw new VerificationError('Phone number is already verified.', 409, 'ALREADY_VERIFIED')
  }

  const now = new Date()
  if (
    !user.phoneOtpHash ||
    !user.phoneOtpExpiresAt ||
    user.phoneOtpExpiresAt <= now
  ) {
    throw new VerificationError('Verification code is invalid or expired.')
  }
  if (user.phoneOtpAttempts >= MAX_PHONE_OTP_ATTEMPTS) {
    throw new VerificationError(
      'Too many incorrect codes. Request a new code.',
      429,
      'OTP_ATTEMPTS_EXHAUSTED',
    )
  }

  const normalized = user.phoneNormalized || normalizeBangladeshPhone(user.phone).normalized
  const candidateHash =
    typeof otp === 'string' && /^\d{6}$/.test(otp)
      ? hashPhoneOtp(userId, normalized, otp)
      : ''
  const candidateBuffer = Buffer.from(candidateHash, 'hex')
  const storedBuffer = Buffer.from(user.phoneOtpHash, 'hex')
  const matches =
    candidateBuffer.length === 32 &&
    storedBuffer.length === 32 &&
    crypto.timingSafeEqual(candidateBuffer, storedBuffer)

  if (matches) {
    const result = await prisma.user.updateMany({
      where: {
        id: userId,
        phoneOtpHash: user.phoneOtpHash,
        phoneOtpExpiresAt: { gt: now },
        phoneOtpAttempts: { lt: MAX_PHONE_OTP_ATTEMPTS },
        phoneVerifiedAt: null,
      },
      data: {
        phoneVerifiedAt: now,
        phoneOtpHash: null,
        phoneOtpExpiresAt: null,
        phoneOtpAttempts: 0,
      },
    })
    if (result.count === 1) return { phoneVerified: true }
    throw new VerificationError('Verification code is invalid or expired.')
  }

  const result = await prisma.user.updateMany({
    where: {
      id: userId,
      phoneOtpHash: user.phoneOtpHash,
      phoneOtpExpiresAt: { gt: now },
      phoneOtpAttempts: { lt: MAX_PHONE_OTP_ATTEMPTS },
      phoneVerifiedAt: null,
    },
    data: { phoneOtpAttempts: { increment: 1 } },
  })
  if (result.count !== 1) {
    throw new VerificationError('Verification code is invalid or expired.')
  }
  if (user.phoneOtpAttempts + 1 >= MAX_PHONE_OTP_ATTEMPTS) {
    throw new VerificationError(
      'Too many incorrect codes. Request a new code.',
      429,
      'OTP_ATTEMPTS_EXHAUSTED',
    )
  }
  throw new VerificationError('Verification code is incorrect.')
}
