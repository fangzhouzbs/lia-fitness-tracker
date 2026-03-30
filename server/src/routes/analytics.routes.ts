import express, { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../config/prisma.js'

const router = express.Router()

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

// GET /api/analytics/summary - Get summary analytics
router.get('/summary', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId
    const { days = 7 } = req.query

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - Number(days))

    const records = await prisma.fitnessRecord.findMany({
      where: {
        userId,
        date: { gte: startDate }
      },
      orderBy: { date: 'asc' }
    })

    // Calculate averages
    const avgEnergy = records.reduce((sum, r) => sum + (r.energyLevel || 0), 0) / (records.length || 1)
    const avgSleep = records.reduce((sum, r) => sum + (r.sleepHours || 0), 0) / (records.length || 1)
    const avgSleepQuality = records.reduce((sum, r) => sum + (r.sleepQuality || 0), 0) / (records.length || 1)
    const avgRecovery = records.reduce((sum, r) => sum + (r.recoveryScore || 0), 0) / (records.length || 1)
    const avgReadiness = records.reduce((sum, r) => sum + (r.readinessScore || 0), 0) / (records.length || 1)
    const totalTrainingLoad = records.reduce((sum, r) => sum + (r.trainingLoad || 0), 0)
    const trainingDays = records.filter(r => r.trainingLoad && r.trainingLoad > 0).length

    res.json({
      period: `${days} days`,
      totalRecords: records.length,
      trainingDays,
      averages: {
        energy: Math.round(avgEnergy * 10) / 10,
        sleepHours: Math.round(avgSleep * 10) / 10,
        sleepQuality: Math.round(avgSleepQuality * 10) / 10,
        recovery: Math.round(avgRecovery * 10) / 10,
        readiness: Math.round(avgReadiness * 10) / 10,
        trainingLoad: Math.round(totalTrainingLoad)
      }
    })
  } catch (error) {
    next(error)
  }
})

// GET /api/analytics/trends - Get trend data for charts
router.get('/trends', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId
    const { metric, days = 30 } = req.query

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - Number(days))

    const records = await prisma.fitnessRecord.findMany({
      where: {
        userId,
        date: { gte: startDate }
      },
      orderBy: { date: 'asc' },
      select: {
        date: true,
        weight: true,
        energyLevel: true,
        fatigueLevel: true,
        sleepHours: true,
        sleepQuality: true,
        trainingLoad: true,
        recoveryScore: true,
        readinessScore: true,
        calories: true,
        protein: true
      }
    })

    // Format for charting
    const trends = records.map(r => ({
      date: r.date.toISOString().split('T')[0],
      weight: r.weight,
      energy: r.energyLevel,
      fatigue: r.fatigueLevel,
      sleepHours: r.sleepHours,
      sleepQuality: r.sleepQuality,
      trainingLoad: r.trainingLoad,
      recovery: r.recoveryScore,
      readiness: r.readinessScore,
      calories: r.calories,
      protein: r.protein
    }))

    res.json(trends)
  } catch (error) {
    next(error)
  }
})

// GET /api/analytics/insights - Get AI-powered insights
router.get('/insights', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId

    // Get last 14 days of data
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - 14)

    const records = await prisma.fitnessRecord.findMany({
      where: {
        userId,
        date: { gte: startDate }
      },
      orderBy: { date: 'asc' }
    })

    // Generate basic insights
    const insights: string[] = []

    if (records.length > 0) {
      // Sleep patterns
      const avgSleep = records.reduce((sum, r) => sum + (r.sleepHours || 0), 0) / records.length
      if (avgSleep < 7) {
        insights.push('您的平均睡眠时间低于推荐值7-9小时，建议增加睡眠时长以优化恢复。')
      }

      // Training frequency
      const trainingDays = records.filter(r => r.trainingLoad && r.trainingLoad > 0).length
      if (trainingDays < 3) {
        insights.push('本周训练天数较少，建议保持每周至少3次训练以维持 Fitness 水平。')
      }

      // Energy correlation
      const highEnergyDays = records.filter(r => (r.energyLevel || 0) >= 7).length
      if (highEnergyDays > records.length * 0.7) {
        insights.push('您的能量水平整体表现良好！继续保持规律作息和营养摄入。')
      }

      // Recovery patterns
      const avgRecovery = records.reduce((sum, r) => sum + (r.recoveryScore || 0), 0) / records.length
      if (avgRecovery < 50) {
        insights.push('恢复评分偏低，建议增加睡眠、减少高强度训练频率。')
      }
    }

    res.json({
      insights,
      generatedAt: new Date().toISOString()
    })
  } catch (error) {
    next(error)
  }
})

export default router