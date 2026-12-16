async function sendResendEmail({ to, subject, text }) {
  const { RESEND_API_KEY, EMAIL_FROM } = process.env

  if (!RESEND_API_KEY || !EMAIL_FROM) {
    throw new Error('Email delivery is not configured.')
  }

  let response
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [to],
        subject,
        text,
      }),
      signal: AbortSignal.timeout(10000),
    })
  } catch {
    throw new Error('Unable to deliver email.')
  }

  if (!response.ok) {
    throw new Error('Unable to deliver email.')
  }
}

function createActionUrl(path, token) {
  const { APP_URL } = process.env
  if (!APP_URL) throw new Error('Application URL is not configured.')

  let baseUrl
  try {
    baseUrl = new URL(APP_URL)
  } catch {
    throw new Error('Application URL is invalid.')
  }

  if (!['https:', 'http:'].includes(baseUrl.protocol)) {
    throw new Error('Application URL is invalid.')
  }
  if (
    (process.env.NODE_ENV === 'production' || process.env.VERCEL === '1') &&
    baseUrl.protocol !== 'https:'
  ) {
    throw new Error('Application URL must use HTTPS in production.')
  }

  const url = new URL(path, baseUrl)
  url.searchParams.set('token', token)
  return url.toString()
}

export async function sendEmailVerification({ email, name, token }) {
  const verificationUrl = createActionUrl('/verify-email', token)
  await sendResendEmail({
    to: email,
    subject: 'Verify your AeroMed email address',
    text: [
      `Hello ${name},`,
      '',
      'Verify your email address using this one-time link:',
      verificationUrl,
      '',
      'This link expires in 24 hours. If you did not create an AeroMed account, ignore this email.',
    ].join('\n'),
  })
}

export async function sendPasswordResetEmail({ email, name, token }) {
  const resetUrl = createActionUrl('/reset-password', token)
  await sendResendEmail({
    to: email,
    subject: 'Reset your AeroMed password',
    text: [
      `Hello ${name},`,
      '',
      'Reset your password using this one-time link:',
      resetUrl,
      '',
      'This link expires in 30 minutes. If you did not request a reset, ignore this email.',
    ].join('\n'),
  })
}

export async function sendAdminInvitation({
  email,
  inviteUrl,
  inviterName,
  expiresAt,
}) {
  await sendResendEmail({
    to: email,
    subject: 'Your AeroMed administrator invitation',
    text: [
      `You have been invited to administer AeroMed by ${inviterName}.`,
      '',
      'Accept the invitation using this one-time link:',
      inviteUrl,
      '',
      `The invitation expires at ${expiresAt.toISOString()}.`,
      'If you were not expecting this invitation, you can ignore this email.',
    ].join('\n'),
  })
}
