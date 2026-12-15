const API_URL = '/api/orders'

const getToken = () => localStorage.getItem('aeromedToken')

async function apiRequest(url, options = {}) {
  const token = getToken()

  if (!token) {
    throw new Error('Please log in to continue.')
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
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
    throw new Error(data.message || 'Unable to complete the order request.')
  }

  return data
}

export async function createOrder({
  items,
  deliveryAddress,
  paymentMethod = 'cash_on_delivery',
  notes = '',
}) {
  return apiRequest(API_URL, {
    method: 'POST',
    body: JSON.stringify({
      items,
      deliveryAddress,
      paymentMethod,
      notes,
    }),
  })
}

export async function getMyOrders() {
  return apiRequest(`${API_URL}/my-orders`)
}

export async function getMyOrderById(id) {
  return apiRequest(`${API_URL}/my-orders/${encodeURIComponent(id)}`)
}

export async function getAdminOrders(query = '', status = 'all') {
  const params = new URLSearchParams()

  if (query.trim()) {
    params.append('q', query.trim())
  }

  if (status && status !== 'all') {
    params.append('status', status)
  }

  const queryString = params.toString()
  return apiRequest(`${API_URL}/admin${queryString ? `?${queryString}` : ''}`)
}

export async function getAdminOrderById(id) {
  return apiRequest(`${API_URL}/admin/${encodeURIComponent(id)}`)
}

export async function updateAdminOrderStatus(id, orderStatus) {
  return apiRequest(`${API_URL}/admin/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ orderStatus }),
  })
}
