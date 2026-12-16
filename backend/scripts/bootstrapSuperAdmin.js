import 'dotenv/config'
import prisma from '../config/prisma.js'
import { bootstrapSuperAdmin, normalizeEmail } from '../services/adminService.js'

async function main() {
  const email = normalizeEmail(process.env.SUPER_ADMIN_BOOTSTRAP_EMAIL)
  const secret = process.env.SUPER_ADMIN_BOOTSTRAP_SECRET
  if (!email || !secret) {
    throw new Error('Bootstrap configuration is missing.')
  }

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    throw new Error('The configured owner account was not found.')
  }

  await bootstrapSuperAdmin({ userId: user.id, secret })
  console.log('Initial Super Admin bootstrap completed.')
}

main()
  .catch(() => {
    console.error('Initial Super Admin bootstrap was not completed.')
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
