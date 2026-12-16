# System architecture

## Request and deployment flow

```mermaid
flowchart LR
  Customer[Customer or administrator browser]
  Frontend[React 19 SPA<br/>Vite build]
  Router[React Router pages and contexts]
  ApiClient[Frontend services<br/>relative /api requests]
  Vercel[Vercel rewrites]
  Express[Express API]
  Middleware[Helmet, CORS, JSON, rate limits,<br/>authentication and role middleware]
  Routes[API routes]
  Controllers[Controllers]
  Services[Domain services]
  Prisma[Prisma 7 client<br/>PostgreSQL adapter]
  PostgreSQL[(PostgreSQL)]
  Providers[Resend email<br/>Alpha Net SMS]

  Customer --> Frontend --> Router --> ApiClient
  ApiClient -->|/api/*| Vercel --> Express
  Express --> Middleware --> Routes --> Controllers --> Services --> Prisma --> PostgreSQL
  Services --> Providers
  Vercel -->|static SPA and asset routes| Frontend
```

`vercel.json` configures separate `app` and `backend` services. Browser requests use relative `/api/*` paths; Vercel routes those requests to Express and serves the React single-page application for other paths. During local development, `vite.config.js` proxies `/api` to the backend.

## Authentication and ordering flows

```mermaid
sequenceDiagram
  participant B as Browser
  participant UI as React app
  participant API as Express routes
  participant Auth as Auth middleware
  participant S as Domain service
  participant DB as PostgreSQL

  B->>UI: Open site / submit form
  UI->>API: Relative /api request with HttpOnly cookies
  API->>Auth: Verify access JWT and active AuthSession
  Auth->>DB: Load active session and user
  DB-->>Auth: Session and current role
  Auth-->>API: Authenticated request context
  API->>S: Validated operation
  S->>DB: Prisma query or transaction
  DB-->>S: Persisted result
  S-->>UI: JSON response
```

Checkout re-reads current medicine price, active state and inventory inside a Prisma transaction; client totals are not authoritative. The server snapshots order-item details and decrements stock conditionally. Admin status changes lock the order row before applying a status transition and any stock restoration.

The browser stores guest-cart state locally and synchronizes a signed-in cart through `/api/cart`. Authentication uses short-lived, session-bound access tokens and rotating refresh tokens in HttpOnly cookies. Email and SMS delivery are external services and require provider configuration.

## Important source paths

- Frontend routing and page composition: `src/App.jsx`, `src/pages/`
- Frontend API helpers and state: `src/services/`, `src/context/`
- API startup and deployment: `backend/server.js`, `vercel.json`
- API boundary: `backend/routes/`, `backend/controllers/`
- Business rules: `backend/services/`
- Data contract and migrations: `backend/prisma/schema.prisma`, `backend/prisma/migrations/`
- Database client and TLS: `backend/config/prisma.js`, `backend/config/postgresTls.js`

## Verification and limits

Run `npm run lint`, `npm run build`, and `node --test backend/tests/*.test.js`. Prisma validation and read-only migration status commands are documented in [Database and Prisma](05-DATABASE-AND-PRISMA.md). Vercel deployment architecture does not itself configure external provider credentials; see [Deployment](15-DEPLOYMENT-AND-VERCEL.md).

