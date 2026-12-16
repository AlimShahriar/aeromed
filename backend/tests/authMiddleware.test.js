import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import jwt from 'jsonwebtoken'
import prisma from '../config/prisma.js'
import { logoutUser } from '../controllers/authController.js'
import { protect } from '../middleware/authMiddleware.js'
import {
  generateRefreshToken,
  generateToken,
} from '../services/authToken.js'
import {
  generateVerificationToken,
  hashVerificationToken,
  resetPasswordWithToken,
} from '../services/accountVerificationService.js'

const originalEnv = {
  JWT_SECRET: process.env.JWT_SECRET,
  NODE_ENV: process.env.NODE_ENV,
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

function userFixture() {
  return {
    id: 'session-user',
    name: 'Session User',
    email: 'session@example.test',
    role: 'customer',
    emailVerifiedAt: null,
    phoneVerifiedAt: null,
  }
}

function sessionFixture(overrides = {}) {
  return {
    id: 'session-1',
    userId: 'session-user',
    tokenHash: 'refresh-token-hash',
    expiresAt: new Date(Date.now() + 60_000),
    revokedAt: null,
    ...overrides,
  }
}

before(() => {
  process.env.JWT_SECRET = 'middleware-test-secret-with-sufficient-length'
  process.env.NODE_ENV = 'test'
})

after(() => {
  for (const [name, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

describe('session-bound access-token protection', () => {
  it('accepts a live access token only when its matching session is active', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    const user = userFixture()
    const session = sessionFixture()
    stub(prisma.authSession, 'findUnique', async () => session, cleanups)
    stub(prisma.user, 'findUnique', async () => user, cleanups)

    const token = generateToken(user, session.id)
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    assert.equal(decoded.type, 'access')
    assert.equal(decoded.sid, session.id)

    const req = {
      headers: { cookie: `aeromed_access=${encodeURIComponent(token)}` },
    }
    const res = response()
    let passed = false
    await protect(req, res, () => { passed = true })

    assert.equal(passed, true)
    assert.equal(req.user.id, user.id)
  })

  it('rejects revoked, expired, and mismatched sessions', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    const user = userFixture()
    let session = sessionFixture({ revokedAt: new Date() })
    stub(prisma.authSession, 'findUnique', async () => session, cleanups)
    stub(prisma.user, 'findUnique', async () => user, cleanups)
    const token = generateToken(user, 'session-1')

    for (const invalidSession of [
      sessionFixture({ revokedAt: new Date() }),
      sessionFixture({ expiresAt: new Date(Date.now() - 1) }),
      sessionFixture({ userId: 'different-user' }),
    ]) {
      session = invalidSession
      const res = response()
      let passed = false
      await protect(
        { headers: { cookie: `aeromed_access=${encodeURIComponent(token)}` } },
        res,
        () => { passed = true }
      )
      assert.equal(passed, false)
      assert.equal(res.statusCode, 401)
    }
  })

  it('rejects refresh tokens and legacy access tokens on protected routes', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    stub(
      prisma.authSession,
      'findUnique',
      async () => { throw new Error('Session lookup should not run') },
      cleanups
    )
    const user = userFixture()
    const tokens = [
      generateRefreshToken(user, 'session-1'),
      jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '15m' }),
      jwt.sign(
        { id: user.id, type: 'access' },
        process.env.JWT_SECRET,
        { expiresIn: '15m' }
      ),
    ]

    for (const token of tokens) {
      const res = response()
      let passed = false
      await protect(
        { headers: { authorization: `Bearer ${token}` } },
        res,
        () => { passed = true }
      )
      assert.equal(passed, false)
      assert.equal(res.statusCode, 401)
    }
  })

  it('invalidates an access token after logout', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    const user = userFixture()
    const session = sessionFixture()
    const accessToken = generateToken(user, session.id)
    const refreshToken = generateRefreshToken(user, session.id)
    const revokedIds = []
    stub(
      prisma.authSession,
      'updateMany',
      async ({ where, data }) => {
        revokedIds.push(where.id)
        if (where.id === session.id) Object.assign(session, data)
        return { count: where.id === session.id ? 1 : 0 }
      },
      cleanups
    )
    stub(prisma.authSession, 'findUnique', async () => session, cleanups)
    stub(prisma.user, 'findUnique', async () => user, cleanups)

    await logoutUser({
      headers: {
        cookie: [
          `aeromed_access=${encodeURIComponent(accessToken)}`,
          `aeromed_refresh=${encodeURIComponent(refreshToken)}`,
        ].join('; '),
      },
    }, response())

    const res = response()
    let passed = false
    await protect(
      { headers: { cookie: `aeromed_access=${encodeURIComponent(accessToken)}` } },
      res,
      () => { passed = true }
    )
    assert.deepEqual(revokedIds, [session.id])
    assert.equal(passed, false)
    assert.equal(res.statusCode, 401)
  })

  it('invalidates an access token after password reset', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    const resetToken = generateVerificationToken()
    const user = {
      ...userFixture(),
      passwordResetTokenHash: hashVerificationToken(resetToken),
      passwordResetExpiresAt: new Date(Date.now() + 60_000),
    }
    const session = sessionFixture()
    const accessToken = generateToken(user, session.id)

    stub(
      prisma.user,
      'findFirst',
      async ({ where }) =>
        where.passwordResetTokenHash === user.passwordResetTokenHash
          ? { id: user.id }
          : null,
      cleanups
    )
    stub(
      prisma,
      '$transaction',
      async (callback) => callback({
        user: {
          updateMany: async () => ({ count: 1 }),
        },
        authSession: {
          updateMany: async ({ where, data }) => {
            if (where.userId === user.id) Object.assign(session, data)
            return { count: 1 }
          },
        },
      }),
      cleanups
    )
    stub(prisma.authSession, 'findUnique', async () => session, cleanups)
    stub(prisma.user, 'findUnique', async () => user, cleanups)

    await resetPasswordWithToken(resetToken, 'new-secure-password')

    const res = response()
    let passed = false
    await protect(
      { headers: { cookie: `aeromed_access=${encodeURIComponent(accessToken)}` } },
      res,
      () => { passed = true }
    )
    assert.equal(session.revokedAt instanceof Date, true)
    assert.equal(passed, false)
    assert.equal(res.statusCode, 401)
  })
})
