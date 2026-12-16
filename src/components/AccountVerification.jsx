import { useEffect, useRef, useState } from 'react'
import {
  sendPhoneVerificationCode,
  verifyPhoneVerificationCode,
} from '../services/authService'

function AccountVerification({
  user,
  onUserUpdate,
  isOpen,
  onOpen,
  onClose,
  showTrigger = true,
}) {
  const dialogRef = useRef(null)
  const [phoneBusy, setPhoneBusy] = useState(false)
  const [phoneCode, setPhoneCode] = useState('')
  const [phoneCodeSent, setPhoneCodeSent] = useState(false)
  const [phoneMessage, setPhoneMessage] = useState('')
  const [phoneError, setPhoneError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  async function handleSendPhoneCode() {
    setPhoneBusy(true)
    setPhoneError('')
    setPhoneMessage('')
    try {
      const result = await sendPhoneVerificationCode()
      setPhoneCodeSent(true)
      setPhoneMessage(result.message)
    } catch (error) {
      setPhoneError(error.message)
    } finally {
      setPhoneBusy(false)
    }
  }

  async function handleVerifyPhone(event) {
    event.preventDefault()
    setPhoneBusy(true)
    setPhoneError('')
    setPhoneMessage('')
    try {
      const result = await verifyPhoneVerificationCode(phoneCode)
      onUserUpdate(result.user)
      setPhoneCode('')
      setPhoneCodeSent(false)
      setPhoneMessage(result.message)
    } catch (error) {
      setPhoneError(error.message)
    } finally {
      setPhoneBusy(false)
    }
  }

  const needsVerification = !user.phoneVerified

  return (
    <>
      {showTrigger && (
        <section className="verification-summary" aria-labelledby="verification-summary-title">
          <div>
            <h2 id="verification-summary-title">Contact details</h2>
            <p>
              Phone {user.phoneVerified ? 'verified' : 'unverified'}
            </p>
          </div>
          {needsVerification && (
            <button type="button" onClick={onOpen}>
              Verify contact details
            </button>
          )}
        </section>
      )}

      <dialog
        ref={dialogRef}
        className="verification-dialog"
        aria-labelledby="verification-title"
        onCancel={(event) => {
          event.preventDefault()
          onClose()
        }}
        onClose={onClose}
      >
        <header className="verification-dialog-header">
          <div>
            <p className="verification-eyebrow">Account security</p>
            <h2 id="verification-title">Verify phone number</h2>
          </div>
          <button
            className="verification-close"
            type="button"
            aria-label="Close verification"
            onClick={onClose}
          >
            Close
          </button>
        </header>

        <p className="verification-intro">
          Confirm your Bangladesh mobile number before placing an order.
        </p>

        <section className="verification-method" aria-labelledby="verification-phone-title">
          <div className="verification-method-heading">
            <div>
              <h3 id="verification-phone-title">Phone</h3>
              <p>{user.phone}</p>
            </div>
            <span className={user.phoneVerified ? 'verification-state is-complete' : 'verification-state'}>
              {user.phoneVerified ? 'Verified' : 'Not verified'}
            </span>
          </div>
          {!user.phoneVerified && (
            <>
              <p className="verification-help">
                We’ll text a six-digit code to this number. Enter it below to confirm your phone.
              </p>
              <button
                className="verification-action verification-secondary"
                type="button"
                onClick={handleSendPhoneCode}
                disabled={phoneBusy}
              >
                {phoneBusy
                  ? 'Sending code…'
                  : phoneCodeSent
                    ? 'Resend code'
                    : 'Send verification code'}
              </button>
              {phoneCodeSent && (
                <form className="verification-code-form" onSubmit={handleVerifyPhone}>
                  <label htmlFor="phone-verification-code">Six-digit code</label>
                  <input
                    id="phone-verification-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    value={phoneCode}
                    onChange={(event) => setPhoneCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter code"
                  />
                  <button
                    className="verification-action"
                    type="submit"
                    disabled={phoneBusy || phoneCode.length !== 6}
                  >
                    {phoneBusy ? 'Checking code…' : 'Verify phone'}
                  </button>
                </form>
              )}
            </>
          )}
          {phoneMessage && <p className="verification-success" role="status">{phoneMessage}</p>}
          {phoneError && <p className="verification-error" role="alert">{phoneError}</p>}
        </section>
      </dialog>
    </>
  )
}

export default AccountVerification
