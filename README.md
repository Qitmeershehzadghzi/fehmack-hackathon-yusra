# Nexus — MERN Hackathon Starter

Reusable MERN starter for local hackathon demos (LMS, healthcare, inventory, CRM).
Auth + roles + CRUD + dashboard + uploads already done — sirf apna domain add karo.

**Stack:** React 18 + Vite + Tailwind CSS · Express 4 + MongoDB (Mongoose) · JWT

---

## ⚡ Quick start (2 terminals)

### 1. Backend

```bash
cd backend
npm ci
cp .env.example .env      # First setup only. PowerShell: Copy-Item .env.example .env
npm run seed              # creates admin + demo user + 8 sample records
npm run dev               # http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm ci
npm run dev               # http://localhost:5173
```

Open **http://localhost:5173** and log in:

| Role  | Email               | Password   |
| ----- | ------------------- | ---------- |
| Admin | `admin@example.com` | `admin123` |
| User  | `demo@example.com`  | `demo123`  |

> Login page par **Admin demo / User demo** buttons hain — judges ke saamne ek click me login.

### MongoDB

Local MongoDB use kar rahe ho to `mongod` chalta hona chahiye. Warna
[MongoDB Atlas](https://www.mongodb.com/atlas) ka free cluster banao aur `backend/.env` me:

```env
MONGODB_URI=mongodb+srv://USER:PASS@cluster.mongodb.net/hackathon
```

---

## 📁 Folder structure

```
.
├── backend/
│   ├── .env.example
│   ├── uploads/                  # uploaded files (served at /uploads)
│   └── src/
│       ├── app.js                # express app (cors, helmet, rate limit, routes)
│       ├── server.js             # startup + graceful shutdown
│       ├── config/               # env loader, mongo connection
│       ├── models/               # User.js, Item.js  ← generic CRUD model
│       ├── controllers/          # auth, item, user, dashboard, upload
│       ├── routes/               # /api/auth, /api/items, /api/users ...
│       ├── middleware/           # auth (JWT + roles), error, upload (multer)
│       └── utils/                # ApiError, asyncHandler, pagination, seeder
│
└── frontend/
    └── src/
        ├── App.jsx               # routes (protected + admin-only)
        ├── context/              # AuthContext, ToastContext
        ├── lib/                  # axios client, formatters
        ├── components/
        │   ├── ui/               # Button, Input/Select/Textarea, Modal, Badge...
        │   ├── layout/           # DashboardLayout (sidebar), AuthLayout, guards
        │   └── records/          # record create/edit form
        └── pages/                # Login, Register, Dashboard, Records, Users, Profile
```

---

## 🔌 API

Base URL: `http://localhost:5000/api` · Protected routes need `Authorization: Bearer <token>`

| Method | Endpoint                | Access      | Description                                        |
| ------ | ----------------------- | ----------- | -------------------------------------------------- |
| GET    | `/health`               | public      | health check                                       |
| GET    | `/ready`                | public      | MongoDB connection readiness                       |
| POST   | `/auth/register`        | public      | sign up                                            |
| POST   | `/auth/login`           | public      | login → token                                      |
| GET    | `/auth/me`              | auth        | current user                                       |
| PATCH  | `/auth/me`              | auth        | update profile                                     |
| PATCH  | `/auth/password`        | auth        | change password                                    |
| GET    | `/items`                | auth        | list + `search, status, category, priority, tag, page, limit, sort, order, scope` |
| POST   | `/items`                | auth        | create record                                      |
| GET    | `/items/meta/options`   | auth        | categories / statuses / priorities / tags for filters |
| GET    | `/items/:id`            | auth        | single record                                      |
| PATCH  | `/items/:id`            | owner/admin | update record                                      |
| DELETE | `/items/:id`            | owner/admin | delete record                                      |
| GET    | `/dashboard/summary`    | auth        | stats + recent + categories                        |
| GET    | `/users`                | admin       | list/search users                                  |
| PATCH  | `/users/:id`            | admin       | change role / activate / deactivate                |
| DELETE | `/users/:id`            | admin       | delete user + their records                        |
| POST   | `/upload`               | auth        | multipart `file` → `{ url }` (max 5 MB)            |

Response shape: `{ success: true, data: ... }` or `{ success: false, message, details? }`

---

## 🎯 Hackathon me apne domain kaise banayein

Sab kuch ek generic **`Item`** model pe chalta hai. Domain badalne ke liye:

**1. Backend me fields add karo** — `backend/src/models/Item.js`:

```js
// LMS example
instructor: { type: String, default: '' },
duration:   { type: Number, default: 0 },

// Healthcare example
doctor:     { type: String, default: '' },
patientAge: { type: Number, default: 0 },
```

Validation me bhi add kar do (`backend/src/routes/item.routes.js`) aur controller ke
`createItem` payload aur `updateItem` ki `fields` list mein naam daal do
(`backend/src/controllers/item.controller.js`).

**2. Frontend me form update karo** — `frontend/src/components/records/RecordFormModal.jsx`
me `EMPTY` + `payload` me naye field add karo, table me naya column daal do
(`frontend/src/pages/Records.jsx`).

**3. Labels rename karo** — "Records" → "Courses / Patients / Products":
`frontend/src/components/layout/DashboardLayout.jsx` (NAV + PAGE_TITLES) aur page headings.

Bas — auth, filters, pagination, admin panel, dashboard sab automatically kaam karega.

> Quick demo ke liye `meta` (Mixed) field use kar sakte ho: bina schema change kiye
> extra data `{ "meta": { "instructor": "Ali" } }` ke through save hota hai.

---

## 🔒 Production / deploy notes

### Deployed setup (Vercel backend + Vercel frontend)

| App      | URL                                                     |
| -------- | ------------------------------------------------------- |
| Frontend | `https://fehmack-hackathon-yusra-2jis.vercel.app`       |
| Backend  | `https://fehmack-hackathon-yusra.vercel.app`            |
| API base | `https://fehmack-hackathon-yusra.vercel.app/api`        |

**Backend (Vercel project, Root Directory = `backend`)**

`backend/vercel.json` + `backend/api/index.js` saare requests Express app ko route karte
hain, aur Mongo connection serverless invocations ke beech cache rehta hai. Vercel ke
Environment Variables me ye zaroor set karo:

```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://USER:PASS@cluster.mongodb.net/hackathon   # Atlas, localhost nahi chalega
JWT_SECRET=<32+ random characters>
CLIENT_URL=https://fehmack-hackathon-yusra-2jis.vercel.app,http://localhost:5173
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin123
```

Phir redeploy karo aur check karo: `GET /api/ready` → `{"success":true,"database":"connected"}`.
`/api/ready` 404 de raha ho to purana build deploy hai — dobara deploy karna hoga.

**Frontend (Vercel project, Root Directory = `frontend`)**

```env
VITE_API_URL=https://fehmack-hackathon-yusra.vercel.app/api
```

`/api` suffix optional hai — `api.js` khud add kar deta hai. Local dev ke liye
`frontend/.env` me wahi URL rakho (deployed API) ya `/api` (local backend + Vite proxy).

`frontend/vercel.json` SPA fallback deta hai: `/register`, `/dashboard`, `/records`,
`/users` jaise client-side routes refresh karne pe **404 nahi**, `index.html` serve hote
hain aur React Router page render kar deta hai.

> Vercel ke serverless filesystem pe local uploads persist nahi hote (`/uploads` read-only hai),
> isliye deployed app me image upload S3/Cloudinary jaise storage pe shift karna hoga.

### General

- Frontend deploy karte waqt `VITE_API_URL=https://your-api.com/api` set karo, warna
  relative `/api` use hoga (Vite proxy sirf dev me hai).
- `CLIENT_URL` backend me frontend ke origin(s) hona chahiye (CORS ke liye); ek se zyada
  origin comma se alag karo. `ALLOW_VERCEL_PREVIEWS=true` har `*.vercel.app` origin allow karta hai.
- Set `TRUST_PROXY_HOPS` only if your deployment has a known, fixed number of trusted proxy hops.
- `/uploads` serves public demo files. Keep private documents and real patient data out of this folder.
- Uploads local disk pe hain — deploy pe S3/Cloudinary use karna better hai.

### Windows note (rollup build fix)

Is machine ki Application Control policy native rollup binary block kar rahi thi, isliye
`frontend/package.json` me WASM fallback hai:

```json
"overrides": { "rollup": "npm:@rollup/wasm-node@^4.18.0" }
```

Normal machine pe ise hata sakte ho (`npm install` ke baad). Build:
`npm run build` → `frontend/dist`.

## Windows demo preflight

- Start MongoDB and check the URI in backend/.env. For a Windows MongoDB service, use Services to check that MongoDB is running.
- Start backend and frontend in separate terminals using the commands above.
- Open http://localhost:5000/api/ready and check for database: connected.
- Sign in as demo@example.com, create and edit a record, then sign in as admin@example.com and confirm it appears in Records.
- Use a fresh demo database. The optional --force seed flag deletes all users and records in the configured database.

## First feature after the brief

Pick the workflow you want to demo first. For example, use Course as the main record for an LMS or Appointment for a scheduling app. Change the model, validation, controller, form, list and navigation together. Add a separate model and route when the workflow calls for a second entity, such as an Enrollment or AppointmentSlot.
