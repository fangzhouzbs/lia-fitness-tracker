import express, { Request, Response, NextFunction } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { prisma } from '../config/prisma.js'

const router = express.Router()

// Validation schemas
const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1)
})

const registerSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email().optional(),
  password: z.string().min(8)
})

// JWT helper
function generateTokens(userId: string, role: string) {
  const accessToken = jwt.sign(
    { userId, role },
    process.env.JWT_SECRET || 'secret',
    { expiresIn: '15m' }
  )
  
  const refreshToken = jwt.sign(
    { userId },
    process.env.JWT_REFRESH_SECRET || 'refresh-secret',
    { expiresIn: '7d' }
  )
  
  return { accessToken, refreshToken }
}

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { username, password } = loginSchema.parse(req.body)
    
    const user = await prisma.user.findUnique({
      where: { username },
      include: { role: true }
    })
    
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }
    
    const isValidPassword = await bcrypt.compare(password, user.passwordHash)
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }
    
    const { accessToken, refreshToken } = generateTokens(user.id, user.role.name)
    
    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role.name
      }
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/register
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = registerSchema.parse(req.body)
    
    // Check if user exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username: data.username },
          ...(data.email ? [{ email: data.email }] : [])
        ]
      }
    })
    
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' })
    }
    
    // Get default athlete role
    const athleteRole = await prisma.role.findUnique({
      where: { name: 'athlete' }
    })
    
    if (!athleteRole) {
      return res.status(500).json({ message: 'Role not found' })
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(data.password, 12)
    
    // Create user
    const user = await prisma.user.create({
      data: {
        username: data.username,
        email: data.email,
        passwordHash,
        roleId: athleteRole.id
      },
      include: { role: true }
    })
    
    const { accessToken, refreshToken } = generateTokens(user.id, user.role.name)
    
    res.status(201).json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role.name
      }
    })
  } catch (error) {
    next(error)
  }
})

// POST /api/auth/refresh
router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body
    
    if (!refreshToken) {
      return res.status(400).json({ message: 'Refresh token required' })
    }
    
    const decoded = jwt.verify(
      refreshToken, 
      process.env.JWT_REFRESH_SECRET || 'refresh-secret'
    ) as { userId: string }
    
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { role: true }
    })
    
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'User not found or inactive' })
    }
    
    const { accessToken } = generateTokens(user.id, user.role.name)
    
    res.json({ accessToken })
  } catch (error) {
    res.status(401).json({ message: 'Invalid refresh token' })
  }
})

// POST /api/auth/logout
router.post('/logout', (req: Request, res: Response) => {
  // Client handles token removal
  res.json({ message: 'Logged out successfully' })
})

// GET /api/auth/me
router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'No token provided' })
    }
    
    const token = authHeader.substring(7)
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as { userId: string }
    
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { role: true },
      select: {
        id: true,
        username: true,
        email: true,
        role: { select: { name: true } }
      }
    })
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    
    res.json({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role.name
    })
  } catch (error) {
    next(error)
  }
})

export default router