import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

import authRoutes from './routes/authRoutes.js'
import medicineRoutes from './routes/medicineRoutes.js'
import orderRoutes from './routes/orderRoutes.js'

import connectDB from './config/database.js'

dotenv.config()

const app = express()

app.use(cors())
app.use(express.json())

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
