import express, { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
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

// GET /api/users/me - Get current user profile
router.get('/me', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId
    
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
        role: { select: { name: true, description: true } }
      }
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    res.json(user)
  } catch (error) {
    next(error)
  }
})

// PUT /api/users/me - Update current user profile
router.put('/me', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId
    const { email, password } = req.body

    const updateData: any = {}
    if (email) updateData.email = email
    if (password) {
      updateData.passwordHash = await bcrypt.hash(password, 12)
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        updatedAt: true
      }
    })

    res.json(user)
  } catch (error) {
    next(error)
  }
})

// GET /api/users/me/preferences - Get user preferences
router.get('/me/preferences', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId
    
    const preferences = await prisma.userPreference.findMany({
      where: { userId }
    })

    const prefMap = preferences.reduce((acc: any, pref) => {
      acc[pref.preference] = pref.value
      return acc
    }, {})

    res.json(prefMap)
  } catch (error) {
    next(error)
  }
})

// PUT /api/users/me/preferences - Update user preferences
router.put('/me/preferences', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req as any).userId
    const { preferences } = req.body

    // Upsert each preference
    for (const [key, value] of Object.entries(preferences)) {
      await prisma.userPreference.upsert({
        where: {
          userId_preference: {
            userId,
            preference: key
          }
        },
        update: { value: String(value) },
        create: {
          userId,
          preference: key,
          value: String(value)
        }
      })
    }

    res.json({ message: 'Preferences updated' })
  } catch (error) {
    next(error)
  }
})

export default router