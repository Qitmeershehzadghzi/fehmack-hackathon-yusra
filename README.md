# Sahulat

Sahulat is a home and health services marketplace built on React, Express, Socket.IO and MongoDB. AI assistance used during development: OpenAI ChatGPT (Codex).

## Run the demo

1. Use Node.js 22+ and a MongoDB replica set, such as MongoDB Atlas. For local MongoDB, start it with `--replSet rs0` and run `rs.initiate()` once in mongosh. Booking and wallet writes require transactions.
2. In `backend`, run `npm ci`. Configure the existing `.env` using `.env.example`. Set `MONGODB_URI`, a strong `JWT_SECRET`, `DEMO_PASSWORD` for seeding, and `ADMIN_INVITE_CODE` for admin registration. Set the three Cloudinary values to enable document uploads.
3. In `backend`, run `npm run seed` then `npm run dev`. Serve Socket.IO from this long-running Node process. The Vercel function is REST-only.
4. In a separate terminal, run `npm ci` and `npm run dev` in `frontend`. Open `http://localhost:5173`. The Vite proxy forwards the API and Socket.IO. For separate deployments set the frontend `VITE_API_URL`. REST and Socket.IO accept all origins.
5. Sign in with `customer@sahulat.test`, `provider@sahulat.test`, `admin@sahulat.test` or `applicant@sahulat.test`. The password is the local `DEMO_PASSWORD` used at first seed. The first provider has two synthetic verified listings. Use the applicant and a synthetic PDF or image to demonstrate verification.

## API and real-time contract

Import [Sahulat.postman_collection.json](backend/Sahulat.postman_collection.json), set the collection's `demoPassword`, and run the **Booking demo** folder on a fresh database. Run **Provider verification** separately and select a synthetic file in the upload request.

| Endpoint | Access and behavior |
| --- | --- |
| `POST /api/auth/register` and `POST /api/auth/login` | Register as `customer`, `provider`, or `admin`. Admin registration requires `inviteCode`. Login returns a JWT. |
| `GET /api/services` and `POST /api/services` | Public verified catalog. Verified providers can add a service with `name`, `category` (`home` or `health`) and integer PKR `price`. |
| `POST /api/providers/applications` | Provider multipart submission with text `description` and one `document` (PDF, PNG or JPEG up to 5 MiB). Rejected providers can reapply. |
| `GET /api/providers/applications/me` and `GET /api/providers/applications/:id/document` | Providers can view their own applications and documents. Admins can download any submitted document. |
| `GET /api/admin/provider-applications` and `PATCH /api/admin/provider-applications/:id` | Admin list by status and review pending applications with `verified` or `rejected`, with optional `reason`. |
| `GET /api/bookings`, `GET /api/bookings/:id`, `POST /api/bookings` | Role-scoped reads. Customers create by `serviceId`, `area`, `address` and time-zone-aware ISO `scheduledAt`. The server assigns the verified provider, price and tracking number. |
| `PATCH /api/bookings/:id/status` | Assigned provider progresses through `requested → accepted → on_the_way → in_progress → completed`. Customer, assigned provider or admin may cancel during `requested` or `accepted`. Every accepted transition appends history. |
| `GET /api/wallet`, `POST /api/bookings/:id/pay`, `GET /api/bookings/:id/receipt` | Simulated starting balance is PKR 10,000. Customers pay for their completed bookings using an `Idempotency-Key` header. Receipt access follows booking access. |
| `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` | Owner-only read and unread count. |
| `GET /api/admin/bookings` and `GET /api/admin/stats` | Admin search and filters by status, category and area. Revenue sums recorded wallet payments. |

Protected REST endpoints take `Authorization: Bearer <JWT>`. Socket.IO uses `auth: { token }` on connection. The server assigns one private room per user. It emits `notification:new` with the persisted row, plus `job:new` to the assigned provider or `booking:updated` to the other participant. Booking events carry the booking ID, tracking number and status. Clients fetch notifications on reconnect.

```mermaid
flowchart TD
    Browser["React client"] -->|REST and JWT| API["Express API"]
    Browser <-->|Authenticated events| Sockets["Socket.IO"]
    API -->|Bookings, payments, notifications| Mongo["MongoDB replica set"]
    API -->|Private provider documents| Storage["Cloudinary"]
    API -->|Publish after commit| Sockets
```

Stretch features include receipt QR codes for public booking tracking, service reviews, admin CSV export, and weekly provider availability with conflict warnings.
