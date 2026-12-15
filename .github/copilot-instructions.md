# AeroMed Repository Guide

## Project Layout

- `src/` contains the React 19/Vite frontend. Routes are declared in `src/App.jsx`; shared auth and cart state are in `src/context/`; API calls are in `src/services/`.
- `backend/` contains the Express 5 API. Request handling follows `routes -> controllers -> services -> Prisma`; auth is implemented by `backend/middleware/authMiddleware.js`.
- `backend/prisma/schema.prisma` is the PostgreSQL data model. Generated Prisma code belongs at `backend/generated/prisma/` and is ignored by ESLint.
- `backend/prisma/migrations/` contains SQL migrations. `backend/data/medicines.js` and `backend/scripts/` contain catalogue/import/demo-data utilities.
- `DEMO_SETUP.md` documents demo inventory preparation and the Supabase table layout.
- Local frontend requests use relative `/api/*` URLs. Vite proxies `/api` to `http://localhost:5000` in development; `vercel.json` routes `/api/*` to the backend service in deployment.

## Setup and Commands

This repository has independent npm packages at the repository root and in `backend/`.

```bash
# Frontend dependencies and development server
npm install
npm run dev

# Frontend checks
npm run lint
npm run build
npm run preview

# Backend dependencies, development server, and generated Prisma client
cd backend
npm install
npm run dev
npm run build
npm start
```

The backend requires `DATABASE_URL` and `JWT_SECRET` in the backend environment (normally `backend/.env`). It also supports `PORT` (default `5000`) and CORS variables such as `CORS_ORIGINS`, `FRONTEND_URL`, and `CLIENT_URL`.

There is no npm test script. Run the Node test runner directly:

```bash
# Full backend suite
node --test backend/tests/*.test.js

# One test file
node --test backend/tests/medicineController.test.js
node --test backend/tests/prepareDemoMarketplace.test.js
```

Useful data operations:

```bash
cd backend
npm run seed:medicines
npm run import:bdmeddata
node scripts/prepareDemoMarketplace.js
node scripts/prepareDemoMarketplace.js --execute
```

The demo preparation script supports `--restock` and `--reprice`; see `DEMO_SETUP.md` before mutating database inventory.

## Architecture and API Conventions

- `backend/server.js` validates required environment variables, installs Helmet/CORS/JSON middleware, lazily connects Prisma, mounts `/api/medicines`, `/api/auth`, and `/api/orders`, and exports the Express app for Vercel.
- Authentication uses JWT bearer tokens. `protect` verifies the token and loads the current Prisma `User`; `adminOnly` requires `req.user.role === 'admin'`.
- Route organization is role-oriented: medicine catalogue routes are public except admin inventory routes; all order routes use `protect`, with customer and admin subpaths separated.
- Order creation is transactional in `backend/services/orderService.js`: it validates merged cart quantities and active/available medicines, snapshots medicine details into order items, creates the order, and conditionally decrements stock.
- Do not trust frontend cart totals or IDs for checkout; the backend re-reads medicines and derives prices and stock from PostgreSQL.
- Prisma access is centralized through `backend/config/prisma.js`. The schema uses the Prisma 7 client generator with a custom `backend/generated/prisma` output and the PostgreSQL adapter.
- The frontend preserves auth as `aeromedToken`/`aeromedUser` and cart state as `aeromedCart` in `localStorage`. API helpers should retain that storage contract.
- Frontend service modules return JSON or throw errors; auth/session and order helpers attach bearer tokens where required. Preserve the `_id` compatibility fields supplied by order formatting because React pages consume them alongside Prisma's `id`.

## Repository-Specific Constraints

- Preserve the supported inventory limits: medicine prices are null or `0..99999999.99`, and stock quantity is a non-negative integer.
- Admin inventory updates are restricted to `price`, `stockQuantity`, and `isActive`; unknown fields must be rejected rather than silently passed through.
- Prisma `Decimal` values are database types. Convert them deliberately at API boundaries with `Number(...)` formatting as in the order and medicine services; do not introduce floating-point arithmetic in order totals or stock checks.
- Customer payments are currently limited to `cash_on_delivery`; the backend rejects online payment requests.
- The public medicine search defaults to 20 records and caps requests at 50 records. Category and text search are handled server-side through Prisma.
- Keep demo/bootstrap scripts idempotent and restricted to medicine data unless explicitly changing migration behavior. The demo scripts must not mutate `User` or `Order` records.
