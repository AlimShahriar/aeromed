import jwt from 'jsonwebtoken'
import crypto from 'node:crypto'

const ACCESS_COOKIE = 'aeromed_access'
const REFRESH_COOKIE = 'aeromed_refresh'

function cookieOptions(maxAge, path) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || process.env.VERCEL === '1',
    sameSite: 'lax',
    path,
    maxAge,
  }
}

function serializeCookie(name, value, options) {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${options.path}`, 'HttpOnly', `SameSite=${options.sameSite}`]
  if (options.secure) parts.push('Secure')
  if (typeof options.maxAge === 'number') parts.push(`Max-Age=${Math.floor(options.maxAge / 1000)}`)
  return parts.join('; ')
}

export function setSessionCookies(res, accessToken, refreshToken) {
  res.setHeader('Set-Cookie', [
    serializeCookie(ACCESS_COOKIE, accessToken, cookieOptions(15 * 60 * 1000, '/')),
    serializeCookie(REFRESH_COOKIE, refreshToken, cookieOptions(30 * 24 * 60 * 60 * 1000, '/api/auth')),
  ])
}

export function clearSessionCookies(res) {
  res.setHeader('Set-Cookie', [
    serializeCookie(ACCESS_COOKIE, '', { ...cookieOptions(0, '/'), maxAge: 0 }),
    serializeCookie(REFRESH_COOKIE, '', { ...cookieOptions(0, '/api/auth'), maxAge: 0 }),
  ])
}

export function readCookie(header, name) {
  if (!header) return null
  const prefix = `${name}=`
  const match = header.split(';').map((entry) => entry.trim()).find((entry) => entry.startsWith(prefix))
  if (!match) return null
  try {
    return decodeURIComponent(match.slice(prefix.length))
  } catch {
    return null
  }
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

export function generateRefreshToken(user, sessionId) {
  return jwt.sign(
    { id: user.id, sid: sessionId, type: 'refresh' },
    process.env.JWT_SECRET,
    { expiresIn: '30d', jwtid: crypto.randomUUID() }
  )
}

export function generateToken(user, sessionId) {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      sid: sessionId,
      type: 'access',
    },
    process.env.JWT_SECRET,
    {
      expiresIn: '15m',
    }
  )
}

export function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    role: user.role,
    emailVerified: Boolean(user.emailVerifiedAt),
    emailVerifiedAt: user.emailVerifiedAt || null,
    phoneVerified: Boolean(user.phoneVerifiedAt),
    phoneVerifiedAt: user.phoneVerifiedAt || null,
  }
}
