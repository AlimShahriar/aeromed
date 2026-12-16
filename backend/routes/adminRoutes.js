import express from 'express'
import { rateLimit } from 'express-rate-limit'

import {
  acceptInvitation,
  getOverview,
  getTeam,
  inviteAdministrator,
  removeAdministrator,
  revokeInvitation,
  updateAdministratorRole,
} from '../controllers/adminController.js'
import { adminOnly, protect, superAdminOnly } from '../middleware/authMiddleware.js'

const router = express.Router()

const invitationAcceptanceLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Too many invitation attempts. Please try again later.',
  },
})

const invitationCreationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Too many administrator invitations. Please try again later.',
  },
})

router.post(
  '/invitations/accept',
  invitationAcceptanceLimiter,
  acceptInvitation
)

router.use(protect)
router.use(adminOnly)

router.get('/overview', getOverview)
router.get('/team', getTeam)
router.post(
  '/invitations',
  superAdminOnly,
  invitationCreationLimiter,
  inviteAdministrator
)
router.delete('/invitations/:id', superAdminOnly, revokeInvitation)
router.patch('/team/:id/role', superAdminOnly, updateAdministratorRole)
router.delete('/team/:id', superAdminOnly, removeAdministrator)

export default router
