import express, { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../config/prisma.js'

const router = express.Router()

// Authentication middleware
function authenticate(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' })
  }

  const token = authHeader.substring(7)
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as { userId: string }
    ;(req as any).userId = decoded.userId
    next()
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' })
  }
}

// GET /api/records - Get all records for current user
router.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId
    const { startDate, endDate, limit = 30 } = req.query

    const records = await prisma.fitnessRecord.findMany({
      where: {
        userId,
        ...(startDate && endDate ? {
          date: {
            gte: new Date(startDate as string),
            lte: new Date(endDate as string)
          }
        } : {})
      },
      orderBy: { date: 'desc' },
      take: Number(limit)
    })

    res.json(records)
  } catch (error) {
    next(error)
  }
})

// GET /api/records/:date - Get record for specific date
router.get('/:date', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId
    const { date } = req.params

    const record = await prisma.fitnessRecord.findUnique({
      where: {
        userId_date: {
          userId,
          date: new Date(date)
        }
      }
    })

    res.json(record || { data: null })
  } catch (error) {
    next(error)
  }
})

// POST /api/records - Create or update record
router.post('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId
    const data = req.body

    // Calculate training load
    let trainingLoad = 0
    if (data.exercises && Array.isArray(data.exercises)) {
      trainingLoad = data.exercises.reduce((total: number, ex: any) => {
        return total + (ex.sets || 0) * (ex.reps || 0) * (ex.weight || 0) * (ex.rpe || 1)
      }, 0)
    }

    // Calculate recovery and readiness scores
    const recoveryScore = calculateRecoveryScore(data)
    const readinessScore = calculateReadinessScore(data, recoveryScore)

    const record = await prisma.fitnessRecord.upsert({
      where: {
        userId_date: {
          userId,
          date: new Date(data.date)
        }
      },
      update: {
        ...data,
        trainingLoad,
        recoveryScore,
        readinessScore
      },
      create: {
        userId,
        date: new Date(data.date),
        ...data,
        trainingLoad,
        recoveryScore,
        readinessScore
      }
    })

    res.json(record)
  } catch (error) {
    next(error)
  }
})

// Helper functions for calculations
function calculateRecoveryScore(data: any): number {
  const sleepHours = data.sleepHours || 0
  const sleepQuality = data.sleepQuality || 5
  const energyLevel = data.energyLevel || 5
  const stressLevel = data.stressLevel || 5
  const fatigueLevel = data.fatigueLevel || 5

  return Math.max(0, Math.min(100,
    0.35 * sleepHours * 10 +
    0.25 * sleepQuality * 10 +
    0.20 * energyLevel * 10 -
    0.10 * stressLevel * 10 -
    0.10 * fatigueLevel * 10
  ))
}

function calculateReadinessScore(data: any, recoveryScore: number): number {
  const sleepScore = data.sleepQuality || 5
  const energyLevel = data.energyLevel || 5
  const nutritionScore = calculateNutritionScore(data)
  const fatigueLevel = data.fatigueLevel || 5

  return Math.max(0, Math.min(100,
    0.30 * sleepScore * 10 +
    0.20 * energyLevel * 10 +
    0.20 * recoveryScore +
    0.15 * nutritionScore +
    0.15 * (100 - fatigueLevel * 10)
  ))
}

function calculateNutritionScore(data: any): number {
  const protein = data.protein || 0
  const carbs = data.carbohydrates || 0
  const calories = data.calories || 0
  
  // Basic scoring - should be customized based on user goals
  const proteinScore = Math.min(100, (protein / 150) * 100)
  const carbScore = Math.min(100, (carbs / 250) * 100)
  const calorieScore = calories > 0 ? 80 : 50 // Simplified
  
  return (proteinScore + carbScore + calorieScore) / 3
}

export default router