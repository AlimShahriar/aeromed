# Testing and quality

## Available checks

From the repository root:

```bash
npm run lint
npm run build
node --test backend/tests/*.test.js
```

From `backend/`:

```bash
npm run build
npx prisma7 validate --config prisma7.config.ts
npx prisma7 migrate status --config prisma7.config.ts
npm audit
```

`migrate status` is read-only. Do not use a migration-apply command against a production database without explicit approval.

## Test organization

Backend tests use Node's built-in `node:test` runner. Files cover account verification, authentication, admin roles/invitations, email behavior, medicine validation, PostgreSQL TLS options and marketplace preparation. The order status race test runs concurrent service calls against a deterministic test double that models a transaction row lock.

There is no frontend test script or browser automation dependency. Lint and Vite production build validate the frontend statically and at bundling time, but do not validate actual rendered flows.

## Security and dependency scans

`npm audit` checks dependency advisories using the lockfiles and registry data. It does not assess application logic. Prisma validation checks the schema/config; migration status reads the configured database's migration records but applies nothing. Keep secrets out of logs and test fixtures.

## Audit result recording

Record each final run as passed, failed, skipped or unavailable. The current audit's targeted security regressions passed; complete suite results and exact dependency scan results are summarized in the task handoff. Browser viewport and Core Web Vitals measurements are unavailable because no browser/Lighthouse tooling is installed.

## Verified audit run

- **Passed:** frontend ESLint and production build; all 64 backend tests; Prisma client generation and schema validation; read-only migration status (six migrations, schema up to date); full frontend/backend `npm audit` after lockfile fixes; documentation link/fence and sitemap checks.
- **Unavailable:** browser-driven viewport flows, Lighthouse and Core Web Vitals; no supported browser or browser automation package was installed.
- **Not performed by design:** migration application, production data changes, environment-variable changes, deployment, commit or push.

## Limitations

The tests do not provide full HTTP integration coverage, production database concurrency testing, or frontend end-to-end flows. Add isolated test-database integration and Playwright coverage when the project adopts those tools.

