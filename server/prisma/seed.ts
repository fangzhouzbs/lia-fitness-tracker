import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient({
  // 添加详细的错误日志用于调试
  log: ['query', 'info', 'warn', 'error']
})

async function main() {
  console.log('🌱 Starting database seed...')

  // Create roles
  const roles = [
    {
      name: 'admin',
      description: 'Full system access - can manage users and system settings'
    },
    {
      name: 'athlete',
      description: 'Full personal data access - can view and edit own data and reports'
    },
    {
      name: 'coach',
      description: 'Can view assigned athletes data and add training recommendations'
    },
    {
      name: 'viewer',
      description: 'Read-only access to dashboards and reports'
    }
  ]

  console.log('📦 Creating roles...')
  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: {},
      create: role
    })
  }

  // Create permissions
  const permissions = [
    // Dashboard
    { resource: 'dashboard', action: 'read', description: 'View dashboard' },
    // Records
    { resource: 'record', action: 'create', description: 'Create fitness records' },
    { resource: 'record', action: 'read', description: 'View fitness records' },
    { resource: 'record', action: 'update', description: 'Update fitness records' },
    { resource: 'record', action: 'delete', description: 'Delete fitness records' },
    // Analytics
    { resource: 'analytics', action: 'read', description: 'View analytics and reports' },
    // Settings
    { resource: 'settings', action: 'read', description: 'View settings' },
    { resource: 'settings', action: 'update', description: 'Update settings' },
    // Users (admin only)
    { resource: 'user', action: 'create', description: 'Create users' },
    { resource: 'user', action: 'read', description: 'View users' },
    { resource: 'user', action: 'update', description: 'Update users' },
    { resource: 'user', action: 'delete', description: 'Delete users' }
  ]

  console.log('📦 Creating permissions...')
  for (const perm of permissions) {
    await prisma.permission.upsert({
      where: {
        id: `${perm.resource}-${perm.action}`
      },
      update: {},
      create: {
        id: `${perm.resource}-${perm.action}`,
        ...perm
      }
    })
  }

  // Assign all permissions to admin role
  const adminRole = await prisma.role.findUnique({ where: { name: 'admin' } })
  const allPermissions = await prisma.permission.findMany()
  
  console.log('📦 Assigning permissions to admin role...')
  for (const perm of allPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: adminRole!.id,
          permissionId: perm.id
        }
      },
      update: {},
      create: {
        roleId: adminRole!.id,
        permissionId: perm.id
      }
    })
  }

  // Assign limited permissions to athlete role
  const athleteRole = await prisma.role.findUnique({ where: { name: 'athlete' } })
  const athletePerms = allPermissions.filter(p => 
    !['user', 'settings'].includes(p.resource) || 
    (p.resource === 'settings' && p.action === 'update')
  )

  console.log('📦 Assigning permissions to athlete role...')
  for (const perm of athletePerms) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: athleteRole!.id,
          permissionId: perm.id
        }
      },
      update: {},
      create: {
        roleId: athleteRole!.id,
        permissionId: perm.id
      }
    })
  }

  // Create default user "lea"
  console.log('📦 Creating default user...')
  const defaultPasswordHash = await bcrypt.hash('RE7VXp1Qms/NCpo6Go36lgNk6hWMI1yubfiHD5UwoTg=', 12)
  
  const defaultUser = await prisma.user.upsert({
    where: { username: 'lea' },
    update: {},
    create: {
      username: 'lea',
      email: 'lea@example.com',
      passwordHash: defaultPasswordHash,
      roleId: athleteRole!.id,
      isActive: true
    }
  })

  // Create default user preferences
  console.log('📦 Creating user preferences...')
  const defaultPrefs = [
    { preference: 'language', value: 'zh' },
    { preference: 'theme', value: 'light' },
    { preference: 'units', value: 'metric' }
  ]

  for (const pref of defaultPrefs) {
    await prisma.userPreference.upsert({
      where: {
        userId_preference: {
          userId: defaultUser.id,
          preference: pref.preference
        }
      },
      update: {},
      create: {
        userId: defaultUser.id,
        ...pref
      }
    })
  }

  console.log('✅ Database seed completed!')
  console.log('')
  console.log('📝 Default login credentials:')
  console.log('   Username: lea')
  console.log('   Password: RE7VXp1Qms/NCpo6Go36lgNk6hWMI1yubfiHD5UwoTg=')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })