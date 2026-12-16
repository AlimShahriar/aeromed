
import express from 'express'
import { rateLimit } from 'express-rate-limit'

import {
  registerUser,
  loginUser,
  getMe,
  logoutUser,
  refreshSession,
  updateProfile,
} from '../controllers/authController.js'
import {
  forgotPassword,
  resendEmailVerification,
  resetPassword,
  sendPhoneOtp,
  verifyEmail,
  verifyPhone,
} from '../controllers/verificationController.js'

import { protect } from '../middleware/authMiddleware.js'

const router = express.Router()

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Too many login attempts. Please try again in 15 minutes.',
  },
})

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Too many registration attempts. Please try again in 15 minutes.',
  },
})

const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { message: 'Too many verification requests. Please try again later.' },
})

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'If an account matches that email, reset instructions can be requested.',
  },
})

router.post('/password/forgot', passwordResetLimiter, forgotPassword)
router.post('/password/reset', passwordResetLimiter, resetPassword)
router.post('/email/verify', verificationLimiter, verifyEmail)
router.post('/phone/verify', verificationLimiter, protect, verifyPhone)
router.post('/phone/send', verificationLimiter, protect, sendPhoneOtp)
router.post('/email/resend', verificationLimiter, protect, resendEmailVerification)
router.post('/register', registerLimiter, registerUser)
router.post('/login', loginLimiter, loginUser)
router.post('/refresh', refreshSession)
router.post('/logout', logoutUser)
router.get('/me', protect, getMe)
router.patch('/me', protect, updateProfile)

export default router
