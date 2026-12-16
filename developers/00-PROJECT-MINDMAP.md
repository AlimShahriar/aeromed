# AeroMed project mind map

This map gives a high-level view of the implemented application. The linked documents below describe each area in more detail.

```mermaid
mindmap
  root((AeroMed))
    Frontend
      React and Vite
      Customer pages
      Admin pages
      Auth and cart contexts
      Relative API services
    Backend
      Express API
      Routes and middleware
      Controllers
      Domain services
    Database
      PostgreSQL
      Prisma 7
      Migrations
      Users and sessions
      Medicines and carts
      Orders and order items
    Authentication
      Email and password
      Session-bound access JWT
      Rotating refresh token
      Email link verification
      Phone OTP
      Password reset
    Medicine management
      Public search and categories
      Product details
      Admin inventory
    Cart and checkout
      Guest local cart
      Account cart sync
      Server-side price and stock checks
      Cash on delivery
    Orders
      Customer history
      Admin status transitions
      Inventory restoration
    Admin functionality
      Admin overview
      Role-gated team tools
      Invitations
      One-time Super Admin bootstrap
    Security
      Helmet and CORS
      Rate limits
      Input validation
      Hashed one-time tokens
      Session revocation
    Testing
      Node test runner
      ESLint and Vite build
      Prisma validation and migration status
    Deployment
      Vercel frontend service
      Vercel Express backend
      PostgreSQL
      Provider configuration
    Documentation
      Customer README
      Developer guides
      Setup and operational references
```

## Document index

1. [System architecture](01-SYSTEM-ARCHITECTURE.md)
2. [Project journey](02-PROJECT-JOURNEY.md)
3. [Frontend](03-FRONTEND.md)
4. [Backend API](04-BACKEND-API.md)
5. [Database and Prisma](05-DATABASE-AND-PRISMA.md)
6. [Authentication and sessions](06-AUTHENTICATION-AND-SESSIONS.md)
7. [Medicine management](07-MEDICINE-MANAGEMENT.md)
8. [Cart and checkout](08-CART-AND-CHECKOUT.md)
9. [Order lifecycle](09-ORDER-LIFECYCLE.md)
10. [Admin and roles](10-ADMIN-AND-ROLES.md)
11. [Security](11-SECURITY.md)
12. [Testing and quality](12-TESTING-AND-QUALITY.md)
13. [SEO and performance](13-SEO-AND-PERFORMANCE.md)
14. [Responsive and mobile](14-RESPONSIVE-AND-MOBILE.md)
15. [Deployment and Vercel](15-DEPLOYMENT-AND-VERCEL.md)
16. [Environment setup](16-ENVIRONMENT-SETUP.md)

