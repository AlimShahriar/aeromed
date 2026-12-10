
const API_URL = 'http://localhost:5000/api/medicines'

const getToken = () => localStorage.getItem('aeromedToken')

async function apiRequest(url, options = {}) {
  const token = getToken()

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Request failed.')
  }

  return data
}

export async function getAdminInventory(query = '', limit = 20, offset = 0) {
  const params = new URLSearchParams({
    q: query,
    limit: String(limit),
    offset: String(offset),
  })

  return apiRequest(`${API_URL}/admin/inventory?${params}`)
}

export async function updateMedicineInventory(id, updates) {
  return apiRequest(`${API_URL}/${id}/inventory`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  })
}
