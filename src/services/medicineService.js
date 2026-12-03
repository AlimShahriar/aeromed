
const API_URL = 'http://localhost:5000/api/medicines'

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
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.message || 'Failed to fetch medicines')
  }

  return data
}
