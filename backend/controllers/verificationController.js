import prisma from '../config/prisma.js'
import { publicUser } from '../services/authToken.js'
import {
  requestPasswordReset,
  resetPasswordWithToken,
  sendEmailVerificationForUser,
  sendPhoneVerificationOtp,
  VerificationError,
  verifyEmailToken,
  verifyPhoneOtp,
} from '../services/accountVerificationService.js'

function respondWithError(res, error, fallback) {
  const statusCode = error instanceof VerificationError
    ? error.statusCode
    : 500
  const message = error instanceof VerificationError
    ? error.message
    : fallback

  if (error.retryAfter) {
    res.setHeader('Retry-After', String(error.retryAfter))
  }

  return res.status(statusCode).json({
    message,
    ...(error.code ? { code: error.code } : {}),
    ...(error.retryAfter ? { retryAfter: error.retryAfter } : {}),
  })
}

export async function resendEmailVerification(req, res) {
  try {
    await sendEmailVerificationForUser(req.user)
    return res.json({ message: 'Verification email request accepted.' })
  } catch (error) {
    return respondWithError(res, error, 'Unable to send verification email.')
  }
}

export async function verifyEmail(req, res) {
  try {
    const user = await verifyEmailToken(req.body?.token)
    return res.json({
      message: 'Email address verified.',
      user: publicUser(user),
    })
  } catch (error) {
    return respondWithError(res, error, 'Unable to verify email address.')
  }
}

export async function sendPhoneOtp(req, res) {
  try {
    const result = await sendPhoneVerificationOtp(req.user.id)
    return res.json({
      message: 'SMS request accepted. Enter the code if you receive it.',
      phone: result.phone,
    })
  } catch (error) {
    return respondWithError(res, error, 'Unable to send verification code.')
  }
}

export async function verifyPhone(req, res) {
  try {
    await verifyPhoneOtp(req.user.id, req.body?.code)
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
    })
    return res.json({
      message: 'Phone number verified.',
      user: publicUser(user),
    })
  } catch (error) {
    return respondWithError(res, error, 'Unable to verify phone number.')
  }
}

export async function forgotPassword(req, res) {
  const genericResponse = {
    message: 'If an account matches that email, reset instructions can be requested.',
  }

  try {
    await requestPasswordReset(req.body?.email)
  } catch {
    // Keep this response identical to prevent account enumeration.
    console.error('Password reset email delivery failed.')
  }

  return res.json(genericResponse)
}

export async function resetPassword(req, res) {
  try {
    await resetPasswordWithToken(req.body?.token, req.body?.password)
    return res.json({
      message: 'Password reset. Sign in with your new password.',
    })
  } catch (error) {
    return respondWithError(res, error, 'Unable to reset password.')
  }
}
