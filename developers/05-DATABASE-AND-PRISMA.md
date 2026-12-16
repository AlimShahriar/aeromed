# Database and Prisma

## Purpose

PostgreSQL is the source of truth for users, sessions, carts, medicine inventory and orders. Prisma 7 supplies the schema, migration history and generated client. This replaced the original Mongoose runtime.

## Schema and relationships

The schema is `backend/prisma/schema.prisma`; generated code is placed in ignored `backend/generated/prisma/`. The runtime client is initialized in `backend/config/prisma.js` with `@prisma/adapter-pg`.

Main models:

- `User`: credentials, profile, role, verification/reset token state.
- `AuthSession`: refresh-token hash, session expiry and revocation timestamps.
- `Medicine`: catalogue data, nullable Decimal prices, integer stock and active flag.
- `CartItem`: unique user/medicine quantity.
- `Order` and `OrderItem`: customer order, status/payment data and immutable item snapshots.
- `AdminInvitation` and `SuperAdminBootstrap`: administrator onboarding and one-time bootstrap state.

Enums include `UserRole`, `OrderStatus`, `PaymentMethod` and `PaymentStatus`. Relations specify delete behavior; orders retain customer and medicine relationships. Prices use PostgreSQL Decimal columns and are converted deliberately at API boundaries.

## Migration workflow

SQL migrations are under `backend/prisma/migrations/`; the Prisma config is `backend/prisma7.config.ts`. A schema change should be made in Prisma schema plus a reviewed migration. Generate the client and validate before running a migration. Migration status inspection is read-only; `migrate deploy` applies migrations and is outside this audit.

```bash
cd backend
npm run build
npx prisma7 validate --config prisma7.config.ts
npx prisma7 migrate status --config prisma7.config.ts
```

The CLI uses `DIRECT_URL`; the runtime adapter uses `DATABASE_URL`. TLS behavior is centralized in `backend/config/postgresTls.js`. It requires certificate validation and accepts a configured CA without logging its contents.

## Tests and verification

Backend tests use `node:test` and mocks for most database operations. Run `node --test backend/tests/*.test.js` from the repository root. Prisma validation checks the schema; migration status checks recorded migration state without applying changes.

## Limitations

No schema migration was applied during this audit. The order concurrency regression tests model transaction row locking but do not run against an isolated PostgreSQL instance. Decimal correctness and lock behavior should additionally be verified in a dedicated non-production database before release.

