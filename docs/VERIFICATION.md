# Verification report

Date: 2026-12-10. Browser tooling: ALFIE's built-in browser was unavailable ("only while a single conversation is running a task"), so checks were run with
Playwright (`playwright-core`) driving Microsoft Edge headless (the ALFIE browser was again unavailable when the gap fixes below were checked). The scripts live outside the repo (scratch dir), against a **production build**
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

## Gap fixes (verified in Edge headless at 390 px against the dev server, fresh profile)
Screenshots: `docs/screenshots/p1-*.png`.
1. **Cancel returns stock.** Orders now record `stockDeducted` plus `deductedItems` (what was actually taken). Rules: reaching *In preparation* (key `preparing`) deducts once; moving to *Cancelled* (key `cancelled`) returns exactly that amount, clears the flag and logs "Stock returned for cancelled order ..." in Recent activity. Un-cancelling to any status does nothing by itself; stock is deducted again only if the order then reaches *In preparation* (because the flag was cleared). Verified: In preparation -> Cancelled restored every inventory quantity exactly; Cancelled -> Confirmed -> Ready no change; -> In preparation deducted once; Ready <-> In preparation again no double deduction; Cancelled twice returned once. Not covered: sample orders that were seeded as deducted have no `deductedItems`, so their return is recomputed from the recipe (code path exists, not exercised in the browser).
2. **Backup includes photos/documents.** JSON backup embeds IndexedDB blobs as base64 data URLs under `_files`; restore writes them back. Daily automatic copies include them when they total under 25 MB (otherwise they are skipped and Settings says how many were not copied). Verified: photo + document -> backup (2 files in JSON) -> IndexedDB deleted -> restore -> photo renders, document bytes identical; a manual copy listed "2 files". Not verified: the over-25 MB skip message (code path only), very large backups on low-memory phones (the whole JSON is built in memory).
3. **Editable order statuses.** Settings > Lists > Order steps: rename, reorder, hide/show, add custom, delete custom (only when no order, including recycle-bin orders, uses it). The six defaults have stable keys (`pending, confirmed, preparing, ready, delivered, cancelled`) and cannot be deleted; stock, completed-sale, cancelled and planner logic use the keys. Orders store the key; old data/backups holding name strings migrate on load (unknown names become custom steps). Verified: legacy DB with names and a custom name migrated; rename In preparation -> Baking shows on existing orders, filter and picker, and moving another order to Baking still deducts stock; hidden step leaves the picker; used custom step cannot be deleted, unused one can. Not verified: dashboard/reports/finances/planner screens with custom statuses beyond the empty state (they only use keys; typechecked), CSV export contents with a renamed status (uses the display name; code only).
4. **Clean empty app.** After Clear sample data the dashboard shows "Your bakery is ready for its first order" with Add your first order / Add ingredients buttons, and hides the stat tiles and alerts. Profit cards are neutral (never red) unless money was actually delivered and spending exceeds it. Verified: no warn-styled elements and no negative amounts on dashboard, finances, reports, orders, inventory, planner when empty; CTA opens the new-order form.

## Not verified / known limits
- **Real Gemini responses** (no API key available); only the failure -> offline fallback path was exercised. Server endpoints are unchanged. Note: the dev server logs a WebSocket (port 24678) error from another Vite instance; ignore.
- **Push notifications while the app is closed**: not possible without a push server. Alerts are shown (via the service worker) when the app is opened and every 30 min while open. Whether the OS actually displayed a notification was not observed.
- Installing the PWA on a real phone, real printers, iOS/Safari/Firefox, screen readers: not tested. Colour contrast was designed for (dark text on pastel pink, AA-range tokens) but not measured with a tool.
- Dev server (`npm run dev`) logs a Vite HMR WebSocket error when another Vite instance already owns port 24678 (environment clash, not app code); use `DISABLE_HMR=true`. `PORT` env var now overrides the port.
- The 404/500 console line from `/api/ai/parse-whatsapp` appears when the Gemini server is absent/unconfigured; it is expected.

## Phase 2 (accessibility and growth features)
Browser checks use Edge headless via Playwright (ALFIE browser unavailable); each item at 360 px and 1280 px, light and dark, screenshots `docs/screenshots/p2N-*.png`. Note: the dev server with `DISABLE_HMR=true` does not watch files; restart it after edits.
- **P2-1 Today screen**: new first page `#/today` (default landing page and first phone tab): only today's bakes and deliveries (plus undone items from earlier days), 56 px tick boxes, 40 px heading, 24 px item text, ticks stored in `db.ticks` (persist across reload). Verified: lands on Today, tick persists after reload, no horizontal overflow in the four view modes. Not verified: tick state reset behaviour across midnight (keys include the date, so a new day starts clean by design).
- **P2-2 Price list**: Settings > Cake price list (product, size, flavour, price each; empty size/flavour = any; "Copy prices from my recipes"). New orders fill the total from the best match x quantity until the total is typed by hand. Each row and the recipe form show cost vs price (profit or loss). Data: `db.priceList` (sample rows are marked and cleared with sample data). Verified: any-flavour price, flavour-specific override, quantity multiply, manual total kept, row persisted, cost comparison shown, no overflow in four view modes. Not verified: size matching with free-text sizes is substring-based ("2 kg" matches "2 kg, 2 layers") and was only unit-reasoned, not browser-tested.
- **P2-3 Customer birthdays**: customers have Birthday and Favourite flavours (new-customer form and customer sheet). A "birthday" reminder appears 7 days before (also today), on the dashboard "Needs your attention" list and the Planner reminders list, with a Settings toggle (and phone alert when enabled). The customer sheet offers "Send birthday cake offer on WhatsApp" (wa.me link with a prefilled English message naming the first favourite flavour). Verified: reminder, message text/link, save, planner list, toggle off hides. Not verified: an actual WhatsApp open, system notification display, birthdays on 29 February.
- **P2-4 One-tap WhatsApp**: order detail has four prefilled wa.me links (receipt, "cake is ready", balance reminder, delivery-day); the customer sheet has a combined balance reminder plus ready / delivery-day for their current order. Templates in `src/lib/messages.ts`. Verified: link targets (number in international form), text content and amounts. Not verified: opening real WhatsApp (needs a phone/WhatsApp Web login); links are shown only when a phone number exists.
- **P2-5 Simple mode**: Settings > Simple mode (`settings.simpleMode`). When on, the phone bar and desktop sidebar show only Today, Orders, Finances; other routes fall back to Today; Settings stays reachable via a gear in the header so it can be switched off. No data is hidden or deleted. Verified at 360 px and desktop (nav contents, redirect, gear, reversal). Not verified: global-search results that point at hidden pages (they land on Today).
