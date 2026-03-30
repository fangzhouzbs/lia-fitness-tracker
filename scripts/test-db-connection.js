// 测试数据库连接脚本
const { PrismaClient } = require('@prisma/client')

async function testConnection() {
  console.log('🔗 测试数据库连接...')
  
  const prisma = new PrismaClient({
    log: ['query', 'info', 'warn', 'error']
  })
  
  try {
    await prisma.$connect()
    console.log('✅ 数据库连接成功')
    
    // 测试查询
    const users = await prisma.user.findMany()
    console.log(`📊 当前用户数量: ${users.length}`)
    
    const tables = await prisma.$queryRaw`SHOW TABLES`
    console.log(`🗂️  数据库表数量: ${tables.length}`)
    
  } catch (error) {
    console.error('❌ 数据库连接失败:', error.message)
  } finally {
    await prisma.$disconnect()
  }
}

testConnection()