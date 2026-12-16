import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { after, before, describe, it } from 'node:test'
import prisma from '../config/prisma.js'
import {
  getMe,
  loginUser,
  logoutUser,
  refreshSession,
  registerUser,
} from '../controllers/authController.js'
import {
  generateRefreshToken,
  generateToken,
  hashToken,
} from '../services/authToken.js'
import { hashVerificationToken } from '../services/accountVerificationService.js'

const originalEnv = {
  JWT_SECRET: process.env.JWT_SECRET,
  NODE_ENV: process.env.NODE_ENV,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  APP_URL: process.env.APP_URL,
}

function stub(target, name, implementation, cleanups) {
  const original = target[name]
  target[name] = implementation
  cleanups.push(() => {
    target[name] = original
  })
}

function response() {
  return {
    statusCode: 200,
    headers: {},
    status(code) {
      this.statusCode = code
      return this
    },
    json(body) {
      this.body = body
      return this
    },
    setHeader(name, value) {
      this.headers[name] = value
    },
  }
}

function userFixture(overrides = {}) {
  return {
    id: 'user-test',
    name: 'Test Customer',
    email: 'customer@example.test',
    phone: '+8801712345678',
    phoneNormalized: '+8801712345678',
    address: 'Dhaka',
    password: 'stored-hash',
    role: 'customer',
    emailVerifiedAt: null,
    phoneVerifiedAt: null,
    ...overrides,
  }
}

before(() => {
  process.env.JWT_SECRET = 'auth-test-secret-with-sufficient-length'
  process.env.NODE_ENV = 'test'
})

after(() => {
  for (const [name, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

describe('registration and login verification behavior', () => {
  it('creates an unverified account, sends a hashed-token email, and keeps login available', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    process.env.RESEND_API_KEY = 'test-resend-key'
    process.env.EMAIL_FROM = 'verified@example.test'
    process.env.APP_URL = 'http://localhost:5173'

    let createdUser
    let verificationData
    let emailPayload
    stub(prisma.user, 'findUnique', async () => null, cleanups)
    stub(prisma.user, 'findFirst', async () => null, cleanups)
    stub(
      prisma.user,
      'create',
      async ({ data }) => {
        createdUser = userFixture(data)
        return createdUser
      },
      cleanups,
    )
    stub(
      prisma.user,
      'updateMany',
      async ({ data }) => {
        verificationData = data
        return { count: 1 }
      },
      cleanups,
    )
    stub(prisma.authSession, 'create', async () => ({ id: 'session-new' }), cleanups)
    stub(prisma.authSession, 'update', async () => ({}), cleanups)
    stub(
      globalThis,
      'fetch',
      async (_url, options) => {
        emailPayload = JSON.parse(options.body)
        return { ok: true }
      },
      cleanups,
    )

    const res = response()
    await registerUser({
      body: {
        name: 'Test Customer',
        email: 'Customer@example.test',
        phone: '+8801712345678',
        address: 'Dhaka',
        password: 'a-strong-password',
      },
    }, res)

    assert.equal(res.statusCode, 201)
    assert.equal(res.body.verificationEmailAccepted, true)
    assert.equal(res.body.user.emailVerified, false)
    assert.equal(res.body.user.phoneVerified, false)
    assert.equal('password' in res.body.user, false)
    assert.equal(JSON.stringify(res.body).includes(verificationData.emailVerificationTokenHash), false)
    assert.equal(createdUser.phoneNormalized, '+8801712345678')
    assert.equal(verificationData.emailVerificationTokenHash.length, 64)
    const verificationUrl = emailPayload.text.match(/https?:\/\/\S+/)?.[0]
    assert.ok(verificationUrl)
    const token = new URL(verificationUrl).searchParams.get('token')
    assert.equal(hashVerificationToken(token), verificationData.emailVerificationTokenHash)
    assert.match(res.headers['Set-Cookie'][0], /HttpOnly/)
    const accessCookie = res.headers['Set-Cookie'][0].split(';', 1)[0]
    const accessToken = decodeURIComponent(accessCookie.slice(accessCookie.indexOf('=') + 1))
    const accessClaims = jwt.verify(accessToken, process.env.JWT_SECRET)
    assert.equal(accessClaims.type, 'access')
    assert.equal(accessClaims.sid, 'session-new')
  })

  it('rejects duplicate email and normalized phone registrations', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    const req = {
      body: {
        name: 'Test Customer',
        email: 'customer@example.test',
        phone: '01712345678',
        address: 'Dhaka',
        password: 'a-strong-password',
      },
    }

    stub(
      prisma.user,
      'findUnique',
      async () => userFixture(),
      cleanups,
    )
    let res = response()
    await registerUser(req, res)
    assert.equal(res.statusCode, 409)

    stub(prisma.user, 'findUnique', async () => null, cleanups)
    stub(prisma.user, 'findFirst', async () => ({ id: 'another-user' }), cleanups)
    res = response()
    await registerUser(req, res)
    assert.equal(res.statusCode, 409)
    assert.match(res.body.message, /phone number/)
  })

  it('allows an existing unverified customer to log in', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    const customer = userFixture({
      password: await bcrypt.hash('correct-password', 4),
    })
    stub(prisma.user, 'findUnique', async () => customer, cleanups)
    stub(prisma.authSession, 'create', async () => ({ id: 'session-login' }), cleanups)
    stub(prisma.authSession, 'update', async () => ({}), cleanups)

    const res = response()
    await loginUser({
      body: { email: customer.email, password: 'correct-password' },
    }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(res.body.user.emailVerified, false)
    assert.match(res.headers['Set-Cookie'][0], /HttpOnly/)
  })

  it('returns only public user fields from the authenticated session endpoint', async () => {
    const res = response()
    await getMe({ user: userFixture() }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(res.body.user.email, 'customer@example.test')
    assert.equal('password' in res.body.user, false)
  })

  it('returns HTTP 401 for incorrect or unknown login credentials', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    const customer = userFixture({
      password: await bcrypt.hash('correct-password', 4),
    })
    let sessionCreated = false
    stub(
      prisma.user,
      'findUnique',
      async ({ where }) => (where.email === customer.email ? customer : null),
      cleanups,
    )
    stub(
      prisma.authSession,
      'create',
      async () => {
        sessionCreated = true
        return { id: 'unexpected-session' }
      },
      cleanups,
    )

    for (const body of [
      { email: customer.email, password: 'incorrect-password' },
      { email: 'unknown@example.invalid', password: 'correct-password' },
    ]) {
      const res = response()
      await loginUser({ body }, res)
      assert.equal(res.statusCode, 401)
    }

    assert.equal(sessionCreated, false)
  })

  it('rejects non-string or missing login credentials with HTTP 400', async () => {
    for (const body of [undefined, {}, { email: { gt: '' }, password: 'secret' }, { email: 'a@b.com', password: 12345 }]) {
      const res = response()
      await loginUser({ body }, res)
      assert.equal(res.statusCode, 400)
    }
  })
})

describe('refresh-token rotation and logout', () => {
  it('revokes the old refresh session and issues a new cookie pair', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    const customer = userFixture()
    const oldToken = generateRefreshToken(customer, 'session-old')
    const oldSession = {
      id: 'session-old',
      userId: customer.id,
      tokenHash: hashToken(oldToken),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
    }
    let nextId = 0
    stub(prisma.authSession, 'findUnique', async () => oldSession, cleanups)
    stub(
      prisma.authSession,
      'update',
      async () => ({}),
      cleanups,
    )
    stub(
      prisma.authSession,
      'updateMany',
      async ({ where, data }) => {
        if (where.id === oldSession.id && oldSession.revokedAt === null) {
          Object.assign(oldSession, data)
          return { count: 1 }
        }
        return { count: 0 }
      },
      cleanups,
    )
    stub(
      prisma.authSession,
      'create',
      async () => ({ id: `session-new-${++nextId}` }),
      cleanups,
    )
    stub(prisma.user, 'findUnique', async () => customer, cleanups)

    const res = response()
    await refreshSession({
      headers: { cookie: `aeromed_refresh=${encodeURIComponent(oldToken)}` },
    }, res)

    assert.equal(res.statusCode, 200)
    assert.ok(oldSession.revokedAt)
    assert.equal(res.headers['Set-Cookie'].length, 2)
    assert.ok(res.headers['Set-Cookie'].every((cookie) => /HttpOnly/.test(cookie)))

    const concurrentRes = response()
    await refreshSession({
      headers: { cookie: `aeromed_refresh=${encodeURIComponent(oldToken)}` },
    }, concurrentRes)
    assert.equal(concurrentRes.statusCode, 401)
  })

  it('revokes the server session and clears cookies on logout', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    const customer = userFixture()
    const token = generateRefreshToken(customer, 'session-logout')
    const accessToken = generateToken(customer, 'session-logout')
    let revoked = false
    stub(
      prisma.authSession,
      'updateMany',
      async ({ where }) => {
        revoked = where.id === 'session-logout'
        return { count: Number(revoked) }
      },
      cleanups,
    )

    const res = response()
    await logoutUser({
      headers: {
        cookie: [
          `aeromed_access=${encodeURIComponent(accessToken)}`,
          `aeromed_refresh=${encodeURIComponent(token)}`,
        ].join('; '),
      },
    }, res)

    assert.equal(res.statusCode, 200)
    assert.equal(revoked, true)
    assert.ok(res.headers['Set-Cookie'].every((cookie) => /Max-Age=0/.test(cookie)))
  })
})
