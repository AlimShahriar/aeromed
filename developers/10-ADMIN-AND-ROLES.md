# Admin and roles

## Roles and boundaries

The Prisma `UserRole` enum has `customer`, `admin` and `super_admin`. `protect` loads the current user from the active session, so authorization uses the database role rather than trusting a client-supplied role. `adminOnly` gates inventory, operational overview and order management; `superAdminOnly` gates invitations, team role changes and administrator removal.

## Admin workflows

- Inventory management is exposed under `/api/medicines/admin/*`.
- Dashboard and team routes are under `/api/admin`.
- Admin orders are under `/api/orders/admin`.
- `POST /api/admin/invitations/accept` accepts a single-use invitation. The service stores a token hash, enforces expiry, and promotes an invited existing customer or creates an administrator account.
- Invitation acceptance establishes email verification because the one-time link is delivered to the invited email address. Existing verification timestamps are preserved.
- `backend/scripts/bootstrapSuperAdmin.js` is the explicit one-time initial-owner bootstrap utility. The service checks a configured email, strong bootstrap secret, verified email and one-time database state.

`backend/services/adminService.js` holds these rules; `backend/controllers/adminController.js` and `backend/routes/adminRoutes.js` expose them. `ADMIN_SETUP.md` contains the operational setup details.

## Verification

Run `node --test backend/tests/adminService.test.js`. The suite covers role boundaries, one-time bootstrap, expired/reused invitations, existing-user promotion and secure invitation URLs. No bootstrap action is performed by the test/release audit against production.

## Limitations

Email delivery is required for invitations. Production URLs must use HTTPS. Role changes are persisted directly; the current application does not maintain a separate immutable admin audit log.

