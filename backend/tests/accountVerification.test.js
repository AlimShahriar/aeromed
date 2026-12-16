import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import prisma from '../config/prisma.js'
import {
  generatePhoneOtp,
  generateVerificationToken,
  hashPhoneOtp,
  hashVerificationToken,
  normalizeBangladeshPhone,
  requestPasswordReset,
  resetPasswordWithToken,
  sendPhoneVerificationOtp,
  VerificationError,
  verifyEmailToken,
  verifyPhoneOtp,
} from '../services/accountVerificationService.js'
import { createCustomerOrder } from '../services/orderService.js'

const originalEnv = {
  JWT_SECRET: process.env.JWT_SECRET,
  ALPHA_SMS_API_KEY: process.env.ALPHA_SMS_API_KEY,
}

function stub(target, name, implementation, cleanups) {
  const original = target[name]
  target[name] = implementation
  cleanups.push(() => {
    target[name] = original
  })
}

function userFixture(overrides = {}) {
  return {
    id: 'verify-user',
    email: 'verify@example.test',
    name: 'Verification Customer',
    phone: '+8801712345678',
    phoneNormalized: '+8801712345678',
    emailVerifiedAt: null,
    phoneVerifiedAt: null,
    emailVerificationTokenHash: null,
    emailVerificationExpiresAt: null,
    passwordResetTokenHash: null,
    passwordResetExpiresAt: null,
    phoneOtpHash: null,
    phoneOtpExpiresAt: null,
    phoneOtpAttempts: 0,
    phoneOtpSentAt: null,
    ...overrides,
  }
}

before(() => {
  process.env.JWT_SECRET = 'verification-test-secret-with-sufficient-length'
  delete process.env.ALPHA_SMS_API_KEY
})

after(() => {
  for (const [name, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

describe('account verification primitives', () => {
  it('normalizes Bangladesh mobile numbers and rejects unsupported numbers', () => {
    for (const value of ['01712345678', '8801712345678', '+880 1712-345678']) {
      assert.deepEqual(normalizeBangladeshPhone(value), {
        normalized: '+8801712345678',
        smsNumber: '8801712345678',
        variants: ['+8801712345678', '8801712345678', '01712345678'],
      })
    }

    for (const value of ['01212345678', '+12025550123', '01712345abc']) {
      assert.throws(() => normalizeBangladeshPhone(value), VerificationError)
    }
  })

  it('generates opaque email tokens and context-bound six-digit OTP hashes', () => {
    const token = generateVerificationToken()
    assert.ok(token.length >= 40)
    assert.notEqual(hashVerificationToken(token), token)

    const otp = generatePhoneOtp()
    assert.match(otp, /^\d{6}$/)
    assert.notEqual(
      hashPhoneOtp('user-1', '+8801712345678', otp),
      hashPhoneOtp('user-2', '+8801712345678', otp),
    )
    assert.notEqual(
      hashPhoneOtp('user-1', '+8801712345678', otp),
      hashPhoneOtp('user-1', '+8801812345678', otp),
    )
  })
})

describe('email verification and password reset tokens', () => {
  it('verifies a valid email token once and rejects reuse', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    const token = generateVerificationToken()
    const user = userFixture({
      emailVerificationTokenHash: hashVerificationToken(token),
      emailVerificationExpiresAt: new Date(Date.now() + 60_000),
    })
    stub(
      prisma.user,
      'findFirst',
      async ({ where }) => (
        user.emailVerificationTokenHash === where.emailVerificationTokenHash &&
        user.emailVerificationExpiresAt > new Date() &&
        !user.emailVerifiedAt
          ? { id: user.id }
          : null
      ),
      cleanups,
    )
    stub(
      prisma.user,
      'updateMany',
      async ({ where, data }) => {
        if (
          where.id !== user.id ||
          where.emailVerificationTokenHash !== user.emailVerificationTokenHash ||
          user.emailVerificationExpiresAt <= new Date() ||
          user.emailVerifiedAt
        ) return { count: 0 }
        Object.assign(user, data)
        return { count: 1 }
      },
      cleanups,
    )
    stub(prisma.user, 'findUnique', async () => ({ ...user }), cleanups)

    const verified = await verifyEmailToken(token)
    assert.ok(verified.emailVerifiedAt)
    assert.equal(verified.emailVerificationTokenHash, null)
    await assert.rejects(
      verifyEmailToken(token),
      (error) => error.code === 'VERIFICATION_FAILED',
    )
  })

  it('rejects expired email tokens', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    stub(prisma.user, 'findFirst', async () => null, cleanups)
    await assert.rejects(
      verifyEmailToken(generateVerificationToken()),
      (error) => error instanceof VerificationError,
    )
  })

  it('resets a password once and revokes refresh sessions', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    const token = generateVerificationToken()
    const user = userFixture({
      id: 'reset-user',
      password: 'old-password-hash',
      passwordResetTokenHash: hashVerificationToken(token),
      passwordResetExpiresAt: new Date(Date.now() + 60_000),
    })

    it('stores only a reset-token hash and queues email through the shared provider', async (t) => {
      const cleanups = []
      t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
      const user = userFixture()
      let updateData
      let emailPayload
      const prior = {
        RESEND_API_KEY: process.env.RESEND_API_KEY,
        EMAIL_FROM: process.env.EMAIL_FROM,
        APP_URL: process.env.APP_URL,
      }
      process.env.RESEND_API_KEY = 'test-resend-key'
      process.env.EMAIL_FROM = 'notifications@verified.example'
      process.env.APP_URL = 'https://aeromed.example'
      t.after(() => {
        for (const [name, value] of Object.entries(prior)) {
          if (value === undefined) delete process.env[name]
          else process.env[name] = value
        }
      })
      stub(prisma.user, 'findUnique', async () => user, cleanups)
      stub(
        prisma.user,
        'updateMany',
        async ({ data }) => {
          updateData = data
          return { count: 1 }
        },
        cleanups,
      )
      stub(
        globalThis,
        'fetch',
        async (_url, options) => {
          emailPayload = JSON.parse(options.body)
          return { ok: true }
        },
        cleanups,
      )

      await requestPasswordReset('RESET@example.test')
      assert.equal(updateData.passwordResetTokenHash.length, 64)
      const link = emailPayload.text.match(/https:\/\/\S+/)?.[0]
      const token = new URL(link).searchParams.get('token')
      assert.equal(hashVerificationToken(token), updateData.passwordResetTokenHash)
    })

    it('rejects expired password-reset tokens', async (t) => {
      const cleanups = []
      t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
      stub(prisma.user, 'findFirst', async () => null, cleanups)
      await assert.rejects(
        resetPasswordWithToken(generateVerificationToken(), 'new-secure-password'),
        (error) => error instanceof VerificationError,
      )
    })
    let sessionsRevoked = false
    stub(
      prisma.user,
      'findFirst',
      async ({ where }) => (
        user.passwordResetTokenHash === where.passwordResetTokenHash &&
        user.passwordResetExpiresAt > new Date()
          ? { id: user.id }
          : null
      ),
      cleanups,
    )
    stub(
      prisma,
      '$transaction',
      async (callback) => callback({
        user: {
          updateMany: async ({ where, data }) => {
            if (
              where.passwordResetTokenHash !== user.passwordResetTokenHash ||
              user.passwordResetExpiresAt <= new Date()
            ) return { count: 0 }
            Object.assign(user, data)
            return { count: 1 }
          },
        },
        authSession: {
          updateMany: async () => {
            sessionsRevoked = true
            return { count: 1 }
          },
        },
      }),
      cleanups,
    )

    await resetPasswordWithToken(token, 'new-secure-password')
    assert.notEqual(user.password, 'new-secure-password')
    assert.notEqual(user.password, 'old-password-hash')
    assert.equal(user.passwordResetTokenHash, null)
    assert.equal(sessionsRevoked, true)
    await assert.rejects(
      resetPasswordWithToken(token, 'another-secure-password'),
      (error) => error instanceof VerificationError,
    )
  })
})

describe('phone OTP verification and provider failure', () => {
  it('stores only an OTP hash, counts incorrect attempts, and consumes a valid OTP', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    process.env.ALPHA_SMS_API_KEY = 'test-alpha-key'
    const user = userFixture()
    let submittedBody
    stub(prisma.user, 'findUnique', async () => ({ ...user }), cleanups)
    stub(prisma.user, 'findFirst', async () => null, cleanups)
    stub(
      prisma.user,
      'updateMany',
      async ({ data }) => {
        if (data.phoneOtpHash) {
          Object.assign(user, data)
          return { count: 1 }
        }
        if (data.phoneOtpAttempts?.increment) {
          user.phoneOtpAttempts += data.phoneOtpAttempts.increment
          return { count: 1 }
        }
        if (data.phoneVerifiedAt) {
          Object.assign(user, data)
          return { count: 1 }
        }
        return { count: 0 }
      },
      cleanups,
    )
    stub(
      globalThis,
      'fetch',
      async (_url, options) => {
        submittedBody = new URLSearchParams(options.body)
        return new Response(
          JSON.stringify({ error: 0, data: { request_id: 123 } }),
          { status: 200 },
        )
      },
      cleanups,
    )

    const result = await sendPhoneVerificationOtp(user.id)
    assert.equal(result.phone, '****5678')
    const message = submittedBody.get('msg')
    const otp = message.match(/\b\d{6}\b/)?.[0]
    assert.ok(otp)
    assert.equal(submittedBody.get('to'), '8801712345678')
    assert.notEqual(user.phoneOtpHash, otp)
    assert.equal(user.phoneOtpHash.length, 64)

    await assert.rejects(
      verifyPhoneOtp(user.id, '000000'),
      (error) => error.message === 'Verification code is incorrect.',
    )
    assert.equal(user.phoneOtpAttempts, 1)

    const verified = await verifyPhoneOtp(user.id, otp)
    assert.equal(verified.phoneVerified, true)
    assert.ok(user.phoneVerifiedAt)
    assert.equal(user.phoneOtpHash, null)
    await assert.rejects(
      verifyPhoneOtp(user.id, otp),
      (error) => error.code === 'ALREADY_VERIFIED',
    )
  })

  it('expires OTPs and locks verification after five incorrect attempts', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    const user = userFixture({
      phoneOtpHash: hashPhoneOtp(
        'verify-user',
        '+8801712345678',
        '123456',
      ),
      phoneOtpExpiresAt: new Date(Date.now() + 60_000),
    })
    stub(prisma.user, 'findUnique', async () => ({ ...user }), cleanups)
    stub(
      prisma.user,
      'updateMany',
      async ({ data }) => {
        user.phoneOtpAttempts += data.phoneOtpAttempts.increment
        return { count: 1 }
      },
      cleanups,
    )

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await assert.rejects(
        verifyPhoneOtp(user.id, '000000'),
        (error) => error.statusCode === 400,
      )
    }
    await assert.rejects(
      verifyPhoneOtp(user.id, '000000'),
      (error) => error.code === 'OTP_ATTEMPTS_EXHAUSTED',
    )
    await assert.rejects(
      verifyPhoneOtp(user.id, '123456'),
      (error) => error.code === 'OTP_ATTEMPTS_EXHAUSTED',
    )

    user.phoneOtpAttempts = 0
    user.phoneOtpExpiresAt = new Date(Date.now() - 1)
    await assert.rejects(
      verifyPhoneOtp(user.id, '123456'),
      (error) => error.message === 'Verification code is invalid or expired.',
    )
  })

  it('does not fake SMS success when Alpha credentials are missing', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    delete process.env.ALPHA_SMS_API_KEY
    const user = userFixture()
    stub(prisma.user, 'findUnique', async () => user, cleanups)
    stub(prisma.user, 'findFirst', async () => null, cleanups)
    stub(
      prisma.user,
      'updateMany',
      async ({ data }) => {
        Object.assign(user, data)
        return { count: 1 }
      },
      cleanups,
    )

    await assert.rejects(
      sendPhoneVerificationOtp(user.id),
      (error) => error.code === 'SMS_NOT_CONFIGURED' && error.statusCode === 503,
    )
    assert.equal(user.phoneOtpHash, null)
    assert.equal(user.phoneOtpExpiresAt, null)
  })
})

describe('checkout verification gate', () => {
  it('allows checkout without email or phone verification', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    let orderCreated = false
    let inventoryUpdated = false
    const customerId = 'unverified-customer'
    stub(
      prisma,
      '$transaction',
      async (callback) => callback({
        user: {
          findUnique: async ({ where, select }) => {
            assert.deepEqual(where, { id: customerId })
            assert.deepEqual(select, { id: true })
            return { id: customerId }
          },
        },
        medicine: {
          findMany: async () => [{
            id: 'medicine-1',
            name: 'Medicine',
            genericName: 'Generic',
            strength: '10mg',
            isActive: true,
            price: '100.00',
            stockQuantity: 3,
          }],
          updateMany: async () => {
            inventoryUpdated = true
            return { count: 1 }
          },
        },
        order: {
          create: async ({ data }) => {
            orderCreated = true
            return {
              id: 'order-1',
              customerId: data.customerId,
              orderNumber: data.orderNumber,
              subtotal: data.subtotal,
              deliveryFee: data.deliveryFee,
              totalAmount: data.totalAmount,
              items: data.items.create.map((item, index) => ({
                id: `order-item-${index}`,
                ...item,
              })),
            }
          },
        },
      }),
      cleanups,
    )

    const order = await createCustomerOrder({
        customerId,
        items: [{ medicineId: 'medicine-1', quantity: 1 }],
        deliveryAddress: 'Dhaka',
      })

    assert.equal(order._id, 'order-1')
    assert.equal(order.totalAmount, 100)
    assert.equal(order.items.length, 1)
    assert.equal(orderCreated, true)
    assert.equal(inventoryUpdated, true)
  })
})
