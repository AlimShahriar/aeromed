import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { describe, it } from 'node:test'

import {
  acceptAdminInvitation,
  AdminServiceError,
  bootstrapSuperAdmin,
  changeAdminRole,
  createAdminInvitation,
  getAdminOverview,
  getInvitationStatus,
} from '../services/adminService.js'
import {
  adminOnly,
  protect,
  superAdminOnly,
} from '../middleware/authMiddleware.js'

function createMemoryPrisma() {
  const owner = {
    id: 'owner-1',
    name: 'Owner',
    email: 'owner@example.test',
    phone: '01700000000',
    address: 'Dhaka',
    password: 'stored-password-hash',
    role: 'customer',
    emailVerifiedAt: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  }
  const state = {
    invitations: [],
    users: [owner],
    bootstrap: { id: 'initial', completedAt: null, completedById: null },
    nextInvitationId: 1,
  }

  const client = {
    user: {
      findUnique: async ({ where }) => state.users.find(
        (user) => (where.id && user.id === where.id) ||
          (where.email && user.email === where.email)
      ) || null,
      findFirst: async ({ where }) => state.users.find(
        (user) => user.role === where.role
      ) || null,
      findMany: async ({ where }) => state.users.filter(
        (user) => user.role === where.role
      ),
      create: async ({ data }) => {
        const user = {
          ...data,
          id: `user-${state.users.length + 1}`,
          createdAt: new Date(),
        }
        state.users.push(user)
        return user
      },
      update: async ({ where, data }) => {
        const user = state.users.find((candidate) => candidate.id === where.id)
        Object.assign(user, data)
        return user
      },
    },
    adminInvitation: {
      create: async ({ data }) => {
        const invitation = {
          ...data,
          id: `invite-${state.nextInvitationId++}`,
          createdAt: new Date('2026-06-01T00:00:00.000Z'),
          acceptedAt: null,
          acceptedById: null,
          revokedAt: null,
        }
        state.invitations.push(invitation)
        return {
          id: invitation.id,
          email: invitation.email,
          createdAt: invitation.createdAt,
          expiresAt: invitation.expiresAt,
        }
      },
      findUnique: async ({ where }) => state.invitations.find(
        (invitation) => invitation.tokenHash === where.tokenHash
      ) || null,
      update: async ({ where, data }) => {
        const invitation = state.invitations.find(
          (candidate) => candidate.id === where.id
        )
        Object.assign(invitation, data)
        return invitation
      },
      updateMany: async ({ where, data }) => {
        let count = 0
        for (const invitation of state.invitations) {
          const matches =
            (!where.id || invitation.id === where.id) &&
            (!where.id?.not || invitation.id !== where.id.not) &&
            (!where.email || invitation.email === where.email) &&
            (!Object.hasOwn(where, 'acceptedAt') || invitation.acceptedAt === null) &&
            (!Object.hasOwn(where, 'revokedAt') || invitation.revokedAt === null)
          if (matches) {
            Object.assign(invitation, data)
            count += 1
          }
        }
        return { count }
      },
    },
    superAdminBootstrap: {
      findUnique: async () => ({ ...state.bootstrap }),
      update: async ({ data }) => {
        Object.assign(state.bootstrap, data)
        return { ...state.bootstrap }
      },
    },
    $queryRaw: async (strings, value) => {
      if (strings.join('').includes('SuperAdminBootstrap')) {
        return state.bootstrap ? [{ id: 'initial' }] : []
      }
      return state.invitations.some((invitation) => invitation.tokenHash === value)
        ? [{ id: 'invite' }]
        : []
    },
    $transaction: async (callback) => callback(client),
  }

  return { client, state }
}

function createResponse() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code
      return this
    },
    json(payload) {
      this.body = payload
      return this
    },
  }
}

describe('admin authorization middleware', () => {
  it('allows administrators, but denies customers and non-super admins to sensitive actions', () => {
    const customerResponse = createResponse()
    let customerPassed = false
    adminOnly(
      { user: { role: 'customer' } },
      customerResponse,
      () => { customerPassed = true }
    )
    assert.equal(customerPassed, false)
    assert.equal(customerResponse.statusCode, 403)

    let adminPassed = false
    adminOnly(
      { user: { role: 'admin' } },
      createResponse(),
      () => { adminPassed = true }
    )
    assert.equal(adminPassed, true)

    const superResponse = createResponse()
    let superPassed = false
    superAdminOnly(
      { user: { role: 'admin' } },
      superResponse,
      () => { superPassed = true }
    )
    assert.equal(superPassed, false)
    assert.equal(superResponse.statusCode, 403)
  })

  it('rejects unauthenticated access before resolving an account', async () => {
    const response = createResponse()
    let passed = false
    await protect(
      { headers: {} },
      response,
      () => { passed = true }
    )
    assert.equal(passed, false)
    assert.equal(response.statusCode, 401)
  })
})

describe('one-time Super Admin bootstrap', () => {
  it('promotes only the configured owner and permanently consumes the bootstrap state', async () => {
    const { client, state } = createMemoryPrisma()
    state.users[0].emailVerifiedAt = new Date('2026-05-31T00:00:00.000Z')
    const env = {
      SUPER_ADMIN_BOOTSTRAP_EMAIL: ' OWNER@example.test ',
      SUPER_ADMIN_BOOTSTRAP_SECRET: 's'.repeat(32),
    }

    const owner = await bootstrapSuperAdmin({
      userId: 'owner-1',
      secret: env.SUPER_ADMIN_BOOTSTRAP_SECRET,
      prismaClient: client,
      env,
      now: new Date('2026-06-01T00:00:00.000Z'),
    })

    assert.equal(owner.role, 'super_admin')
    assert.equal(owner.emailVerifiedAt.toISOString(), '2026-05-31T00:00:00.000Z')
    assert.equal(state.bootstrap.completedById, owner.id)

    await assert.rejects(
      bootstrapSuperAdmin({
        userId: 'owner-1',
        secret: env.SUPER_ADMIN_BOOTSTRAP_SECRET,
        prismaClient: client,
        env,
      }),
      (error) => error instanceof AdminServiceError && error.status === 409
    )
  })

  it('rejects incorrect secrets without changing the owner role', async () => {
    const { client, state } = createMemoryPrisma()
    await assert.rejects(
      bootstrapSuperAdmin({
        userId: 'owner-1',
        secret: 'x'.repeat(32),
        prismaClient: client,
        env: {
          SUPER_ADMIN_BOOTSTRAP_EMAIL: 'owner@example.test',
          SUPER_ADMIN_BOOTSTRAP_SECRET: 's'.repeat(32),
        },
      }),
      (error) => error instanceof AdminServiceError && error.status === 401
    )
    assert.equal(state.users[0].role, 'customer')
  })

  it('refuses to bootstrap an account outside the configured owner email', async () => {
    const { client, state } = createMemoryPrisma()
    await assert.rejects(
      bootstrapSuperAdmin({
        userId: 'owner-1',
        secret: 's'.repeat(32),
        prismaClient: client,
        env: {
          SUPER_ADMIN_BOOTSTRAP_EMAIL: 'different@example.test',
          SUPER_ADMIN_BOOTSTRAP_SECRET: 's'.repeat(32),
        },
      }),
      (error) => error instanceof AdminServiceError && error.status === 403
    )
    assert.equal(state.users[0].role, 'customer')
    assert.equal(state.bootstrap.completedAt, null)
  })

  it('does not automatically verify an unverified bootstrap owner', async () => {
    const { client, state } = createMemoryPrisma()
    await assert.rejects(
      bootstrapSuperAdmin({
        userId: 'owner-1',
        secret: 's'.repeat(32),
        prismaClient: client,
        env: {
          SUPER_ADMIN_BOOTSTRAP_EMAIL: 'owner@example.test',
          SUPER_ADMIN_BOOTSTRAP_SECRET: 's'.repeat(32),
        },
      }),
      (error) => error instanceof AdminServiceError && error.status === 403
    )
    assert.equal(state.users[0].role, 'customer')
    assert.equal(state.users[0].emailVerifiedAt, null)
  })
})

describe('administrator invitations', () => {
  it('stores only a token hash and accepts a verified invitation once', async () => {
    const { client, state } = createMemoryPrisma()
    let sentUrl = ''
    const invitation = await createAdminInvitation({
      email: '  NEW.ADMIN@example.test ',
      invitedById: 'owner-1',
      prismaClient: client,
      appUrl: 'https://aeromed.example',
      now: new Date('2026-06-01T00:00:00.000Z'),
      sendEmail: async ({ inviteUrl }) => { sentUrl = inviteUrl },
    })

    const token = new URL(sentUrl).hash.slice('#token='.length)
    const expectedHash = createHash('sha256').update(token).digest('hex')
    assert.equal(invitation.email, 'new.admin@example.test')
    assert.equal(invitation.status, 'pending')
    assert.equal(state.invitations[0].tokenHash, expectedHash)
    assert.equal(JSON.stringify(invitation).includes(token), false)
    assert.equal(new URL(sentUrl).pathname, '/admin/invitations/accept')

    const user = await acceptAdminInvitation({
      token,
      name: 'New Administrator',
      phone: '01700000001',
      address: 'Chattogram',
      password: 'secure-password',
      role: 'super_admin',
      prismaClient: client,
      now: new Date('2026-06-02T00:00:00.000Z'),
    })

    assert.equal(user.role, 'admin')
    assert.equal(user.email, 'new.admin@example.test')
    assert.equal(user.emailVerifiedAt.toISOString(), '2026-06-02T00:00:00.000Z')
    assert.notEqual(user.password, 'secure-password')
    assert.ok(state.invitations[0].acceptedAt)

    await assert.rejects(
      acceptAdminInvitation({ token, prismaClient: client }),
      (error) => error instanceof AdminServiceError && error.status === 410
    )
  })

  it('promotes an existing customer without changing their password', async () => {
    const { client, state } = createMemoryPrisma()
    const existing = {
      id: 'existing-1',
      name: 'Existing Customer',
      email: 'existing@example.test',
      phone: '01700000002',
      address: 'Sylhet',
      password: 'existing-password-hash',
      role: 'customer',
      emailVerifiedAt: null,
    }
    const acceptedAt = new Date('2026-06-02T00:00:00.000Z')
    state.users.push(existing)
    let sentUrl = ''
    await createAdminInvitation({
      email: existing.email,
      invitedById: 'owner-1',
      prismaClient: client,
      appUrl: 'https://aeromed.example',
      sendEmail: async ({ inviteUrl }) => { sentUrl = inviteUrl },
    })

    const token = new URLSearchParams(new URL(sentUrl).hash.slice(1)).get('token')
    const promoted = await acceptAdminInvitation({
      token,
      prismaClient: client,
      now: acceptedAt,
    })

    assert.equal(promoted.id, existing.id)
    assert.equal(promoted.role, 'admin')
    assert.equal(promoted.password, 'existing-password-hash')
    assert.equal(promoted.emailVerifiedAt.toISOString(), acceptedAt.toISOString())
  })

  it('preserves an existing email verification timestamp when promoting a customer', async () => {
    const { client, state } = createMemoryPrisma()
    const verifiedAt = new Date('2026-05-01T00:00:00.000Z')
    const existing = {
      id: 'existing-verified',
      name: 'Verified Customer',
      email: 'verified@example.test',
      phone: '01700000003',
      address: 'Khulna',
      password: 'existing-password-hash',
      role: 'customer',
      emailVerifiedAt: verifiedAt,
    }
    state.users.push(existing)
    let sentUrl = ''
    await createAdminInvitation({
      email: existing.email,
      invitedById: 'owner-1',
      prismaClient: client,
      appUrl: 'https://aeromed.example',
      sendEmail: async ({ inviteUrl }) => { sentUrl = inviteUrl },
    })

    const token = new URLSearchParams(new URL(sentUrl).hash.slice(1)).get('token')
    const promoted = await acceptAdminInvitation({
      token,
      prismaClient: client,
      now: new Date('2026-06-02T00:00:00.000Z'),
    })

    assert.equal(promoted.role, 'admin')
    assert.equal(promoted.emailVerifiedAt, verifiedAt)
  })

  it('rejects insecure administrator invitation URLs in production and on Vercel', async () => {
    for (const env of [
      { NODE_ENV: 'production' },
      { NODE_ENV: 'development', VERCEL: '1' },
    ]) {
      const { client, state } = createMemoryPrisma()
      let emailSent = false

      await assert.rejects(
        createAdminInvitation({
          email: 'new.admin@example.test',
          invitedById: 'owner-1',
          prismaClient: client,
          appUrl: 'http://aeromed.example',
          env,
          sendEmail: async () => { emailSent = true },
        }),
        (error) => error instanceof AdminServiceError && error.status === 503
      )

      assert.equal(emailSent, false)
      assert.equal(state.invitations[0].revokedAt instanceof Date, true)
    }
  })

  it('rejects expired invitation tokens', async () => {
    const { client, state } = createMemoryPrisma()
    const token = 'a'.repeat(43)
    state.invitations.push({
      id: 'expired-1',
      email: 'old@example.test',
      tokenHash: createHash('sha256').update(token).digest('hex'),
      invitedById: 'owner-1',
      expiresAt: new Date('2026-05-01T00:00:00.000Z'),
      acceptedAt: null,
      revokedAt: null,
    })

    assert.equal(
      getInvitationStatus(state.invitations[0], new Date('2026-06-01T00:00:00.000Z')),
      'expired'
    )
    await assert.rejects(
      acceptAdminInvitation({
        token,
        prismaClient: client,
        now: new Date('2026-06-01T00:00:00.000Z'),
      }),
      (error) => error instanceof AdminServiceError && error.status === 410
    )
  })

  it('revokes a newly-created invitation if email delivery fails', async () => {
    const { client, state } = createMemoryPrisma()
    await assert.rejects(
      createAdminInvitation({
        email: 'new.admin@example.test',
        invitedById: 'owner-1',
        prismaClient: client,
        appUrl: 'https://aeromed.example',
        sendEmail: async () => { throw new Error('provider failure') },
      }),
      (error) => error instanceof AdminServiceError && error.status === 503
    )
    assert.equal(state.invitations.length, 1)
    assert.equal(state.invitations[0].revokedAt instanceof Date, true)
  })

  it('prevents demotion of the last Super Admin', async () => {
    const { client, state } = createMemoryPrisma()
    state.users[0].role = 'super_admin'
    state.users[0].emailVerifiedAt = new Date()

    await assert.rejects(
      changeAdminRole({
        userId: 'owner-1',
        role: 'customer',
        prismaClient: client,
      }),
      (error) => error instanceof AdminServiceError && error.status === 409
    )
    assert.equal(state.users[0].role, 'super_admin')
  })

  it('allows authorized role changes when another Super Admin remains', async () => {
    const { client, state } = createMemoryPrisma()
    state.users[0].role = 'super_admin'
    state.users[0].emailVerifiedAt = new Date()
    state.users.push({
      id: 'admin-2',
      name: 'Admin',
      email: 'admin@example.test',
      role: 'admin',
      emailVerifiedAt: new Date(),
    })

    const promoted = await changeAdminRole({
      userId: 'admin-2',
      role: 'super_admin',
      prismaClient: client,
    })
    assert.equal(promoted.role, 'super_admin')

    const demoted = await changeAdminRole({
      userId: 'owner-1',
      role: 'admin',
      prismaClient: client,
    })
    assert.equal(demoted.role, 'admin')
  })
})

describe('admin overview queries', () => {
  it('queries Order.orderStatus and returns recent order status for the dashboard', async () => {
    const orderQueries = []
    const stubPrisma = {
      medicine: {
        count: async () => 12,
        findMany: async () => [
          {
            id: 'med-1',
            name: 'Napa',
            stockQuantity: 10,
            isActive: true,
            updatedAt: new Date('2026-12-16T00:00:00.000Z'),
          },
        ],
      },
      user: {
        count: async () => 4,
      },
      order: {
        count: async (args = {}) => {
          orderQueries.push(args)
          assert.equal(Object.hasOwn(args.where || {}, 'status'), false)
          return 2
        },
        findMany: async (args) => {
          orderQueries.push(args)
          assert.equal(args.select.orderStatus, true)
          assert.equal(Object.hasOwn(args.select, 'status'), false)
          return [
            {
              id: 'ord-1',
              orderNumber: 'AER-1001',
              orderStatus: 'preparing',
              totalAmount: '250.50',
              createdAt: new Date('2026-12-16T00:00:00.000Z'),
              customer: { name: 'Customer', email: 'customer@example.test' },
              _count: { items: 2 },
            },
          ]
        },
      },
    }

    const overview = await getAdminOverview(stubPrisma)
    assert.equal(overview.orders.pending, 2)
    assert.equal(overview.orders.dispatched, 2)
    assert.equal(overview.orders.delivered, 2)
    assert.equal(overview.recentOrders[0].orderStatus, 'preparing')
    assert.equal(overview.recentOrders[0].status, 'preparing')
    assert.equal(overview.recentOrders[0].totalAmount, 250.5)
    assert.equal(orderQueries.length, 5)
  })
})
