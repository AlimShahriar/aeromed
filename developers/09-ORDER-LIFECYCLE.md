# Order lifecycle

## Purpose and states

Orders record customer intent, the product/price snapshot and fulfillment progress. The `OrderStatus` enum in `backend/prisma/schema.prisma` contains `pending`, `confirmed`, `preparing`, `dispatched`, `delivered` and `cancelled`. Payment currently uses `cash_on_delivery`; new orders are `unpaid`.

## Creation and tracking

An authenticated customer submits `POST /api/orders`. `createCustomerOrder` in `backend/services/orderService.js` verifies contact status, re-reads current medicine records and stock, creates the order and item snapshots, and decrements inventory in one transaction. Customers read only their own order list/details through `/api/orders/my-orders` routes; ownership checks are in `backend/controllers/orderController.js`.

## Admin transitions and inventory

Admin order routes require `protect` and `adminOnly`. `updateOrderStatusByAdmin` takes a PostgreSQL row lock on the order with `SELECT ... FOR UPDATE`, reads the committed status after acquiring the lock, and applies the inventory effect once:

- Moving a non-cancelled order to `cancelled` restores each line quantity.
- Reactivating a cancelled order conditionally decrements available stock.
- A repeated request for the current status is idempotent and changes no inventory.

The transition and inventory changes run in a Prisma transaction so a stock failure rolls back the status change.

## Verification

Run `node --test backend/tests/orderService.test.js backend/tests/accountVerification.test.js`. The concurrency regression tests submit parallel service requests against a deterministic transaction/row-lock test double. They do not replace a PostgreSQL integration test.

## Limitations

The application does not currently integrate online payment or carrier tracking. Statuses are managed by administrators. Before launch, validate row-lock behavior under concurrent requests against an isolated non-production PostgreSQL database.

