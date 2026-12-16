import {
  acceptAdminInvitation,
  AdminServiceError,
  changeAdminRole,
  createAdminInvitation,
  getAdminOverview,
  listAdminInvitations,
  listAdminTeam,
  revokeAdminInvitation,
} from '../services/adminService.js'
import { publicUser } from '../services/authToken.js'
import { issueSession } from './authController.js'

function sendServiceError(res, error, fallbackMessage) {
  if (error instanceof AdminServiceError) {
    return res.status(error.status).json({ message: error.message })
  }

  console.error(fallbackMessage)
  return res.status(500).json({ message: fallbackMessage })
}

export async function acceptInvitation(req, res) {
  try {
    const user = await acceptAdminInvitation(req.body || {})
    await issueSession(res, user)
    return res.status(200).json({
      message: 'Administrator invitation accepted.',
      user: publicUser(user),
    })
  } catch (error) {
    return sendServiceError(res, error, 'Unable to accept the administrator invitation.')
  }
}

export async function getOverview(req, res) {
  try {
    return res.json(await getAdminOverview())
  } catch (error) {
    return sendServiceError(res, error, 'Unable to retrieve the administrator overview.')
  }
}

export async function getTeam(req, res) {
  try {
    const [administrators, invitations] = await Promise.all([
      listAdminTeam(),
      listAdminInvitations(),
    ])
    return res.json({ administrators, invitations })
  } catch (error) {
    return sendServiceError(res, error, 'Unable to retrieve administrator records.')
  }
}

export async function inviteAdministrator(req, res) {
  try {
    const invitation = await createAdminInvitation({
      email: req.body?.email,
      invitedById: req.user.id,
    })
    return res.status(201).json({
      message: 'Invitation email sent.',
      invitation,
    })
  } catch (error) {
    return sendServiceError(res, error, 'Unable to create the administrator invitation.')
  }
}

export async function revokeInvitation(req, res) {
  try {
    const revoked = await revokeAdminInvitation(req.params.id)
    if (!revoked) {
      return res.status(404).json({
        message: 'Pending invitation not found.',
      })
    }

    return res.json({ message: 'Invitation revoked.' })
  } catch (error) {
    return sendServiceError(res, error, 'Unable to revoke the administrator invitation.')
  }
}

export async function updateAdministratorRole(req, res) {
  try {
    const administrator = await changeAdminRole({
      userId: req.params.id,
      role: req.body?.role,
    })
    return res.json({
      message: 'Administrator role updated.',
      administrator: publicUser(administrator),
    })
  } catch (error) {
    return sendServiceError(res, error, 'Unable to update the administrator role.')
  }
}

export async function removeAdministrator(req, res) {
  try {
    const administrator = await changeAdminRole({
      userId: req.params.id,
      role: 'customer',
    })
    return res.json({
      message: 'Administrator access removed.',
      administrator: publicUser(administrator),
    })
  } catch (error) {
    return sendServiceError(res, error, 'Unable to remove administrator access.')
  }
}
