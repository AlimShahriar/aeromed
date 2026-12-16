# Cart and checkout

## Purpose

The cart lets a visitor collect medicines before checkout. Guest state lives in browser local storage under `aeromedCart`; authenticated cart rows are stored in PostgreSQL as `CartItem`. `src/context/CartContext.jsx` manages the UI, `src/services/cartService.js` communicates with the API, and `backend/controllers/cartController.js` validates persisted cart operations.

## Cart flow

1. Guest additions and quantity changes update local state and local storage.
2. When authentication is restored, the frontend merges guest items through `POST /api/cart/merge`.
3. The signed-in cart is then synchronized through `GET`, `PUT`, `PATCH` and `DELETE /api/cart` routes.
4. The UI limits quantity to the currently displayed stock, but that is only a convenience check; checkout re-reads current database state.

## Checkout flow

`POST /api/orders` requires authentication. `backend/services/orderService.js` validates account verification, normalizes duplicate medicine IDs, loads current medicine records, validates availability/price/stock and derives the order total. It then conditionally decrements stock and creates an order with item snapshots inside a Prisma transaction. Client-provided totals are not authoritative.

Payment is currently restricted to `cash_on_delivery`. Online payment requests are rejected. The database uses Decimal fields for prices and totals; the service deliberately converts values at the API boundary.

## Verification

Run `node --test backend/tests/*.test.js` for cart/order integration and checkout rules. The targeted checkout verification test is in `backend/tests/accountVerification.test.js`. Frontend checks are `npm run lint` and `npm run build`.

## Limitations

Guest cart data is browser-local and can be lost when browser storage is cleared. Server cart sync requires a valid session. Checkout is subject to live stock and current pricing; inventory can change between browsing and submission, so failures require a cart refresh. Only cash on delivery is implemented.

