import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import './config/env.js'

import authRoutes from './routes/authRoutes.js'
import medicineRoutes from './routes/medicineRoutes.js'
import orderRoutes from './routes/orderRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import cartRoutes from './routes/cartRoutes.js'

import connectDB from './config/database.js'

const REQUIRED_ENV_VARS = ['DATABASE_URL', 'JWT_SECRET']

function validateEnv() {
  const missing = REQUIRED_ENV_VARS.filter(
    (name) => typeof process.env[name] !== 'string' || !process.env[name].trim()
  )

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}`
    )
  }
}

validateEnv()

const LOCALHOST_ORIGIN_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/

function normalizeOrigin(value) {
  if (typeof value !== 'string') return null

  const trimmed = value.trim().replace(/\/+$/, '')
  if (!trimmed) return null

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed
  }

  return `https://${trimmed}`
}

function getAllowedOrigins() {
  const configured = [
    process.env.CORS_ORIGINS,
    process.env.CORS_ORIGIN,
    process.env.FRONTEND_URL,
    process.env.CLIENT_URL,
  ]
    .filter(Boolean)
    .flatMap((entry) => String(entry).split(','))

  const vercelHosts = [
    process.env.VERCEL_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
  ].filter(Boolean)

  const origins = new Set()

  for (const candidate of [...configured, ...vercelHosts]) {
    const normalized = normalizeOrigin(candidate)
    if (normalized) {
      origins.add(normalized)
    }
  }

  return origins
}

function isOriginAllowed(origin) {
  if (!origin) return true

  const normalizedOrigin = origin.replace(/\/+$/, '')
  const allowedOrigins = getAllowedOrigins()

  if (allowedOrigins.has(normalizedOrigin)) {
    return true
  }

  const isLocalDev =
    process.env.NODE_ENV !== 'production' && process.env.VERCEL !== '1'

  return isLocalDev && LOCALHOST_ORIGIN_REGEX.test(normalizedOrigin)
}

const app = express()

app.set('trust proxy', 1)

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
)

app.use(
  cors({
    origin(origin, callback) {
      callback(null, isOriginAllowed(origin))
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  })
)

app.use(express.json({ limit: '1mb' }))

// Reuse the database connection across requests.
let dbConnection

const ensureDB = () => {
  if (!dbConnection) {
    dbConnection = connectDB().catch((error) => {
      dbConnection = null
      throw error
    })
  }

  return dbConnection
}

// Ensure PostgreSQL is connected before handling API requests.
app.use(async (req, res, next) => {
  try {
    await ensureDB()
    next()
  } catch (error) {
    console.error('Database connection failed:', error.message)
    res.status(503).json({
      message: 'Database connection unavailable',
    })
  }
})

app.get('/', (req, res) => {
  res.json({
    message: 'AeroMed API is running',
  })
})

app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    service: 'AeroMed Backend',
  })
})

app.use('/api/medicines', medicineRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/cart', cartRoutes)

// Vercel imports the app; local development starts its own listener.
export default app

if (process.env.VERCEL !== '1') {
  const PORT = process.env.PORT || 5000

  ensureDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`AeroMed server running on http://localhost:${PORT}`)
      })
    })
    .catch((error) => {
      console.error('Failed to start AeroMed server:', error.message)
      process.exit(1)
    })
}
