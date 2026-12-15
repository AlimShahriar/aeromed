# AeroMed Demo Marketplace Setup

> **Disclaimer:** AeroMed is a **demonstration marketplace**, not a licensed pharmacy. Medicine prices (BDT) and inventory quantities generated for this catalogue are **demo data** for testing the browsing, cart, and checkout experience.

---

## 1. Preparing or Refreshing Demo Prices & Stock

Run the repeatable demo preparation script from the project root:

```bash
# Dry run (shows planned updates without writing to PostgreSQL)
node backend/scripts/prepareDemoMarketplace.js

# Apply demo prices, random stock (5–100), and activate all medicines
# Automatically saves a pre-update JSON backup under backend/backups/
node backend/scripts/prepareDemoMarketplace.js --execute
```

Optional flags:
- `--restock`: Re-randomizes `stockQuantity` (5–100) for all medicines, even those already in range.
- `--reprice`: Re-computes prices from `sourceMrp` (when valid) or deterministic demo BDT ranges.

The script updates rows in place by `id` and never duplicates records or modifies `User` or `Order` tables.

---

## 2. Manually Changing Prices, Stock, and Availability

### Option A: Admin Inventory UI
1. Log in with an `admin` account and open **Dashboard → Manage Inventory** (`/admin/inventory`).
2. Search by brand name, generic name, strength, or manufacturer.
3. For any medicine, edit:
   - **AeroMed price (৳)**: Non-negative number up to `99999999.99` (or leave blank to clear price).
   - **Stock quantity**: Non-negative whole number (`0` marks the item out of stock).
   - **Catalogue status**: `Active` (visible and purchasable) or `Inactive` (hidden from `/medicines` and blocked at checkout).
4. Click **Save changes** (`PATCH /api/medicines/:id/inventory`).

### Option B: Direct API Request
Send a `PATCH /api/medicines/:id/inventory` request with an admin Bearer token:

```json
{
  "price": 45,
  "stockQuantity": 30,
  "isActive": true
}
```

---

## 3. Inspecting Tables in the Supabase GUI

1. Open your project in the **Supabase Dashboard**.
2. Go to **Table Editor** in the left sidebar (`public` schema):
   - **`Medicine`**: Inspect `id`, `name`, `genericName`, `strength`, `dosageForm`, `price`, `sourceMrp`, `stockQuantity`, `isActive`, `source`, `sourceId`, `updatedAt`. You can also filter or edit `price`, `stockQuantity`, and `isActive` directly in the grid.
   - **`Order`**: Inspect `orderNumber`, `customerId`, `deliveryAddress`, `subtotal`, `deliveryFee`, `totalAmount`, `orderStatus`, `paymentMethod`, `paymentStatus`, `createdAt`.
   - **`OrderItem`**: Inspect purchased line items (`orderId`, `medicineId`, `name`, `quantity`, `unitPrice`, `subtotal`).
   - **`User`**: Inspect registered accounts (`id`, `name`, `email`, `phone`, `address`, `role`) — never share or edit hashed `password` values manually.
   - **`_prisma_migrations`**: Verify applied Prisma migrations.
3. For quick counts or verification queries, open **SQL Editor** in Supabase and run read-only queries such as:

```sql
SELECT
  COUNT(*) AS total_medicines,
  COUNT(*) FILTER (WHERE "isActive" = true) AS active_medicines,
  COUNT(*) FILTER (WHERE price IS NOT NULL AND price > 0 AND price <= 99999999.99) AS valid_priced,
  COUNT(*) FILTER (WHERE "stockQuantity" BETWEEN 5 AND 100) AS stock_5_to_100
FROM "Medicine";
```
