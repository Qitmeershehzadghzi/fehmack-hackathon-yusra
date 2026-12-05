# Nexus — MERN Hackathon Starter

Production-ready boilerplate for **any** hackathon project (LMS, healthcare, inventory, CRM…).
Auth + roles + CRUD + dashboard + uploads already done — sirf apna domain add karo.

**Stack:** React 18 + Vite + Tailwind CSS · Express 4 + MongoDB (Mongoose) · JWT

---

## ⚡ Quick start (2 terminals)

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # Windows Git Bash / macOS / Linux
npm run seed              # creates admin + demo user + 8 sample records
npm run dev               # http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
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
`createItem` / `updateItem` ke `fields` array me naam daal do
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

- `.env` me strong `JWT_SECRET` daalo aur `NODE_ENV=production` set karo.
- Frontend deploy karte waqt `VITE_API_URL=https://your-api.com/api` set karo, warna
  relative `/api` use hoga (Vite proxy sirf dev me hai).
- `CLIENT_URL` backend me frontend ka origin hona chahiye (CORS ke liye).
- Uploads local disk pe hain — deploy pe S3/Cloudinary use karna better hai.

### Windows note (rollup build fix)

Is machine ki Application Control policy native rollup binary block kar rahi thi, isliye
`frontend/package.json` me WASM fallback hai:

```json
"overrides": { "rollup": "npm:@rollup/wasm-node@^4.18.0" }
```

Normal machine pe ise hata sakte ho (`npm install` ke baad). Build:
`npm run build` → `frontend/dist`.
