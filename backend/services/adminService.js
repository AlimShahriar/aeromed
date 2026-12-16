import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import bcrypt from 'bcryptjs'
import prisma from '../config/prisma.js'
import { sendAdminInvitation } from './emailService.js'

const BOOTSTRAP_ROW_ID = 'initial'
const INVITATION_LIFETIME_MS = 48 * 60 * 60 * 1000

export class AdminServiceError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.name = 'AdminServiceError'
    this.status = status
  }
}

export function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : ''
}

export function getInvitationStatus(invitation, now = new Date()) {
  if (invitation.acceptedAt) return 'accepted'
  if (invitation.revokedAt) return 'revoked'
  if (new Date(invitation.expiresAt).getTime() <= now.getTime()) {
    return 'expired'
  }
  return 'pending'
}

function hashInvitationToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

function safeEqualSecret(value, expected) {
  const supplied = Buffer.from(value || '')
  const configured = Buffer.from(expected || '')
  return (
    supplied.length === configured.length &&
    supplied.length > 0 &&
    timingSafeEqual(supplied, configured)
  )
}

function makeInvitationUrl(
  token,
  configuredAppUrl = process.env.APP_URL,
  env = process.env
) {
  let appUrl
  try {
    appUrl = new URL(configuredAppUrl)
  } catch {
    throw new AdminServiceError('Administrator invitation email is not configured.', 503)
  }

  if (
    !['http:', 'https:'].includes(appUrl.protocol) ||
    ((env.NODE_ENV === 'production' || env.VERCEL === '1') &&
      appUrl.protocol !== 'https:')
  ) {
    throw new AdminServiceError('Administrator invitation email is not configured.', 503)
  }

  return `${appUrl.origin}/admin/invitations/accept#token=${encodeURIComponent(token)}`
}

async function lockBootstrapRow(transaction) {
  const rows = await transaction.$queryRaw`
    SELECT "id" FROM "SuperAdminBootstrap"
    WHERE "id" = ${BOOTSTRAP_ROW_ID}
    FOR UPDATE
  `
  return rows.length > 0
}

export async function bootstrapSuperAdmin({
  userId,
  secret,
  prismaClient = prisma,
  env = process.env,
  now = new Date(),
}) {
  const bootstrapEmail = normalizeEmail(env.SUPER_ADMIN_BOOTSTRAP_EMAIL)

  if (
    typeof env.SUPER_ADMIN_BOOTSTRAP_SECRET !== 'string' ||
    Buffer.byteLength(env.SUPER_ADMIN_BOOTSTRAP_SECRET) < 32 ||
    !bootstrapEmail
  ) {
    throw new AdminServiceError('Super Admin bootstrap is not configured.', 503)
  }

  if (!safeEqualSecret(secret, env.SUPER_ADMIN_BOOTSTRAP_SECRET)) {
    throw new AdminServiceError('Invalid bootstrap credentials.', 401)
  }

  const outcome = await prismaClient.$transaction(async (transaction) => {
    if (!(await lockBootstrapRow(transaction))) {
      return { unavailable: true }
    }

    const state = await transaction.superAdminBootstrap.findUnique({
      where: { id: BOOTSTRAP_ROW_ID },
    })
    if (!state || state.completedAt) return { unavailable: true }

    const existingSuperAdmin = await transaction.user.findFirst({
      where: { role: 'super_admin' },
      select: { id: true },
    })
    if (existingSuperAdmin) {
      await transaction.superAdminBootstrap.update({
        where: { id: BOOTSTRAP_ROW_ID },
        data: {
          completedAt: now,
          completedById: existingSuperAdmin.id,
        },
      })
      return { unavailable: true }
    }

    const user = await transaction.user.findUnique({
      where: { id: userId },
    })
    if (!user || normalizeEmail(user.email) !== bootstrapEmail) {
      throw new AdminServiceError('This account is not authorized to bootstrap AeroMed.', 403)
    }
    if (!user.emailVerifiedAt) {
      throw new AdminServiceError('Verify the owner email before Super Admin bootstrap.', 403)
    }

    const updatedUser = await transaction.user.update({
      where: { id: userId },
      data: {
        role: 'super_admin',
      },
    })

    await transaction.superAdminBootstrap.update({
      where: { id: BOOTSTRAP_ROW_ID },
      data: {
        completedAt: now,
        completedById: userId,
      },
    })

    return { user: updatedUser }
  })

  if (!outcome.user) {
    throw new AdminServiceError('Super Admin bootstrap is unavailable.', 409)
  }
  return outcome.user
}

export async function createAdminInvitation({
  email,
  invitedById,
  prismaClient = prisma,
  sendEmail = sendAdminInvitation,
  appUrl = process.env.APP_URL,
  env = process.env,
  now = new Date(),
}) {
  const normalizedEmail = normalizeEmail(email)
  if (
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    throw new AdminServiceError('Enter a valid email address.')
  }

  const existingUser = await prismaClient.user.findUnique({
    where: { email: normalizedEmail },
    select: { role: true },
  })
  if (existingUser && existingUser.role !== 'customer') {
    throw new AdminServiceError('This email already belongs to an administrator.', 409)
  }

  const inviter = await prismaClient.user.findUnique({
    where: { id: invitedById },
    select: { name: true },
  })
  if (!inviter) {
    throw new AdminServiceError('The inviting administrator no longer exists.', 404)
  }

  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(now.getTime() + INVITATION_LIFETIME_MS)
  const tokenHash = hashInvitationToken(token)

  const invitation = await prismaClient.adminInvitation.create({
    data: {
      email: normalizedEmail,
      tokenHash,
      invitedById,
      expiresAt,
    },
    select: {
      id: true,
      email: true,
      createdAt: true,
      expiresAt: true,
    },
  })

  try {
    await sendEmail({
      email: normalizedEmail,
      inviteUrl: makeInvitationUrl(token, appUrl, env),
      inviterName: inviter.name,
      expiresAt,
    })
  } catch {
    await prismaClient.adminInvitation.updateMany({
      where: { id: invitation.id, acceptedAt: null },
      data: { revokedAt: new Date() },
    })
    throw new AdminServiceError('Unable to send the administrator invitation.', 503)
  }

  await prismaClient.adminInvitation.updateMany({
    where: {
      email: normalizedEmail,
      id: { not: invitation.id },
      acceptedAt: null,
      revokedAt: null,
      expiresAt: { gt: now },
    },
    data: { revokedAt: now },
  })

  return { ...invitation, status: 'pending' }
}

export async function acceptAdminInvitation({
  token,
  name,
  password,
  phone,
  address,
  prismaClient = prisma,
  now = new Date(),
}) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    throw new AdminServiceError('This administrator invitation is invalid.', 400)
  }

  const normalizedName = typeof name === 'string' ? name.trim() : ''
  const normalizedPhone = typeof phone === 'string' ? phone.trim() : ''
  const normalizedAddress = typeof address === 'string' ? address.trim() : ''
  const passwordIsValid =
    typeof password === 'string' && password.length >= 8 && password.length <= 128
  const hashedPassword = passwordIsValid ? await bcrypt.hash(password, 12) : null
  const tokenHash = hashInvitationToken(token)

  const outcome = await prismaClient.$transaction(async (transaction) => {
    const rows = await transaction.$queryRaw`
      SELECT "id" FROM "AdminInvitation"
      WHERE "tokenHash" = ${tokenHash}
      FOR UPDATE
    `
    if (rows.length === 0) {
      throw new AdminServiceError('This administrator invitation is invalid or expired.', 410)
    }

    const invitation = await transaction.adminInvitation.findUnique({
      where: { tokenHash },
    })
    if (
      !invitation ||
      invitation.acceptedAt ||
      invitation.revokedAt ||
      new Date(invitation.expiresAt).getTime() <= now.getTime()
    ) {
      throw new AdminServiceError('This administrator invitation is invalid or expired.', 410)
    }

    let user = await transaction.user.findUnique({
      where: { email: invitation.email },
    })
    if (user && user.role !== 'customer') {
      throw new AdminServiceError('This invitation can no longer be accepted.', 409)
    }

    if (!user) {
      if (
        !normalizedName ||
        normalizedName.length > 120 ||
        !normalizedPhone ||
        normalizedPhone.length > 40 ||
        !normalizedAddress ||
        normalizedAddress.length > 500 ||
        !passwordIsValid
      ) {
        throw new AdminServiceError(
          'Provide your name, phone, address, and a password of at least 8 characters.'
        )
      }

      user = await transaction.user.create({
        data: {
          name: normalizedName,
          email: invitation.email,
          phone: normalizedPhone,
          address: normalizedAddress,
          password: hashedPassword,
          role: 'admin',
          emailVerifiedAt: now,
        },
      })
    } else {
      user = await transaction.user.update({
        where: { id: user.id },
        data: {
          role: 'admin',
          emailVerifiedAt: user.emailVerifiedAt ?? now,
        },
      })
    }

    await transaction.adminInvitation.update({
      where: { id: invitation.id },
      data: {
        acceptedAt: now,
        acceptedById: user.id,
      },
    })

    await transaction.adminInvitation.updateMany({
      where: {
        email: invitation.email,
        id: { not: invitation.id },
        acceptedAt: null,
        revokedAt: null,
      },
      data: { revokedAt: now },
    })

    return { user }
  })

  return outcome.user
}

export async function listAdminTeam(prismaClient = prisma) {
  const admins = await prismaClient.user.findMany({
    where: { role: { in: ['admin', 'super_admin'] } },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      emailVerifiedAt: true,
      createdAt: true,
    },
    orderBy: [{ role: 'asc' }, { name: 'asc' }],
  })
  return admins
}

export async function listAdminInvitations(prismaClient = prisma, now = new Date()) {
  const invitations = await prismaClient.adminInvitation.findMany({
    select: {
      id: true,
      email: true,
      createdAt: true,
      expiresAt: true,
      acceptedAt: true,
      revokedAt: true,
      invitedBy: { select: { id: true, name: true, email: true } },
      acceptedBy: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return invitations.map((invitation) => ({
    ...invitation,
    status: getInvitationStatus(invitation, now),
  }))
}

export async function revokeAdminInvitation(
  invitationId,
  prismaClient = prisma,
  now = new Date()
) {
  const result = await prismaClient.adminInvitation.updateMany({
    where: {
      id: invitationId,
      acceptedAt: null,
      revokedAt: null,
    },
    data: { revokedAt: now },
  })
  return result.count > 0
}

export async function changeAdminRole({
  userId,
  role,
  prismaClient = prisma,
  now = new Date(),
}) {
  if (!['admin', 'super_admin', 'customer'].includes(role)) {
    throw new AdminServiceError('Invalid administrator role.')
  }

  return prismaClient.$transaction(async (transaction) => {
    if (!(await lockBootstrapRow(transaction))) {
      throw new AdminServiceError('Administrator role management is unavailable.', 503)
    }

    const target = await transaction.user.findUnique({
      where: { id: userId },
    })
    if (!target || !['admin', 'super_admin'].includes(target.role)) {
      throw new AdminServiceError('Administrator not found.', 404)
    }

    if (role === 'admin' && target.role === 'admin') return target

    if (role === 'super_admin' && !target.emailVerifiedAt) {
      throw new AdminServiceError('Verify the administrator email before promotion.', 409)
    }

    if (role === 'customer' || role === 'admin') {
      if (target.role === 'super_admin' && role !== 'super_admin') {
        const superAdmins = await transaction.user.findMany({
          where: { role: 'super_admin' },
          select: { id: true },
        })
        if (superAdmins.length <= 1) {
          throw new AdminServiceError('The last Super Admin cannot be demoted or removed.', 409)
        }
      }
    }

    const updated = await transaction.user.update({
      where: { id: userId },
      data: { role },
    })

    if (role === 'customer') {
      await transaction.adminInvitation.updateMany({
        where: {
          email: normalizeEmail(target.email),
          acceptedAt: null,
          revokedAt: null,
        },
        data: { revokedAt: now },
      })
    }

    return updated
  })
}

export async function getAdminOverview(prismaClient = prisma) {
  const [
    activeMedicines,
    inactiveMedicines,
    outOfStockMedicines,
    customerCount,
    adminCount,
    totalOrders,
    pendingOrders,
    dispatchedOrders,
    deliveredOrders,
    recentOrders,
    recentMedicines,
  ] = await Promise.all([
    prismaClient.medicine.count({ where: { isActive: true } }),
    prismaClient.medicine.count({ where: { isActive: false } }),
    prismaClient.medicine.count({ where: { stockQuantity: 0 } }),
    prismaClient.user.count({ where: { role: 'customer' } }),
    prismaClient.user.count({ where: { role: { in: ['admin', 'super_admin'] } } }),
    prismaClient.order.count(),
    prismaClient.order.count({
      where: { orderStatus: { in: ['pending', 'confirmed', 'preparing'] } },
    }),
    prismaClient.order.count({ where: { orderStatus: 'dispatched' } }),
    prismaClient.order.count({ where: { orderStatus: 'delivered' } }),
    prismaClient.order.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        orderNumber: true,
        orderStatus: true,
        totalAmount: true,
        createdAt: true,
        customer: { select: { name: true, email: true } },
        _count: { select: { items: true } },
      },
    }),
    prismaClient.medicine.findMany({
      take: 6,
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        name: true,
        stockQuantity: true,
        isActive: true,
        updatedAt: true,
      },
    }),
  ])

  return {
    inventory: { activeMedicines, inactiveMedicines, outOfStockMedicines },
    customers: customerCount,
    administrators: adminCount,
    orders: {
      total: totalOrders,
      pending: pendingOrders,
      dispatched: dispatchedOrders,
      delivered: deliveredOrders,
    },
    recentOrders: recentOrders.map((order) => ({
      ...order,
      status: order.orderStatus,
      totalAmount: Number(order.totalAmount),
    })),
    recentMedicines,
  }
}
