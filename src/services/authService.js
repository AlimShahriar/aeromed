
const API_URL = '/api/auth'

async function readResponse(response, fallbackMessage) {
  let data
  try {
    data = await response.json()
  } catch {
    data = {}
  }

  if (!response.ok) {
    const error = new Error(
      data.message || `${fallbackMessage} (HTTP ${response.status}).`
    )
    error.status = response.status
    throw error
  }

  return data
}

// Register a new customer
export const registerUser = async (userData) => {
  const response = await fetch(`${API_URL}/register`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(userData),
  })

  return readResponse(response, 'Registration failed')
}

// Log in an existing customer
export const loginUser = async (credentials) => {
  const response = await fetch(`${API_URL}/login`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(credentials),
  })

  return readResponse(response, 'Login failed')
}

// Get the currently authenticated user
export const getCurrentUser = async () => {
  const requestSession = async () => fetch(`${API_URL}/me`, {
    credentials: 'include',
    cache: 'no-store',
  })

  let response = await requestSession()
  if (response.status === 401) {
    const refreshResponse = await fetch(`${API_URL}/refresh`, {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
    })
    if (refreshResponse.ok) {
      response = await requestSession()
    }
  }
  const data = await readResponse(response, 'Authentication failed')

  if (!data?.user) {
    const error = new Error('Invalid session response')
    error.status = 401
    throw error
  }

  return data.user
}

export const logoutUser = async () => {
  await fetch(`${API_URL}/logout`, {
    method: 'POST',
    credentials: 'include',
  })
}

export const updateUserProfile = async (profile) => {
  const response = await fetch(`${API_URL}/me`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  })
  return readResponse(response, 'Profile update failed')
}

export async function resendEmailVerification() {
  const response = await fetch(`${API_URL}/email/resend`, {
    method: 'POST',
    credentials: 'include',
  })
  return readResponse(response, 'Unable to send verification email')
}

export async function verifyEmail(token) {
  const response = await fetch(`${API_URL}/email/verify`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  })
  return readResponse(response, 'Unable to verify email')
}

export async function sendPhoneVerificationCode() {
  const response = await fetch(`${API_URL}/phone/send`, {
    method: 'POST',
    credentials: 'include',
  })
  return readResponse(response, 'Unable to send verification code')
}

export async function verifyPhoneVerificationCode(code) {
  const response = await fetch(`${API_URL}/phone/verify`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  })
  return readResponse(response, 'Unable to verify phone number')
}

export async function requestPasswordReset(email) {
  const response = await fetch(`${API_URL}/password/forgot`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  return readResponse(response, 'Unable to request password reset')
}

export async function resetPassword(token, password) {
  const response = await fetch(`${API_URL}/password/reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, password }),
  })
  return readResponse(response, 'Unable to reset password')
}
