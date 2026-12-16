
const API_URL = '/api/medicines'

async function readApiResponse(response, fallbackMessage) {
  let data
  try {
    data = await response.json()
  } catch {
    data = {}
  }

  if (!response.ok) {
    const error = new Error(
      data.message || `${fallbackMessage} (HTTP ${response.status})`
    )
    error.status = response.status
    throw error
  }

  return data
}

export const getMedicines = async (
  query = '',
  category = 'All',
  limit = 20,
  offset = 0
) => {
  const params = new URLSearchParams()

  if (query.trim()) {
    params.append('q', query.trim())
  }

  if (category !== 'All') {
    params.append('category', category)
  }

  params.append('limit', limit)
  params.append('offset', offset)

  const response = await fetch(`${API_URL}?${params.toString()}`)
  return readApiResponse(response, 'Failed to fetch medicines')
}

export async function getMedicineCategories() {
  const response = await fetch(`${API_URL}/categories`)
  return readApiResponse(response, 'Failed to fetch medicine categories')
}

export async function getMedicineDetails(id) {
  const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`)
  return readApiResponse(response, 'Failed to fetch medicine details')
}
