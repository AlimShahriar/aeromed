# Environment setup

## Local prerequisites

The repository has two npm packages: the Vite frontend at the root and the Express API in `backend/`. Install each independently:

```bash
npm install
cd backend
npm install
```

Create a local `backend/.env` from `backend/.env.example`. The backend `.gitignore` excludes local environment files and certificates. Do not copy production values into local examples or documentation.

## Backend variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection used by the runtime adapter. |
| `DIRECT_URL` | Direct PostgreSQL URL used by Prisma CLI configuration. |
| `JWT_SECRET` | Private signing key used for access, refresh and OTP hashing. |
| `PORT` | Local Express port; defaults to 5000. |
| `DATABASE_CA_CERT` | Optional configured PostgreSQL CA PEM; required where the provider requires a custom CA. |
| `APP_URL` | Public application origin used to construct email and invitation links; HTTPS is required in production/Vercel. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Resend email delivery configuration. |
| `ALPHA_SMS_API_KEY`, `ALPHA_SMS_SENDER_ID` | Alpha Net SMS delivery configuration; sender ID is optional/provider-approved. |
| `CORS_ORIGINS` | Optional comma-separated allowed browser origins; related legacy aliases are handled by `backend/server.js`. |
| `SUPER_ADMIN_BOOTSTRAP_EMAIL`, `SUPER_ADMIN_BOOTSTRAP_SECRET` | Required only for the explicit one-time owner bootstrap operation. |
| `MONGO_URI` | Used only by the one-time MongoDB import utility, not normal runtime. |

Use sufficiently random local-only credentials. Do not put credentials in shell history, source files, screenshots or documentation. The sample file intentionally contains placeholders, not live values.

## Start and verify locally

```bash
# Terminal 1: API
cd backend
npm run dev

# Terminal 2: frontend
npm run dev
```

The frontend proxies `/api` to `http://localhost:5000`. The backend requires a reachable PostgreSQL database; the app does not silently substitute an in-memory database.

For Prisma generation/validation and full checks, see [Database and Prisma](05-DATABASE-AND-PRISMA.md) and [Testing and quality](12-TESTING-AND-QUALITY.md).

## Limitations

Email and SMS features require external provider credentials. `VITE_API_URL` is not required because the frontend uses relative API URLs. The bootstrap variables must not be used casually; follow `ADMIN_SETUP.md` and obtain explicit authorization before any production bootstrap.

