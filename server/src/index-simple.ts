import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import dotenv from 'dotenv'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 8050
const prisma = new PrismaClient()

// Middleware
app.use(helmet())
app.use(cors())
app.use(express.json())

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
})
app.use(limiter)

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

// Auth middleware
function authenticate(req: any, res: any, next: any) {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' })
  }
  const token = authHeader.substring(7)
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret')
    req.userId = decoded.userId
    next()
  } catch {
    return res.status(401).json({ error: 'Invalid token' })
  }
}

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() })
})

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body
    const user = await prisma.user.findUnique({ where: { username } })
    
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }
    
    const isValidPassword = await bcrypt.compare(password, user.passwordHash)
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }
    
    const { accessToken, refreshToken } = generateTokens(user.id, 'athlete')
    
    res.json({
      accessToken,
      refreshToken,
      user: { id: user.id, username: user.username, role: 'athlete' }
    })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Get records
app.get('/api/records', authenticate, async (req, res) => {
  const records = await prisma.fitnessRecord.findMany({
    where: { userId: req.userId },
    orderBy: { date: 'desc' },
    take: 30
  })
  res.json(records)
})

// Create record
app.post('/api/records', authenticate, async (req, res) => {
  try {
    const data = req.body
    let trainingLoad = 0
    if (data.exercises && Array.isArray(data.exercises)) {
      trainingLoad = data.exercises.reduce((total, ex) => 
        total + (ex.sets || 0) * (ex.reps || 0) * (ex.weight || 0), 0)
    }
    
    const record = await prisma.fitnessRecord.upsert({
      where: { userId_date: { userId: req.userId, date: new Date(data.date) } },
      update: { ...data, trainingLoad },
      create: { userId: req.userId, date: new Date(data.date), ...data, trainingLoad }
    })
    res.json(record)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

// Analytics summary
app.get('/api/analytics/summary', authenticate, async (req, res) => {
  const days = parseInt(req.query.days) || 7
  const startDate = new Date()
  startDate.setDate(startDate.getDate() - days)
  
  const records = await prisma.fitnessRecord.findMany({
    where: { userId: req.userId, date: { gte: startDate } }
  })
  
  const avgEnergy = records.reduce((s, r) => s + (r.energyLevel || 0), 0) / (records.length || 1)
  const avgSleep = records.reduce((s, r) => s + (r.sleepHours || 0), 0) / (records.length || 1)
  
  res.json({ avgEnergy: Math.round(avgEnergy), avgSleep: Math.round(avgSleep * 10) / 10, count: records.length })
})

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Lea Fitness V2 Server running on port ${PORT}`)
})

process.on('SIGTERM', () => process.exit(0))