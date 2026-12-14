import prisma from '../config/prisma.js'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

// Generate JWT
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    }
  )
}

// Public user information (never expose password)
const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  address: user.address,
  role: user.role,
})

// Get logged-in user
export const getMe = async (req, res) => {
  return res.status(200).json({
    user: publicUser(req.user),
  })
}

// Register customer
export const registerUser = async (req, res) => {
  try {
    const { name, email, phone, address, password } = req.body

    if (!name || !email || !phone || !address || !password) {
      return res.status(400).json({
        message: 'Please provide all required fields.',
      })
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: 'Password must contain at least 8 characters.',
      })
    }

    const normalizedEmail = email.trim().toLowerCase()

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (existingUser) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      })
    }

    const hashedPassword = await bcrypt.hash(password, 12)

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
        address: address.trim(),
        password: hashedPassword,
        role: 'customer',
      },
    })

    const token = generateToken(user)

    return res.status(201).json({
      message: 'Account created successfully.',
      token,
      user: publicUser(user),
    })
  } catch (error) {
    console.error('Registration error:', error.message)

    if (error.code === 'P2002') {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      })
    }

    return res.status(500).json({
      message: 'Registration failed.',
    })
  }
}

// Login user
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        message: 'Please provide email and password.',
      })
    }

    const user = await prisma.user.findUnique({
      where: {
        email: email.trim().toLowerCase(),
      },
    })

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      })
    }

    const token = generateToken(user)

    return res.status(200).json({
      message: 'Login successful.',
      token,
      user: publicUser(user),
    })
  } catch (error) {
    console.error('Login error:', error.message)

    return res.status(500).json({
      message: 'Login failed.',
    })
  }
}
