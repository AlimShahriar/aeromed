# Frontend

## Purpose and structure

The frontend is the customer/admin web application. React 19 components are built by Vite and routed with React Router. The source is JavaScript and JSX; styles are split across shared, storefront, responsive and admin CSS files.

| Area | Source |
|---|---|
| Routes and page metadata | `src/App.jsx` |
| Entry point and global styles | `src/main.jsx`, `src/index.css`, `src/responsive.css` |
| Storefront layout | `src/pages/Home.jsx`, `src/home.css` |
| Shared navigation/footer | `src/components/Navbar.jsx`, `src/components/Footer.jsx` |
| Customer and admin pages | `src/pages/` |
| Auth/cart state | `src/context/AuthContext.jsx`, `src/context/CartContext.jsx` |
| API helpers | `src/services/` |

## How a request flows

1. `src/main.jsx` mounts `App` inside React Strict Mode.
2. `App` mounts auth/cart contexts and declares public, authenticated and admin routes.
3. `AuthContext` restores the cookie session; `ProtectedRoute` and `AdminRoute` gate account/admin pages.
4. Page components call service modules, which use relative `/api/*` URLs and return JSON or throw errors.
5. Context providers keep shared user/cart state in sync with the pages.

Relative API URLs work with the Vite development proxy and the Vercel `/api/*` rewrite. Authentication cookies, not browser local storage, are authoritative. Guest cart contents use the `aeromedCart` local-storage key and merge into the signed-in cart.

## Page map

`src/App.jsx` routes `/`, `/about`, `/medicines`, `/medicines/:id`, `/cart`, `/register`, `/login`, verification/password flows, customer dashboard/orders/profile, and admin inventory/orders/team/dashboard. `src/components/ProtectedRoute.jsx` handles signed-in routes; `src/components/AdminRoute.jsx` checks the current user's role.

The About page includes its motion-reduced path and sequential drone/propeller introduction in `src/pages/AboutPage.jsx`. `src/App.jsx` updates title, description, canonical and social metadata as the route changes. The SPA has no server-side rendering, so crawlers that do not execute JavaScript receive the shared static metadata from `index.html`.

## Design and verification

The current UI uses shared CSS rather than a component framework. Tailwind is installed, but most existing page styling is expressed in CSS. The cart context validates local entries before displaying them; checkout validation remains server-authoritative.

Run `npm run lint` and `npm run build` at the repository root. There is no frontend unit/e2e test script. Browser testing was unavailable in the audit environment; see [Responsive and mobile](14-RESPONSIVE-AND-MOBILE.md).

## Limitations

There is no SSR/prerendering, browser automation suite, or client-side route-level test harness. The generated JS and CSS bundle sizes are recorded in [SEO and performance](13-SEO-AND-PERFORMANCE.md).

