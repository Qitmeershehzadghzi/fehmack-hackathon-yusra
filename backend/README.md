# Sahulat — Backend API & Socket.IO Server (FEMHACK 2026)

Node.js + Express + MongoDB (Mongoose) + Socket.IO backend for the **Sahulat** Home & Health Services platform.

## Setup

```bash
cd backend
npm install
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
```

Configure `MONGODB_URI`, `JWT_SECRET`, `ADMIN_INVITE_CODE`, and `DEMO_PASSWORD` in `.env`, then seed & start:

```bash
npm run seed
npm run dev
```

Run automated tests:

```bash
npm test
```

## Database Models (`src/models/`)
- `User` (`User.js`): Customer, Provider, and Admin accounts with bcrypt password hashing and password-stripped `toJSON`.
- `ProviderApplication`, `Service`, `Booking`, `BookingCounter`, `Notification`, `Wallet`, `Payment`, `Review`, `ProviderAvailability` (`Sahulat.js`).

## API Endpoints (`/api`)
- **Auth**: `POST /auth/register` (invite code required for `admin`), `POST /auth/login`, `GET /auth/me`, `PATCH /auth/me`, `PATCH /auth/password`
- **Services & Reviews**: `GET /services`, `POST /services` (verified provider), `GET /services/:id/reviews`
- **Providers**: `POST /providers/applications` (Multer + Cloudinary/local), `GET /providers/applications/me`, `GET /providers/applications/:id/document` (authorized), `GET/PUT /providers/availability`
- **Bookings & Tracking**: `POST /bookings` (atomic `SH-YYYY-0001` counter), `GET /bookings` (role-scoped), `GET /bookings/:id`, `PATCH /bookings/:id/status` (state machine + immutable history), `POST /bookings/:id/review`, `GET /bookings/track/:trackingNumber` (public limited-info)
- **Wallet & Receipts**: `GET /wallet`, `POST /bookings/:id/pay` (mandatory `Idempotency-Key` header + MongoDB transaction), `GET /bookings/:id/receipt`
- **Notifications**: `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`
- **Admin**: `GET /admin/provider-applications`, `PATCH /admin/provider-applications/:id`, `GET /admin/bookings`, `GET /admin/stats`, `GET /admin/reports/export` (CSV)

## Socket.IO Events (`src/services/realtime.js`)
- **Handshake**: `auth: { token }` verified via JWT; joins `user:<userId>` room.
- **Server -> Client**:
  - `notification:new`: persisted notification document
  - `job:new`: new booking alert to assigned provider
  - `booking:updated`: live status update to recipient

## AI Tools Declaration
- Built and verified with assistance from Antigravity AI coding assistant.
