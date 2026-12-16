# Medicine management

## Purpose and data flow

Medicine management provides the public catalogue and admin inventory tools. Public requests pass through `backend/routes/medicineRoutes.js` and `backend/controllers/medicineController.js` into `backend/services/medicineService.js`. Frontend pages are `src/pages/Medicines.jsx` and `src/pages/MedicineDetails.jsx`; API helpers are in `src/services/medicineService.js` and `src/services/adminInventoryService.js`.

## Public catalogue

The API supports paginated text search and category listing. The default page size is 20 and the maximum is 50. Search is server-side across medicine names, generic names and other catalogue fields. Public details are read from active listings; product details include strength, dosage form, category, manufacturer, description, price and availability.

## Admin inventory

Inventory routes require an active session and the admin role. Payload validation rejects unsupported fields; inventory edits are limited to price, stock quantity and active state. Supported prices are null or `0..99999999.99`; stock is a non-negative integer. Medicine create/update validation is kept at the controller boundary, with persistence in `medicineService.js`.

Medicine source/import tooling lives in `backend/data/`, `backend/scripts/seedMedicines.js` and `backend/scripts/importBDMedData.js`. Import utilities are distinct from request-time API behavior.

## Why these choices matter

Search and categories are server-side so browser state cannot bypass the current catalogue. Prices use PostgreSQL Decimal columns. Checkout independently rechecks active state, price and stock; an admin inventory display is not a reservation.

## Verification

Run `node --test backend/tests/medicineController.test.js` and the full backend suite. Frontend lint/build checks cover page integration. Review `backend/controllers/medicineController.js` and `backend/services/medicineService.js` when changing validation or search semantics.

## Limitations

Search is capped at 50 results per request. Catalogue data quality depends on the loaded medicine source; source MRP and current AeroMed selling price are separate fields. Product imagery and richer clinical guidance are not part of the current data model.

