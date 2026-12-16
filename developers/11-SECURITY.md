# Security

This document describes implemented controls and remaining operational dependencies. It is not a guarantee that the application is free of vulnerabilities.

## Authentication and authorization

- Passwords are hashed with bcryptjs; access/refresh JWTs use the configured server secret.
- Access JWTs are session-bound and short-lived. `protect` checks token type, session ID, active session state, expiry and the current user.
- Refresh JWTs rotate through `/api/auth/refresh`; only their hash is stored in PostgreSQL.
- Logout and password reset revoke database sessions. Auth cookies are HttpOnly, SameSite=Lax and Secure in production/Vercel.
- Route middleware enforces customer/admin/super-admin boundaries. Order detail access is scoped to the owning customer.
- Verification, reset and invitation tokens are random, single-use/expiring and stored as hashes; phone OTP hashes are bound to account and phone.

Relevant files: `backend/services/authToken.js`, `backend/middleware/authMiddleware.js`, `backend/services/accountVerificationService.js`, `backend/services/adminService.js`.

## API and data protections

Express installs Helmet, an explicit CORS origin policy, a 1 MB JSON body limit and rate limits on authentication, verification, reset and invitation endpoints. Controllers validate inputs and restrict inventory mutation fields. Prisma parameterizes normal queries; tagged raw SQL is used for row locks. React escapes rendered text by default; the source has no file-upload feature.

TLS options require certificate verification. Production database credentials and certificate contents are not logged or documented. Error responses are JSON and avoid exposing tokens/password hashes.

## Audit findings resolved in this working tree

1. Access tokens now carry a session ID and type, and protected routes reject refresh/legacy tokens and revoked, expired or mismatched sessions.
2. Admin order status changes now acquire an order row lock before applying inventory effects.
3. Admin invitation URLs require HTTPS in production and on Vercel.
4. Existing customers promoted through a verified invitation now receive `emailVerifiedAt` if it was previously unset, while existing verification dates remain unchanged.
5. The frontend lockfile's vulnerable `cross-spawn` and `minimatch` transitive packages were updated to patched versions; the post-fix root and backend dependency audits report no advisories.

Regression tests are in `backend/tests/authMiddleware.test.js`, `backend/tests/orderService.test.js` and `backend/tests/adminService.test.js`.

## Remaining risks and unavailable checks

- A dedicated CSRF token is not implemented; cookie `SameSite=Lax` and CORS are the current controls.
- Email and SMS delivery depend on external providers and their deployment configuration.
- PostgreSQL role permissions, provider-side TLS configuration and production database contents were not changed or independently inspected.
- A prior committed version of `backend/.env.example` contains a non-placeholder JWT secret value in Git history. The current staged example uses a placeholder, but this does not remove the historical value. Whether it was ever used outside the example is not verifiable here; treat it as potentially exposed. No secret value is reproduced, no rotation was performed, and any rotation/history cleanup requires owner approval.
- No dynamic DAST or live production traffic test was run. See [Testing and quality](12-TESTING-AND-QUALITY.md) for available scans.

