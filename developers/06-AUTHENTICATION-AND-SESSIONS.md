# Authentication and sessions

## Purpose

Authentication identifies the customer or administrator making an API request. `backend/controllers/authController.js` handles registration, login, refresh, logout and profile operations; `backend/services/authToken.js` creates cookies and tokens; `backend/middleware/authMiddleware.js` verifies protected requests.

## Session flow

1. Registration/login verifies input and checks the stored bcrypt password hash.
2. `issueSession` creates an `AuthSession` row and a random refresh JWT. Only a SHA-256 hash of the refresh JWT is stored.
3. The server issues a 15-minute access JWT and 30-day refresh JWT in HttpOnly cookies. Both are bound to the session ID; the access token has an explicit `access` type.
4. `protect` rejects non-access JWTs, missing session IDs, expired/revoked/mismatched sessions, and deleted users.
5. `/auth/refresh` verifies the refresh JWT against its session/hash, revokes that session and issues a new cookie pair.
6. `/auth/logout` revokes the associated session and clears cookies. Password reset revokes all active sessions.

Cookies use `SameSite=Lax`, `HttpOnly`, and `Secure` in production/Vercel. The frontend restores the current session through `src/services/authService.js`; it does not store bearer credentials in local storage.

## Verification and recovery

Email verification and password reset use one-time random tokens stored as hashes with expirations. Phone verification stores a context-bound hash for a six-digit OTP and limits attempts. Registration and login remain separate from verification; checkout requires both email and phone verification. Service logic is in `backend/services/accountVerificationService.js`; provider adapters are `emailService.js` and `smsService.js`.

Password hashes use bcryptjs with a cost factor of 12. Password reset updates the password and revokes sessions in one transaction. Login, registration, verification and reset routes are rate-limited in `backend/routes/authRoutes.js`.

## Verification commands

Run:

```bash
node --test backend/tests/authMiddleware.test.js backend/tests/authVerification.test.js backend/tests/accountVerification.test.js
```

Tests cover active/revoked/expired sessions, refresh-token rejection on protected routes, logout/reset invalidation, token rotation, verification and OTP behavior.

## Limitations

Session validity requires a database lookup for each protected request. Cookies use SameSite and CORS controls, but the API does not issue a separate CSRF token. Delivery providers must be configured for email and SMS verification to work in deployment. See [Environment setup](16-ENVIRONMENT-SETUP.md).

