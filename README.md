# DZYN CAKES MGT

A bakery manager built for **DZYN CAKES MGT** (Kampala, Uganda). It is made for the baker herself, not for customers: big buttons, large readable text, a soft pink and white flat design, dark mode, and everything in UGX.

**Live app:** _Vercel link coming (see "Deploy" below)_

## What it does

| Area | What she can do |
| --- | --- |
| Dashboard / Today | Today's bakes and deliveries as a big tick-off list, deliveries happening now, today's sales, balances owed, monthly revenue, low stock, recent activity |
| Orders | Customer, phone, product, size, flavour, quantity, customisation, dates, total, deposit, auto balance, status (Pending, Confirmed, In preparation, Ready, Delivered, Cancelled). Search by name, filters, paste a WhatsApp message to fill the form (works offline) |
| Invoices and receipts | One-tap invoice, printable or PDF, share by WhatsApp |
| Customers | Phone, preferences, birthday, favourite flavours, order history (past and current), paid and unpaid |
| Inventory | Ingredients and supplies, units, low-stock alerts, stock deducted once per order, returned if cancelled |
| Recipes and costing | Cost per cake from ingredients, labour and overhead, suggested price, profit and margin, price list |
| Finances | Revenue, expenses, deposits, outstanding balances and actual profit, kept separate |
| Production Planner | What to bake when, calendar view, .ics export |
| Suppliers, equipment, to-dos, reminders | Basic records and gentle reminders |
| Gallery and documents | Past cake designs and stored documents |
| Reports | Best sellers, costly ingredients, busy months, plain-language business insights, printable monthly summary |
| Settings | Business details, categories, units, statuses, labour rate, notifications, text size, theme, Simple mode, PIN lock, backup and restore |

## Design principles

- Large tap targets, scalable text (A- / A / A+), high contrast, English only.
- Flat, minimal, soft pink and white. Colour is used only to flag things that need attention.
- Offline first: data is stored on the device, orders and expenses can be recorded without internet.
- Backups: JSON export and import (includes photos and documents), automatic local snapshots, undo for deletions.

## Run it locally

```bash
npm install --legacy-peer-deps
npm run dev          # http://localhost:3000
npm run build        # production build in dist/
npx tsc --noEmit     # type check
```

`--legacy-peer-deps` is needed because of a Vite and plugin version conflict.

### Optional AI features

Gemini-powered insights and order parsing need a key. Copy `.env.example` to `.env` and set `GEMINI_API_KEY`. Everything else works without it. Never commit `.env`.

## Deploy (Vercel, free)

1. Sign in at vercel.com with GitHub and choose **Add New, Project**.
2. Import `cl-a-ra/Dzyn-Cakes-MGT`. Vercel detects Vite automatically (build `npm run build`, output `dist`).
3. Add the install command `npm install --legacy-peer-deps` if the install step fails.
4. Deploy. Each push to `main` redeploys.

The static app (all core features) runs on Vercel as is. The optional Gemini endpoints live in `server.ts` and are being moved to Vercel serverless functions.

## Roadmap

- Online sync across phone and computer (free Supabase, row-level security) while keeping offline mode
- Phone install and push reminders when the app is closed (needs the online version)
- Customer payment history, order reference photos, deposit rule, busy-day warning, delivery list, delivery fees and discounts, expense receipt photos, recycle bin, help screen

## Project layout

```
src/pages        one file per tab
src/components   shared UI (order form, invoice, search...)
src/lib          calculations, parser, insights, storage (Repository interface)
public           PWA manifest and service worker
docs             VERIFICATION.md and screenshots
```

The storage sits behind a `Repository` interface so a cloud backend can replace local storage without touching the screens.
