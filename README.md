# MediSlot – Clinic Appointment Booking System

**MediSlot** is a full-stack MERN (MongoDB, Express.js, React + Vite, Node.js) clinic appointment booking platform designed for outpatient clinics and telehealth consultations. Patients can register, browse clinic specialists, view real-time morning slot availability, calculate live consultation fees (with a 20% telehealth discount for video visits), manage or cancel bookings, while doctors manage patient check-ins, consultation progress, and doctor availability from a dedicated lazy-loaded Doctor Panel.

---

## Main Features

- **Role-Based Authentication (JWT + `bcryptjs`)**: Patient registration (always assigns `patient` role), secure login with 1-hour JWT expiry, and persistent session restoration across page refreshes.
- **Interactive Appointment Booking**:
  - Dynamic specialist listing with search and specialization filters.
  - Real-time booked-slot checking (`09:00` – `12:30`) to prevent choosing occupied slots.
  - Live render-time fee calculation: `In-person` = 100% of consultation fee, `Video` = 80% rounded to nearest rupee (verified and recomputed on the server).
- **Atomic Double-Booking Prevention**: MongoDB partial unique index on `{ doctorId: 1, date: 1, timeSlot: 1 }` for active appointments ensures concurrent requests cannot double-book the same slot, while cancelled appointments immediately release the slot for re-booking.
- **Patient Appointment Management**: Client-side combined status filter, visit-type filter, text search, color-coded status badges (`Booked`, `Checked-in`, `In-consultation`, `Completed`, `Cancelled`), `VIDEO` badge, and owner-only cancellation.
- **Doctor Dashboard (`React.lazy` + `Suspense`)**: Role-protected panel with queue search/filters, visual 4-step workflow tracker (`booked → checked-in → in-consultation → completed`), and doctor availability toggles.
- **In-Memory Caching (`node-cache`)**: 60-second TTL cache on `GET /api/v1/doctors` (`doctors:all`) returning `X-Cache: MISS` / `HIT` headers and automatic cache invalidation on `PATCH /api/v1/doctors/:id`.
- **Event-Driven Async Reminders (`EventEmitter`)**: Emits `appointment-booked` on booking creation to dispatch a non-blocking 2-second simulated SMS reminder (`[REMINDER] start` / `[REMINDER] done`) while returning HTTP `201` immediately.

---

## Technologies Used

| Layer | Stack |
|---|---|
| **Frontend** | React 18, Vite 6, React Router DOM 6, Axios, Context API, CSS3 |
| **Backend** | Node.js, Express 4, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv` |
| **Database** | MongoDB 8.2, Mongoose 8 |
| **Caching & Events** | `node-cache`, Node.js `EventEmitter` |

---

## Folder Structure

```text
AWDF/
├── frontend/
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── Icons.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyAppointmentsPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── config/
│   │   ├── cache.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   └── doctorController.js
│   ├── events/
│   │   └── appointmentEvents.js
│   ├── listeners/
│   │   └── reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── scripts/
│   │   └── seedDoctors.js
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   └── server.js
│
├── .env.example
├── .gitignore
└── README.md
```

---

## Setup & Run Commands

### 1. MongoDB Configuration
Ensure MongoDB is running locally on `127.0.0.1:27017` (or configure a MongoDB Atlas URI in `backend/.env`). The application automatically initializes three Mongoose collections (`users`, `doctors`, `appointments`) and creates indexes on startup.

### 2. Environment Variables

Copy the example environment files and replace placeholder values before running:

- **Root reference**: `.env.example`
- **Backend (`backend/.env`)**:
  ```env
  PORT=5000
  MONGO_URI=mongodb://127.0.0.1:27017/medislot
  JWT_SECRET=your_secret_key
  ```
- **Frontend (`frontend/.env`)**:
  ```env
  VITE_API_URL=http://localhost:5000/api/v1
  ```

### 3. Backend Setup & Run
```bash
cd backend
npm install
cp .env.example .env
npm run seed       # Seeds 4 sample doctors (1 unavailable) + demo patient & doctor accounts
npm start          # Starts Express API on http://localhost:5000/api/v1
```

**Seeded Demo Accounts**:
- **Patient**: `patient@medislot.com` / `patient123`
- **Doctor**: `doctor@medislot.com` / `doctor123`

### 4. Frontend Setup & Run
```bash
cd frontend
npm install
cp .env.example .env
npm run dev        # Starts Vite dev server on http://localhost:5173
npm run build      # Builds production bundle into frontend/dist
```

---

## API Endpoints

Base URL: `http://localhost:5000/api/v1`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `GET` | `/health` | Public | API health check |
| `POST` | `/auth/register` | Public | Register new patient (forces `patient` role) |
| `POST` | `/auth/login` | Public | Authenticate user and return 1-hour JWT |
| `GET` | `/doctors` | Public | List clinic doctors (`node-cache` 60s TTL, `X-Cache` header) |
| `PATCH` | `/doctors/:id` | Doctor / Admin | Update doctor availability & invalidate `doctors:all` cache |
| `POST` | `/appointments` | Authenticated | Book appointment (server fee, UTC midnight date, atomic slot lock) |
| `GET` | `/appointments/slots` | Authenticated | Query booked slots (`?doctorId=...&date=YYYY-MM-DD`) |
| `GET` | `/appointments/my` | Authenticated | Get logged-in patient's appointments sorted newest first |
| `GET` | `/appointments` | Doctor / Admin | Get all clinic appointments for Doctor Panel |
| `PATCH` | `/appointments/:id/cancel` | Owner | Cancel a `booked` appointment |
| `PATCH` | `/appointments/:id/status` | Doctor / Admin | Advance status (`booked → checked-in → in-consultation → completed`) |

---

## Richardson Maturity Model (RMM) Analysis

**API Maturity Level: Level 2 (HTTP Verbs + Resource URIs + Semantic Status Codes)**

- **Level 0 → Level 1 (Resources)**: Endpoints expose plural noun-based resource URIs (`/auth`, `/doctors`, `/appointments`, `/appointments/:id/cancel`, `/appointments/:id/status`) rather than a single RPC endpoint.
- **Level 1 → Level 2 (HTTP Verbs & Status Codes)**: Operations map semantically to HTTP methods (`GET` for safe reads, `POST` for creation, `PATCH` for partial state transitions like availability, cancellation, and consultation status) and return accurate HTTP status codes (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict` on double-booking).
- **Why not Level 3 (HATEOAS)**: Responses return clean JSON payloads without hypermedia `_links` navigation metadata, placing this API firmly at **Level 2**.

---

## Frontend Bundle-Size Comparison (Vite Production Build)

Measured from `npm run build` (`vite v6.4.6`, `101 modules transformed`, built in `1.27 s`):

| Output Chunk | Asset Path | Raw Size | Gzipped Size | Loading Strategy |
|---|---|---|---|---|
| **Main App JS** | `dist/assets/index-iG2gH-LM.js` | `258.69 kB` | `85.33 kB` | Loaded upfront on initial visit |
| **Doctor Panel JS** | `dist/assets/DoctorPanel-CejSf54v.js` | `8.15 kB` | `2.51 kB` | Code-split via `React.lazy` & `Suspense` (deferred for patients) |
| **Stylesheet CSS** | `dist/assets/index-CmeNHOnQ.css` | `20.91 kB` | `4.57 kB` | Loaded upfront |
| **HTML Entry** | `dist/index.html` | `0.77 kB` | `0.43 kB` | Entry document |
| **Initial Patient Download** | Entry + Main JS + CSS | **`280.37 kB`** | **`90.33 kB`** | Excludes `8.15 kB` (`2.51 kB` gzip) Doctor Panel chunk |
| **Total Build Output** | All 4 emitted assets | **`288.52 kB`** | **`92.84 kB`** | Full application across all routes |

---

## Cache `MISS` / `HIT` Measurement (`GET /api/v1/doctors`)

Measured sequentially against the running Express + MongoDB backend (`node server.js`) with `node-cache` (`stdTTL: 60`, key `doctors:all`):

| Request # | Cache State (`X-Cache` Header) | HTTP Status | Measured Response Time | Data Source |
|---|---|---|---|---|
| Request 1 | `MISS` | `200` | `78.68 ms` | MongoDB (`Doctor.find()`) + cache populate |
| Request 2 | `HIT` | `200` | `5.92 ms` | In-memory `node-cache` |
| Request 3 | `HIT` | `200` | `3.10 ms` | In-memory `node-cache` |

Caching reduces repeated doctor-directory read latency from **78.68 ms** (`MISS`) to **3.10–5.92 ms** (`HIT`) — an observed **~92.5% to ~96.1% reduction** in endpoint response time — while `PATCH /api/v1/doctors/:id` immediately deletes `doctors:all` so stale availability is never served after an update.

---

## Scaling Analysis for Three Backend Instances

When scaling MediSlot horizontally from 1 Node.js process to **3 backend instances** behind a load balancer (e.g., NGINX or AWS ALB):

1. **Authentication (Stateless — Ready)**:
   - JWT tokens signed with a shared `JWT_SECRET` validate identically on all 3 instances without sticky sessions or shared session stores.
2. **Atomic Slot Locking (Database-Backed — Ready)**:
   - Double-booking prevention relies on MongoDB's partial unique index `{ doctorId: 1, date: 1, timeSlot: 1 }` across active statuses. Even if two simultaneous requests land on Instance A and Instance B, MongoDB serializes the index write and returns `E11000` (`HTTP 409`) to the losing request.
3. **In-Memory Caching (`node-cache` — Needs Shared Cache)**:
   - Currently `node-cache` lives in each process's RAM. If a doctor updates availability via `PATCH /doctors/:id` on Instance 1, only Instance 1's `doctors:all` cache is invalidated; Instances 2 and 3 can continue serving stale availability for up to 60 seconds until their local TTL expires.
   - **Recommended fix for 3+ instances**: Replace `node-cache` with a centralized **Redis** cache (`DEL doctors:all` on update) or broadcast cache invalidation via Redis Pub/Sub.
4. **Event-Driven Reminders (`EventEmitter` — In-Process)**:
   - `appointmentEvents` runs inside the Node process that handled `POST /appointments`, so only that single instance executes `[REMINDER] start` → 2s timer → `[REMINDER] done` (no duplicate reminders across instances). However, if that instance crashes or restarts during the 2-second window, the pending `setTimeout` is lost; for production reliability at scale, replace `EventEmitter` + `setTimeout` with a persistent job queue (e.g., BullMQ on Redis).
