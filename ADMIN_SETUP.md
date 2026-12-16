# AeroMed administrator setup

## Database update

The role and invitation schema is defined in
`backend/prisma/migrations/20261215132000_super_admin_and_invitations`.
The application code does not apply migrations automatically. All six
migrations were verified applied and the schema was up to date at the last
database check; inspect status again before any future schema operation.

### Supabase connection configuration

The backend runtime creates its Prisma PostgreSQL adapter from `DATABASE_URL`
in `backend/config/prisma.js`. For a Vercel/serverless runtime, use the
Supabase-provided transaction-pooler connection (normally port `6543`) as
`DATABASE_URL`; follow the installed Prisma PostgreSQL-adapter guidance for
pooler options (`pgbouncer=true` for Supabase transaction pooling). The
runtime adapter enforces TLS and limits the per-instance pool to one
connection.
The Prisma CLI reads `DIRECT_URL` from `backend/prisma7.config.ts`; use a
direct database connection (normally port `5432`) for migrations, or
Supabase's session-mode pooler (also normally port `5432`) if the deployment
network cannot reach the direct endpoint. Do not use the transaction-mode
pooler for migrations.

Set both values privately from the Supabase Connect dialog. They must target
the same Supabase project, database and schema. Use the connection-string
options recommended for the deployed `pg`/Prisma adapter; do not copy either
URL into frontend variables, source control, support messages or chat.
Both connections must use TLS. At minimum, configure `sslmode=require` in
each URL; for certificate verification, use `sslmode=verify-full` with the
Supabase root certificate configured for the runtime and migration client.
When adding an option to a URL that already has a query string, append it with
`&` rather than adding a second `?`.

Migration order in this repository is:

1. `20261213055152_init`
2. `20261214005635_widen_medicine_prices`
3. `20261215091000_remove_requires_prescription`
4. `20261215132000_super_admin_and_invitations`
5. `20261216065000_persistent_sessions_and_cart`
6. `20261216090000_account_verification`

The third migration drops `Medicine.requiresPrescription`. If it is pending on
the target database, that column's existing values will be lost. Confirm that
the removal is intended, that no old application version still reads that
column, and that a current backup is restorable before proceeding. The final
admin migration is additive: it adds `super_admin`, a nullable email
verification timestamp, invitation/bootstrap tables and constraints, and one
bootstrap-state row. The next migration adds persistent sessions and customer
carts; the final migration adds account-verification and password-reset fields.
These migrations do not delete or rewrite existing user, medicine, or order
rows.

### Safe production sequence

Do not run this sequence until the production owner has approved the migration.

1. Back up the intended Supabase database and confirm the backup can be
   restored. Privately verify that `DATABASE_URL` and `DIRECT_URL` target the
   same project/database/schema.
2. From `backend/`, inspect status and validate the Prisma schema:

   ```sh
   npx prisma7 migrate status --config prisma7.config.ts
   npx prisma7 validate --config prisma7.config.ts
   ```

   Review every pending migration name and SQL file. Stop if the target has
   drift, an unexpected pending migration, or a migration recorded as applied
   that does not match the live schema. Do not use `db push`, edit migration
   history, or mark migrations applied by hand.
3. Schedule a maintenance window and stop/drain application instances that
   still use the old schema. This avoids requests from a version that expects
   `requiresPrescription` while that column is being dropped.
4. Apply the pending migrations, then check status again:

   ```sh
   npx prisma7 migrate deploy --config prisma7.config.ts
   npx prisma7 migrate status --config prisma7.config.ts
   ```

5. Generate the client and deploy/start the matching application version:

   ```sh
   npx prisma7 generate --config prisma7.config.ts
   ```

   The deployed runtime must use the matching code and `DATABASE_URL`. Resume
   traffic only after read-only health and catalogue checks succeed.

The bootstrap script uses the backend runtime's `DATABASE_URL`, not the
Prisma CLI's `DIRECT_URL`. Verify the runtime URL points to the same database
after migration. Never use a production URL for local verification.

The existing `20261215091000_remove_requires_prescription` migration precedes
the admin migration. With all six migrations applied, the later migrations add
the admin role/invitation/bootstrap schema, persistent sessions and carts, and
account-verification/password-reset fields. They do not add prescription
functionality or delete or rewrite existing customer, medicine, or order rows.
Review any future pending migration SQL and run
`npx prisma7 validate --config prisma7.config.ts` before deployment. Do not
mark migrations applied manually or rerun a migration already recorded as
applied.

## Initial Super Admin

1. Register the project owner's account through the existing customer
   registration flow. Public registration continues to create customers only.
2. Configure `SUPER_ADMIN_BOOTSTRAP_EMAIL` to the exact owner account email and
   set `SUPER_ADMIN_BOOTSTRAP_SECRET` as a server-side secret. Use a securely
   generated value of at least 32 random bytes; do not put it in frontend
   variables, source control, request logs, or chat.
3. From the backend runtime configured for the intended database, run
   `npm run admin:bootstrap` from `backend/`. Run it only after the migration
   is recorded as applied and the updated Prisma client/application version is
   in place.
4. The script promotes only the matching owner account. A database-backed
   one-time state row is locked and marked complete in the same transaction.
   The script cannot bootstrap another account after that row is complete.
5. Remove the bootstrap secret and email configuration after successful
   initialization. The database completion state remains authoritative.

The bootstrap script is not idempotent by design: the initial state row is
consumed once, and a second invocation must fail. Do not run it locally against
production as a test.

The bootstrap mechanism is a server-side script, not a public API endpoint.
It prints only a generic success/failure message and never prints the secret.

## Administrator invitations

Configure these values in the backend runtime to enable invitation email:

- `RESEND_API_KEY`: server-side API key for the Resend email service.
- `EMAIL_FROM`: verified sender address supported by that Resend account.
- `APP_URL`: public AeroMed frontend origin, such as `https://aeromed.example`.

The key is never sent to the frontend. Invitation tokens are random, stored
only as SHA-256 hashes, emailed as fragment links, expire after 48 hours, and
can be accepted only once. The invitation link proves control of its recipient
email; accepting it marks that email verified. Existing customers keep their
account/password. New administrators set their account details on the
acceptance page.

Only a Super Admin can invite, revoke invitations, or change administrator
roles. Administrators may view the administrator list and invitation history.
