# Backend API

## Purpose and request handling

The backend exposes a JSON API from Express 5. The main flow is `backend/server.js` → route middleware → controllers → services → Prisma. Routes define URL and authorization boundaries; controllers translate request/response data; services own business rules.

Local development uses port 5000 by default. Frontend requests use `/api/*`; Vite proxies them locally and Vercel rewrites them to the backend service in deployment.

## API route groups

All paths below are prefixed with `/api`.

| Group | Endpoints | Access |
|---|---|---|
| Auth | `POST /auth/register`, `/login`, `/refresh`, `/logout`, `/password/forgot`, `/password/reset`, `/email/verify`, `/email/resend`, `/phone/send`, `/phone/verify`; `GET /auth/me`; `PATCH /auth/me` | Public or session-protected as declared in `backend/routes/authRoutes.js` |
| Medicines | `GET /medicines`, `/medicines/categories`, `/medicines/:id` | Public |
| Inventory | `GET /medicines/admin/inventory`, `POST /medicines/admin`, `PATCH /medicines/admin/:id`, `PATCH /medicines/:id/inventory` | Admin |
| Cart | `GET /cart`, `PUT /cart`, `POST /cart/merge`, `PATCH /cart/:medicineId`, `DELETE /cart/:medicineId` | Authenticated |
| Orders | `POST /orders`, `GET /orders/my-orders`, `GET /orders/my-orders/:id` | Authenticated customer |
| Admin orders | `GET /orders/admin`, `GET /orders/admin/:id`, `PATCH /orders/admin/:id/status` | Admin |
| Admin team | `POST /admin/invitations/accept`, `GET /admin/overview`, `/admin/team`, `POST /admin/invitations`, `DELETE /admin/invitations/:id`, `PATCH /admin/team/:id/role`, `DELETE /admin/team/:id` | Public invitation acceptance; other team operations are role-gated |

The route definitions are in `backend/routes/`; controller handlers are in `backend/controllers/`. `protect`, `adminOnly` and `superAdminOnly` are in `backend/middleware/authMiddleware.js`.

## Validation and response behavior

Controllers validate request fields and restrict writable inventory fields before calling services. Order services recalculate price/stock from PostgreSQL; caller-supplied totals are not trusted. JSON requests are capped at 1 MB. Errors are returned as JSON with suitable HTTP status codes; the server does not expose database credentials or token values in responses.

Auth and invitation endpoints use `express-rate-limit` with route-specific windows/limits. Helmet installs security headers and CORS uses configured origins plus Vercel hosts; local development allows localhost origins outside production.

## Verification

Run `node --test backend/tests/*.test.js` from the repository root. The route/service tests exercise validation, auth, inventory and admin behaviors. For deployment routing, inspect `vercel.json`; for local proxy behavior, inspect `vite.config.js`.

## Limitations

There is no generated OpenAPI/Swagger contract. The tests primarily exercise controllers and services without a live deployed HTTP stack or production database. Keep route documentation synchronized when `backend/routes/` changes.

