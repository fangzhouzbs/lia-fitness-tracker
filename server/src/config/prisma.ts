import { PrismaClient } from '@prisma/client'

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error']
})

// Handle connection errors
prisma.$on('error', (e) => {
  console.error('Prisma error:', e)
})

prisma.$on('warn', (e) => {
  console.warn('Prisma warning:', e)
})

export default prisma