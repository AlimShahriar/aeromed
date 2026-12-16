const ALPHA_SMS_URL = 'https://api.sms.net.bd/sendsms'

export async function sendAlphaSms({ to, message }) {
  const apiKey = process.env.ALPHA_SMS_API_KEY
  if (!apiKey) {
    const error = new Error('SMS delivery is not configured.')
    error.code = 'SMS_NOT_CONFIGURED'
    throw error
  }

  const body = new URLSearchParams({
    api_key: apiKey,
    msg: message,
    to,
  })
  if (process.env.ALPHA_SMS_SENDER_ID) {
    body.set('sender_id', process.env.ALPHA_SMS_SENDER_ID)
  }

  let response
  let result
  try {
    response = await fetch(ALPHA_SMS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(10000),
    })
    result = await response.json()
  } catch {
    throw new Error('Unable to submit SMS request.')
  }

  if (
    !response.ok ||
    result?.error !== 0 ||
    result?.data?.request_id === undefined
  ) {
    throw new Error('Unable to submit SMS request.')
  }

  return { accepted: true }
}
