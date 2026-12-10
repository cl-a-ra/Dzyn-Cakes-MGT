# Verification report

Date: 2026-12-10. Browser tooling: ALFIE's built-in browser was unavailable ("only while a single conversation is running a task"), so checks were run with
Playwright (`playwright-core`) driving Microsoft Edge headless. The scripts live outside the repo (scratch dir), against a **production build**
(`npx vite build --outDir $TMPDIR/dzyn-build`, served with `vite preview`). `dist/` was not touched.

## Gates
| Gate | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 (note: tsconfig is not `strict`) |
| `npx vite build --outDir <scratch>` | succeeds; emits `index.html`, `assets/*`, `manifest.webmanifest`, `sw.js`, `icon*.png/svg` |

## Verified in a browser
Every page (`dashboard, orders (+unpaid, gallery), inventory (+recipes), finances (+expenses, documents), planner (+calendar, todo), customers, suppliers (+equipment), reports, settings`)
was loaded at **360 px** and **1280 px**, in **light** and **dark**: 0 console errors, 0 horizontal overflow. At the largest text size (A+ x3, 140%) there is also no horizontal overflow at 360 px on any page.
Screenshots: `docs/screenshots/`.

Key flows (all PASS):
- Paste a WhatsApp message -> **offline rule-based parser** fills name, phone, cake (matched to a recipe), size, flavour, qty, date, time, total and deposit; order saved; balance auto-computed (UGX 120,000).
  (Gemini endpoint tried first; with no key the server returns 500 and the app falls back silently. On a static host with no server it falls back from a 404.)
- Record a payment/deposit: balance updates (120,000 -> 70,000).
- Move order to **In preparation**: stock deducted from the recipe x quantity (flour 18 -> 16 for 2 cakes); moving Ready -> In preparation again does **not** deduct twice.
- Invoice sheet renders (UGX, business name, order no., balance due); "Print / Save as PDF" triggers `window.print()`; in `print` media only `#print-root` is visible; a PDF was rendered (`docs/screenshots/invoice.pdf`).
- wa.me receipt link contains the receipt text; invoice can be saved to Documents.
- Export: JSON backup, Orders CSV, `.ics` calendar (valid VCALENDAR/VEVENT), Google Calendar "TEMPLATE" links; JSON restore round-trip; Clear sample data keeps user-made records.
- Delete with **Undo** toast and recycle bin restore; global search from the header finds ingredients; order search by customer name and Unpaid tab.
- PIN: stored as salted SHA-256 (64 hex chars, plain PIN not in storage); wrong PIN rejected, right PIN opens; removable.
- Offline: service worker active, page reload while offline works, **expense recorded offline** persisted in IndexedDB.
- Quick add on phone: floating "+" -> Add expense -> amount + tap category -> Save. Restock adds stock and records the expense.
- Gallery photo saved to IndexedDB and rendered back; document upload stored.
- Settings: notification permission + per-type toggle persisted (disabled types vanish from the reminder list); theme and text size persist across reload.

## Not verified / known limits
- **Real Gemini responses** (no API key available); only the failure -> offline fallback path was exercised. Server endpoints are unchanged.
- **Push notifications while the app is closed**: not possible without a push server. Alerts are shown (via the service worker) when the app is opened and every 30 min while open. Whether the OS actually displayed a notification was not observed.
- Installing the PWA on a real phone, real printers, iOS/Safari/Firefox, screen readers: not tested. Colour contrast was designed for (dark text on pastel pink, AA-range tokens) but not measured with a tool.
- Order status names are fixed (they drive stock and finance logic); Settings lists them but does not let you rename them. Cancelling an order does not return deducted stock.
- Photos and documents are in IndexedDB and are **not** included in the JSON backup.
- Dev server (`npm run dev`) logs a Vite HMR WebSocket error when another Vite instance already owns port 24678 (environment clash, not app code); use `DISABLE_HMR=true`. `PORT` env var now overrides the port.
- The 404/500 console line from `/api/ai/parse-whatsapp` appears when the Gemini server is absent/unconfigured; it is expected.
