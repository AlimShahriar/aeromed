const API_URL = '/api/admin'

async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers,
    cache: 'no-store',
  })

  let data
  try {
    data = await response.json()
  } catch {
    data = {}
  }

  if (!response.ok) {
    throw new Error(data.message || `Request failed (HTTP ${response.status}).`)
  }

  return data
}

export function getAdminOverview() {
  return apiRequest('/overview')
}

export function getAdminTeam() {
  return apiRequest('/team')
}

export function createAdminInvitation(email) {
  return apiRequest('/invitations', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
}

export function revokeAdminInvitation(id) {
  return apiRequest(`/invitations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export function updateAdministratorRole(id, role) {
  return apiRequest(`/team/${encodeURIComponent(id)}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  })
}

export function removeAdministrator(id) {
  return apiRequest(`/team/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function acceptAdminInvitation(invitationData) {
  const response = await fetch(`${API_URL}/invitations/accept`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(invitationData),
    cache: 'no-store',
  })

  let data
  try {
    data = await response.json()
  } catch {
    data = {}
  }

  if (!response.ok) {
    throw new Error(data.message || `Request failed (HTTP ${response.status}).`)
  }
  return data
}
