# Deployment and Vercel

## Architecture

`vercel.json` declares an `app` Vite service and an Express `backend` service. `/api/*` requests are rewritten to the backend; other routes go to the SPA. The verified public site origin is `https://aeromed-xi.vercel.app`, and the repository homepage is set to that URL.

## Deployment preparation

1. Install root and backend dependencies from their respective lockfiles.
2. Set backend environment variables through the deployment provider; never put secrets in Git.
3. Ensure PostgreSQL connectivity and CA validation are correct.
4. Configure and verify email/SMS delivery and an HTTPS `APP_URL`.
5. Run frontend lint/build, backend tests, Prisma validation and a read-only migration status check.
6. Review staged/unstaged changes and confirm whether a push will trigger the configured Vercel integration.

This audit did not deploy, change Vercel variables, apply migrations or modify database data.

## External configuration observed

The Vercel production and preview variable listings showed `DATABASE_CA_CERT`, `DATABASE_URL`, `DIRECT_URL` and `JWT_SECRET` present; values were not read or displayed. `APP_URL`, `RESEND_API_KEY`, `EMAIL_FROM`, `ALPHA_SMS_API_KEY` and `ALPHA_SMS_SENDER_ID` were not present in the checked listings at audit time. Email verification/password-reset/invitation delivery and phone OTP therefore need external configuration before those flows can be relied on in deployment. No environment variables were changed.

## Operations and tests

Use the read-only Vercel project/environment listing commands to inspect deployment configuration. Do not run deployment, environment mutation or database mutation commands without explicit approval. Local request routing is described in [System architecture](01-SYSTEM-ARCHITECTURE.md).

## Limitations

Vercel environment listings establish variable-name presence only, not correctness of secret values or third-party provider account health. No live deployment was created or tested during this audit.

