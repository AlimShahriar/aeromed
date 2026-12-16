# Project journey and development workflow

The chronology below is taken from the repository's Git history and current source. Dates refer to commit dates, not necessarily the start or completion of work.

## Repository history

| Date | Commit evidence | Project change |
|---|---|---|
| 2026-12-03 | `c278e75` — Initial AeroMed project upload | Initial React/Express application, MongoDB/Mongoose-era backend, authentication and medicine catalogue/import data. |
| 2026-12-10 | `6dddd3f` — Add cart and admin inventory management | Customer cart state and admin inventory operations were added. |
| 2026-12-10 | `8e7e372` — Add customer order API and order management backend | Customer order API and server-side order model/service were added. |
| 2026-12-13 | `987c031` — Initialize PostgreSQL and Prisma 7 | PostgreSQL schema, migrations and Prisma 7 client setup entered the repository. |
| 2026-12-14 | `922f3c2` — Migrate backend from MongoDB to PostgreSQL and configure Vercel | Runtime persistence moved to PostgreSQL/Prisma; Vercel routing and migration tooling were added. |
| 2026-12-15 | `c1fe2ea`, `1accdb9` | Cart validation, transactional checkout, dashboards, order administration and security hardening were refined. |
| 2026-12-15 | `29c0dcd` | Authentication persistence and SPA routing were adjusted for deployment. |
| 2026-12-16 | `9c779d4` | Prisma schema alignment and medicine-marketplace preparation were refined. |

## Current implementation represented by source

The current working tree adds or updates persistent sessions, account verification, password reset, admin invitations and role management, database-backed carts, customer/admin pages, the responsive visual redesign, and the animated About page. These changes are currently staged in Git but are not part of the last commit. This audit's fixes and documentation remain unstaged; no commit or deployment is part of this work.

The current database schema uses PostgreSQL through Prisma. `backend/scripts/migrateMongoToPostgres.js` records the one-time migration path, while Mongoose remains in the backend development dependencies for legacy import tooling; it is not the application runtime data layer.

## Development workflow

1. Install root and backend dependencies independently.
2. Configure local backend variables using `backend/.env.example`; do not commit local env files.
3. Generate the Prisma client and validate the schema before backend work.
4. Make changes at the appropriate layer: routes → controllers → services → Prisma.
5. Add focused Node regression tests for backend behavior.
6. Run frontend lint/build, backend tests, Prisma validation and a read-only migration status check.
7. Review `git status` and both staged and unstaged diffs. The repository may contain staged work before a new task begins; preserve it.

See [Testing and quality](12-TESTING-AND-QUALITY.md), [Environment setup](16-ENVIRONMENT-SETUP.md), and [Deployment](15-DEPLOYMENT-AND-VERCEL.md) for executable commands and operational boundaries.

## Uncertain historical details

The commit history confirms the broad sequence above. It does not record every design discussion, test activity, or exact rollout date. Where a feature is visible only in the current staged source, this document does not assign it an invented completion date.

