# Amari Store POS · prototype

A clickable prototype of a store management system for an electronics accessories shop with about 600 products. It replaces stock and invoices kept in Excel with one system where every sale, return and stock change is tied to a person and logged.

Everything runs in the browser from a single file. All data is sample data in AUD with 10% GST, and changes are kept in the browser's local storage until you reset them.

## Open it

Open `index.html` in Chrome, Edge or Safari. There is no server or install.

To publish it with GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / root**.

## Demo accounts

| Role | Email | Password | What they see |
|---|---|---|---|
| Admin | jarryd@amari.demo | admin123 | Everything, including buying prices, profit, reports and settings |
| Staff | priya@amari.demo | staff123 | Sell, inventory without costs, invoices, returns, customers |

Click **reset demo data** on the sign-in page and type `RESET` to go back to the sample set.

## What is in it

- **Sign-in and roles.** Admin has full access. Staff can sell but never see cost, margin or profit, can't edit prices, and are capped at the discount limit the admin sets.
- **Dashboard (admin).** Sales, profit, number of sales and average sale against the previous period, a 14-day sales chart, reorder list, top sellers and payment mix.
- **Sell.** Search or scan a barcode (a USB scanner types the code and presses Enter), category filters, cart, % or $ discount, Cash, Card or Bank, change calculation, price override with a reason (admin).
- **80mm receipt.** Tax invoice with logo, ABN, GST and change, sized to an 80mm thermal printer.
- **Returns.** Started from the original invoice, part quantities, reason, refund method, restock or write-off, credit note.
- **Inventory.** SKU, barcode, buy and sell price, margin, stock on hand, low-stock alerts, adjustments with a reason, delete with undo, and an Excel or CSV import wizard with column matching and row checks.
- **Customers and invoices.** Saved customers with purchase history, and every invoice reprintable.
- **Reports (admin).** Sales by day, products, payments, staff and stock on hand, for any date range, with an Excel export preview.
- **Suppliers and purchase orders (admin).** Raise an order from low stock, mark it ordered, receive it into inventory.
- **Staff and roles (admin).** Add staff and set what staff accounts may do.
- **Activity log (admin).** Who added, edited or deleted what, and when. Read only.
- **Store setup (admin).** Shop details, GST, logo, printer and receipt footer, with a live receipt preview.

## Project layout

```
index.html        the built prototype, open this
src/              the page split into seven parts (styles, data, shell, sell, inventory, admin, actions)
tokens.css        the design tokens (colours, type, spacing, motion)
scripts/wrap.js   wraps the built body into index.html
tests/            headless flow test covering every screen and both roles
```

## Build and test

```
npm install
npm run build   # joins src/ into index.html
npm test        # runs 72 checks across every flow in a headless browser
```

## Notes

- Print and PDF buttons only show a message in the prototype. In the real build the receipt prints through the counter printer's driver.
- The Excel import reads `.xlsx`, `.xls` and `.csv`. The `.xlsx` reader loads SheetJS from cdnjs; CSV works offline.
- This is a prototype. The production build is planned on Next.js and PostgreSQL, hosted on the shop's own server.
