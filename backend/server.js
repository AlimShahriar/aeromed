
import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'

import authRoutes from './routes/authRoutes.js'
import medicineRoutes from './routes/medicineRoutes.js'
import orderRoutes from './routes/orderRoutes.js'

import connectDB from './config/database.js'

dotenv.config()

const app = express()

// Middleware
app.use(cors())
app.use(express.json())

// Health check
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

// API routes
app.use('/api/medicines', medicineRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/orders', orderRoutes)

// Start server after database connection
const startServer = async () => {
  try {
    await connectDB()

    const PORT = process.env.PORT || 5000

    app.listen(PORT, () => {
      console.log(`AeroMed server running on http://localhost:${PORT}`)
    })
  } catch (error) {
    console.error('Failed to start AeroMed server:', error.message)
    process.exit(1)
  }
}

startServer()
