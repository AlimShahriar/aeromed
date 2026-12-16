
const API_URL = '/api/medicines'

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  let data
  try {
    data = await response.json()
  } catch {
    data = {}
  }

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed (HTTP ${response.status}).`
    )
  }

  return data
}

export async function getAdminInventory(
  query = '',
  limit = 20,
  offset = 0,
  status = 'all'
) {
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
    offset: String(offset),
    status,
  })

  return apiRequest(`${API_URL}/admin/inventory?${params}`)
}

export async function updateMedicineInventory(id, updates) {
  return apiRequest(`${API_URL}/${id}/inventory`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  })
}

export async function createMedicine(medicine) {
  return apiRequest(`${API_URL}/admin`, {
    method: 'POST',
    body: JSON.stringify(medicine),
  })
}

export async function updateMedicine(id, updates) {
  return apiRequest(`${API_URL}/admin/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  })
}
