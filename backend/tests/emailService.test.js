import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import {
  sendEmailVerification,
  sendPasswordResetEmail,
} from '../services/emailService.js'

const originalEnv = {
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  APP_URL: process.env.APP_URL,
  NODE_ENV: process.env.NODE_ENV,
  VERCEL: process.env.VERCEL,
}

function stubFetch(implementation, cleanups) {
  const original = globalThis.fetch
  globalThis.fetch = implementation
  cleanups.push(() => {
    globalThis.fetch = original
  })
}

before(() => {
  process.env.RESEND_API_KEY = 'test-resend-key'
  process.env.EMAIL_FROM = 'notifications@verified.example'
  process.env.APP_URL = 'https://aeromed.example'
  process.env.NODE_ENV = 'test'
  delete process.env.VERCEL
})

after(() => {
  for (const [name, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

describe('Resend transactional email', () => {
  it('submits a verification link through the authenticated Resend API', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    let request
    stubFetch(async (url, options) => {
      request = { url, options, payload: JSON.parse(options.body) }
      return { ok: true }
    }, cleanups)

    await sendEmailVerification({
      email: 'customer@example.test',
      name: 'Customer',
      token: 'test-one-time-token',
    })

    assert.equal(request.url, 'https://api.resend.com/emails')
    assert.equal(request.options.headers.Authorization, 'Bearer test-resend-key')
    assert.equal(request.payload.from, 'notifications@verified.example')
    assert.deepEqual(request.payload.to, ['customer@example.test'])
    assert.match(request.payload.text, /https:\/\/aeromed\.example\/verify-email\?token=test-one-time-token/)
  })

  it('refuses insecure production action links', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    process.env.NODE_ENV = 'production'
    process.env.VERCEL = '1'
    process.env.APP_URL = 'http://aeromed.example'
    let fetchCalled = false
    stubFetch(async () => {
      fetchCalled = true
      return { ok: true }
    }, cleanups)

    await assert.rejects(
      sendPasswordResetEmail({
        email: 'customer@example.test',
        name: 'Customer',
        token: 'test-reset-token',
      }),
      /must use HTTPS/,
    )
    assert.equal(fetchCalled, false)
  })

  it('returns a generic provider error without exposing credentials', async (t) => {
    const cleanups = []
    t.after(() => cleanups.reverse().forEach((cleanup) => cleanup()))
    process.env.NODE_ENV = 'test'
    delete process.env.VERCEL
    process.env.APP_URL = 'https://aeromed.example'
    stubFetch(async () => ({ ok: false }), cleanups)

    await assert.rejects(
      sendPasswordResetEmail({
        email: 'customer@example.test',
        name: 'Customer',
        token: 'test-reset-token',
      }),
      (error) => (
        error.message === 'Unable to deliver email.' &&
        !error.message.includes(process.env.RESEND_API_KEY)
      ),
    )
  })
})
