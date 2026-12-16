const API_URL = '/api/cart'

async function readResponse(response) {
  let data
  try {
    data = await response.json()
  } catch {
    data = {}
  }
  if (!response.ok) {
    const error = new Error(data.message || 'Cart request failed.')
    error.status = response.status
    throw error
  }
  return data
}

export async function getCustomerCart() {
  const response = await fetch(API_URL, {
    credentials: 'include',
    cache: 'no-store',
  })
  return readResponse(response)
}

export async function mergeCustomerCart(items) {
  const response = await fetch(`${API_URL}/merge`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  })
  return readResponse(response)
}

export async function replaceCustomerCart(items) {
  const response = await fetch(API_URL, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  })
  return readResponse(response)
}
