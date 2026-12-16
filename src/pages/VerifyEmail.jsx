import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import Home from './Home'
import { useAuth } from '../context/AuthContext'
import { getCurrentUser, verifyEmail } from '../services/authService'

function VerifyEmail() {
  const location = useLocation()
  const navigate = useNavigate()
  const { setAuth } = useAuth()
  const token = new URLSearchParams(location.search).get('token')
  const dialogRef = useRef(null)
  const requestRef = useRef(null)
  const [verificationResult, setVerificationResult] = useState({
    token: null,
    status: '',
    error: '',
  })
  const loading = Boolean(token) && verificationResult.token !== token
  const status =
    verificationResult.token === token ? verificationResult.status : ''
  const error = !token
    ? 'This verification link is missing its token.'
    : verificationResult.token === token
      ? verificationResult.error
      : ''

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()

    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  useEffect(() => {
    let active = true
    if (!token) {
      return () => {
        active = false
      }
    }

    if (requestRef.current?.token !== token) {
      requestRef.current = {
        token,
        promise: verifyEmail(token).then(async (result) => {
          let user = null
          try {
            user = await getCurrentUser()
          } catch {
            // Email verification does not require an active session.
          }
          return { message: result.message, user }
        }),
      }
    }

    requestRef.current.promise
      .then(({ message, user }) => {
        if (!active) return
        if (user) setAuth({ user })
        setVerificationResult({ token, status: message, error: '' })
      })
      .catch((requestError) => {
        if (active) {
          setVerificationResult({
            token,
            status: '',
            error: requestError.message,
          })
        }
      })

    return () => {
      active = false
    }
  }, [setAuth, token])

  function closeModal() {
    navigate('/', { replace: true })
  }

  return (
    <>
      <Home />
      <dialog
        ref={dialogRef}
        className="verification-dialog verification-link-dialog"
        aria-labelledby="email-verification-title"
        onCancel={(event) => {
          event.preventDefault()
          closeModal()
        }}
      >
        <header className="verification-dialog-header">
          <div>
            <p className="verification-eyebrow">Account security</p>
            <h1 id="email-verification-title">Email verification</h1>
          </div>
          <button
            className="verification-close"
            type="button"
            onClick={closeModal}
          >
            Close
          </button>
        </header>
        <p className="verification-intro">
          {loading
            ? 'Checking your secure verification link…'
            : status || 'Follow the instructions below to continue.'}
        </p>
        {loading && <p className="verification-progress" role="status">Verifying email address…</p>}
        {status && !loading && <p className="verification-success" role="status">{status}</p>}
        {error && <p className="verification-error" role="alert">{error}</p>}
        {error && (
          <p className="verification-help">
            Email verification is not required for customer accounts right now.
            You can continue and sign in.
          </p>
        )}
        {!loading && (
          <button className="verification-action" type="button" onClick={closeModal}>
            Continue to AeroMed
          </button>
        )}
      </dialog>
    </>
  )
}

export default VerifyEmail
