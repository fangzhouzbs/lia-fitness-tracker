const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')

const app = express()
const PORT = process.env.PORT || 8050
const prisma = new PrismaClient()

// Middleware
app.use(helmet())
app.use(cors())
app.use(express.json())

app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
}))

function generateTokens(userId, role) {
  const accessToken = jwt.sign({ userId, role }, process.env.JWT_SECRET || 'secret', { expiresIn: '15m' })
  const refreshToken = jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET || 'refresh-secret', { expiresIn: '7d' })
  return { accessToken, refreshToken }
}

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) return res.status(401).json({ error: 'No token' })
  try {
    const decoded = jwt.verify(authHeader.substring(7), process.env.JWT_SECRET || 'secret')
    req.userId = decoded.userId
    next()
  } catch { return res.status(401).json({ error: 'Invalid token' }) }
}

// Health
app.get('/health', (req, res) => res.json({ status: 'healthy', timestamp: new Date().toISOString() }))

// Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body
    const user = await prisma.user.findUnique({ where: { username } })
    if (!user || !user.isActive) return res.status(401).json({ message: 'Invalid credentials' })
    const isValid = await bcrypt.compare(password, user.passwordHash)
    if (!isValid) return res.status(401).json({ message: 'Invalid credentials' })
    const { accessToken, refreshToken } = generateTokens(user.id, 'athlete')
    res.json({ accessToken, refreshToken, user: { id: user.id, username: user.username, role: 'athlete' } })
  } catch (e) { res.status(500).json({ error: e.message }) }
})

// Get records
app.get('/api/records', authenticate, async (req, res) => {
  const records = await prisma.fitnessRecord.findMany({ where: { userId: req.userId }, orderBy: { date: 'desc' }, take: 30 })
  res.json(records)
})

// Create record
app.post('/api/records', authenticate, async (req, res) => {
  try {
    const data = req.body
    let tl = 0
    if (data.exercises && Array.isArray(data.exercises)) tl = data.exercises.reduce((t, ex) => t + (ex.sets||0)*(ex.reps||0)*(ex.weight||0), 0)
    const record = await prisma.fitnessRecord.upsert({
      where: { userId_date: { userId: req.userId, date: new Date(data.date) } },
      update: { ...data, trainingLoad: tl },
      create: { userId: req.userId, date: new Date(data.date), ...data, trainingLoad: tl }
    })
    res.json(record)
  } catch (e) { res.status(500).json({ error: e.message }) }
})

app.get('/api/analytics/summary', authenticate, async (req, res) => {
  const days = parseInt(req.query.days) || 7
  const start = new Date(); start.setDate(start.getDate() - days)
  const records = await prisma.fitnessRecord.findMany({ where: { userId: req.userId, date: { gte: start } } })
  const avgE = records.reduce((s,r) => s+(r.energyLevel||0),0)/(records.length||1)
  const avgS = records.reduce((s,r) => s+(r.sleepHours||0),0)/(records.length||1)
  res.json({ avgEnergy: Math.round(avgE), avgSleep: Math.round(avgS*10)/10, total: records.length })
})

app.listen(PORT, '0.0.0.0', () => console.log(`🚀 V2 Server on ${PORT}`))
process.on('SIGTERM', () => process.exit(0))