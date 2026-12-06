# Sahulat — Frontend (FEMHACK 2026)

React + Vite single-page frontend for **Sahulat**, a Pakistani home & healthcare service
booking marketplace. It talks to the existing Express/MongoDB API in `../backend` and adds no
server-side logic of its own (no mock success responses, no invented endpoints).

## Stack

- React 18 + Vite (JavaScript)
- Tailwind CSS 3
- React Router v6
- Axios (JWT Bearer interceptor, 401 session-expiry handling)
- React Hook Form (all forms + validation)
- Socket.IO Client (JWT `auth.token` handshake)
- Lucide React icons
- Recharts (admin analytics)
- React Hot Toast (wrapped by `ToastContext` so call sites stay identical)
- `qrcode.react` remains installed but is no longer used (see *Known limitations*)

> **Note on Redux Toolkit:** the task brief listed it, but authentication and notification state
> are implemented with two small React Contexts (`AuthContext`, `NotificationContext`) instead.
> Behaviour is the same, the bundle is smaller, and there is exactly one source of truth for the
> session — no Redux store is used.

## Setup

```bash
cd frontend
npm install
cp .env.example .env     # then adjust if needed
npm run dev              # http://localhost:5173
```

Production build:

```bash
npm run build            # writes dist/
npm run preview
```

### Environment variables

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | API base URL. Empty → `/api` through the Vite dev proxy (`localhost:5000`). A full URL gets `/api` appended automatically. |
| `VITE_SOCKET_URL` | Optional Socket.IO origin. Defaults to the API origin, or `window.location.origin` when the API is proxied. |

No private keys belong in frontend env vars — only the public API/socket origins are read.

### Demo data / accounts

The backend owns seeding. From the repository root:

```bash
cd backend
# .env must contain MONGODB_URI and DEMO_PASSWORD (8–72 bytes)
DEMO_PASSWORD='your-demo-password' npm run seed
```

The seeder creates `admin@sahulat.test`, `customer@sahulat.test`, `provider@sahulat.test`
(already **verified** with two published services) and `applicant@sahulat.test` (provider without
an application), all using `DEMO_PASSWORD`.

Registering an **admin** through the UI requires the `ADMIN_INVITE_CODE` configured in the backend.

## Implemented features

### Public website
- Landing page with hero, category cards, featured services, how-it-works, verified providers,
  FAQ and CTA sections. All listings come from `GET /services`; no invented statistics anywhere.
- Service marketplace (`/services`) with search, category filter and API pagination.
- Service detail (`/services/:id`) with provider card and the customer booking form.
- Verified provider directory and provider profiles (`/providers`, `/providers/:id`).
- Dedicated *How it works* and *FAQ* pages, responsive header/footer, login/register navigation.

### Authentication
- Customer, provider and admin registration (admin needs the invite code).
- Login, logout, JWT storage, session bootstrap via `GET /auth/me`, password visibility toggle,
  form validation, API error display and automatic logout on `401`.
- Protected and role-based routes (`ProtectedRoute` with `roles`); frontend guards are UX only,
  the backend still authorizes every request.

### Customer portal
- Dashboard with real booking counts and the API wallet balance.
- Booking creation (service, date, time slot, area, address) with server-generated tracking number.
- My bookings with status filters, pagination, cancellation (only while `requested`/`accepted`),
  payment entry points and receipt links.
- Booking details with a read-only status timeline, role-aware actions and live socket refreshes.
- Sahulat Wallet: authoritative balance, payment ledger, per-booking payment dialog with
  confirmation, insufficient-balance handling, retry with the **same idempotency key**, and receipt.
- Receipt page with payment reference, date, amount, booking tracking number and print/PDF.

### Provider portal
- Provider dashboard: verification state (pending/verified/rejected/none), new request / active /
  completed counts, live new-job banner and **service listing creation** (verified providers only).
- Verification page: application form, one-document upload over `multipart/form-data` with upload
  progress, status/rejection reason and a private document viewer.
- Job queue with only backend-permitted status actions, filters, pagination and confirmation
  dialogs for completing/cancelling.

### Admin portal
- Analytics dashboard: total, requested, accepted, active, completed and cancelled bookings,
  simulated revenue, pending applications, and Recharts breakdowns by status, category and area —
  all from `GET /admin/stats`.
- Provider approvals with document preview, verify/reject with remarks, status filters and pagination.
- All bookings explorer with search, status/category/area filters, pagination, CSV export
  (up to 100 matching rows) and print/PDF.
- User management: search, role filter, role changes, activate/deactivate, delete with confirmation.

### Real-time
- JWT-authenticated Socket.IO client, automatic connect/disconnect, reconnection with REST resync,
  `notification:new`, `booking:updated` and `job:new` listeners, unread badge, toast alerts and
  listener cleanup. Notification history is persisted by the API and survives a refresh.

## Backend integration notes

- All endpoint definitions live in `src/lib/services.js`; Axios lives in `src/lib/api.js`.
- Field names match the API exactly (`serviceName`, `scheduledAt`, `history[].at`, raw lowercase
  statuses/categories); `src/lib/constants.js` only maps them to display labels.
- `GET /services` is the only public catalogue endpoint, so service details and provider profiles
  are derived from that listing (max 100 services) rather than calling non-existent routes.
- `GET /bookings/:id` does not include `isPaid`; the app checks `GET /bookings/:id/receipt`
  (404 = unpaid) to decide whether to show “Pay” or “Receipt”.

### Features not built because the API does not expose them

These were stretch goals in the brief; the current backend has no route for them, so no UI was
faked:

- Public tracking page and QR codes (`/track/...` was removed — no public tracking endpoint).
- Review submission / star ratings (no review endpoint or rating fields).
- Provider availability calendar and slot conflicts (no availability endpoints).
- Provider wallet/earnings (wallet is customer-only in the API).
- Wallet top-ups (balance is seeded server-side; top-up endpoints do not exist).

## Verification performed

- `npm run build` succeeds (Vite production build, 0 errors).
- All backend contracts used by the app were exercised against the local API: register/login,
  `/auth/me`, `/wallet` (balance 10000 PKR, transactions), `/bookings`, `/notifications`,
  `/services`, `/admin/stats` (403 for a customer), validation errors, wrong-password 401 and the
  admin invite-code rejection.
- Headless-Chrome smoke tests against the dev server verified: customer dashboard/bookings/wallet/
  notifications/profile rendering with real API data, empty states, route guards (customer blocked
  from admin routes, provider blocked from the wallet), service detail error state, registration
  through the UI (customer + provider), login error handling, landing/service pages — 0 uncaught
  runtime exceptions. No pixel-level visual review was performed.
- Not verified end-to-end: admin verification → provider service → booking → payment flow
  (requires an admin invite code and Cloudinary credentials to upload documents). The UI only
  exposes these steps when the API allows them.

## Known limitations

- One JS bundle (~936 kB minified, ~266 kB gzip) because Recharts is imported with the admin
  dashboard; code-splitting the admin section is the obvious next improvement.
- `qrcode.react` is still in `package.json` from the earlier public-tracking design but unused.
- The Vite dev proxy targets `localhost:5000`; a deployed API must be set via `VITE_API_URL`.
  The previously configured Vercel URL did not expose the Sahulat routes during this work, so
  local development points at the local backend.
- Signed-in customers browse the marketplace on the public pages; the dashboard sidebar link
  intentionally switches to the public layout.

## AI assistance declaration

Parts of this frontend were built with AI coding assistance (Codebuff) during FEMHACK 2026, in
line with the event rules. All code was reviewed, adapted and verified against the running API.
