# MediSlot – Clinic Appointment Booking System

**ITUE301 Advanced Web Development Frameworks – Open-Book Practical Examination, Set B**
Roll number: **24IT097** · Repository: `itue301-exam-24it097-set-b`

MediSlot replaces the clinic's phone-and-register system. Patients book and track appointments, the server prevents two patients getting the same doctor and slot, doctors move patients through the visit, and the doctor list is served from an in-memory cache.

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite 5, React Router 6, Context API (global auth), `fetch` |
| Backend | Node.js + Express 4, `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `events` |
| Database | MongoDB with Mongoose 8 |

---

## 1. Folder structure

```
itue301-exam-24it097-set-b/
├── backend/
│   ├── server.js                  # entry point: loads .env, connects DB, registers listener, starts server
│   ├── app.js                     # express app: middleware pipeline + routes
│   ├── config/db.js               # mongoose.connect(MONGO_URI)
│   ├── models/                    # User.js, Doctor.js, Appointment.js (schema validation + indexes)
│   ├── middleware/                # requestLogger, authGuard, authorize, validateAppointment, notFound, errorHandler
│   ├── controllers/               # authController, doctorController, appointmentController
│   ├── routes/                    # authRoutes, doctorRoutes, appointmentRoutes
│   ├── events/appointmentEvents.js    # custom EventEmitter (single shared instance)
│   ├── listeners/reminderListener.js  # 2-second simulated SMS reminder
│   ├── utils/                     # constants, fee rule, date helpers, cache, asyncHandler
│   ├── scripts/seed.js            # seeds 5 doctors (1 unavailable) + demo users
│   ├── scripts/measure-cache.js   # measures 3 MISS + 3 HIT for GET /doctors
│   ├── postman/MediSlot.postman_collection.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.jsx                # routes + React.lazy(DoctorPanel) + Suspense
│   │   ├── context/AuthContext.jsx    # { user, token, role } + login() / logout()
│   │   ├── components/            # AppointmentCard, NavBar, ProtectedRoute
│   │   ├── pages/                 # LoginPage, BookAppointmentPage, MyAppointmentsPage, DoctorPanel
│   │   ├── api/client.js          # fetch wrapper, base URL from VITE_API_URL
│   │   └── utils/helpers.js       # time slots, fee rule, DD/MM/YYYY formatter
│   └── .env.example
└── README.md
```

---

## 2. MongoDB setup

Use **either** a local MongoDB **or** MongoDB Atlas.

**Local (Windows/macOS/Linux)**
1. Install **MongoDB Community Server** (it installs MongoDB as a service on Windows) and **MongoDB Compass**.
2. Make sure the service is running (Compass → connect to `mongodb://127.0.0.1:27017`).
3. Use `MONGO_URI=mongodb://127.0.0.1:27017/medislot` in `backend/.env`.

**Atlas**
1. Create a free cluster → Database Access (create a user) → Network Access (allow your IP).
2. Copy the connection string and put it in `backend/.env`, for example
   `MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/medislot`.

Mongoose creates the collections `users`, `doctors` and `appointments` (models `User`, `Doctor`, `Appointment`) on first write.

---

## 3. Run the backend

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env   -> then edit the values
npm run seed                # creates doctors + demo accounts
npm start                   # same as: node server.js
```

API base URL: `http://localhost:5000/api/v1` (health check: `GET /api/v1/health`).

`.env` keys: `PORT`, `MONGO_URI`, `JWT_SECRET` (+ optional `CLIENT_URL`). The real `.env` is git-ignored; only `.env.example` is committed.

**Demo accounts created by the seed script**

| Role | Email | Password |
|---|---|---|
| Patient | patient@medislot.com | Patient@123 |
| Doctor | doctor@medislot.com | Doctor@123 |
| Admin | admin@medislot.com | Admin@123 |

The doctor account is created with `role: 'doctor'` directly in MongoDB by the seed script. `POST /auth/register` always creates a **patient** and ignores any `role` the client sends.

## 4. Run the frontend

```bash
cd frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev                 # http://localhost:5173
```

`frontend/.env` → `VITE_API_URL=http://localhost:5000/api/v1`

Production build: `npm run build` (output in `frontend/dist`).

---

## 5. REST API (all under `/api/v1`)

| Method | Endpoint | Access | Middleware chain | Purpose |
|---|---|---|---|---|
| POST | `/auth/register` | Public | – | Register a patient (bcrypt hash, role always `patient`) |
| POST | `/auth/login` | Public | – | Verify password, issue JWT `{ id, role }` (expires in 1h) |
| GET | `/doctors` | Public | – | List doctors with fees (node-cache, 60 s TTL, `X-Cache` header) |
| PATCH | `/doctors/:id` | Doctor | authGuard → authorize('doctor') | Toggle `isAvailable`, invalidates cache |
| POST | `/appointments` | Patient | authGuard → authorize('patient') → validateAppointment | Book an appointment |
| GET | `/appointments/my` | Patient | authGuard → authorize('patient') | Logged-in patient's appointments, newest first |
| PATCH | `/appointments/:id/cancel` | Owner | authGuard (+ owner check → 403) | Cancel own `booked` appointment |
| PATCH | `/appointments/:id/status` | Doctor | authGuard → authorize('doctor') | Move to the next status only |
| GET | `/appointments` | Doctor/Admin | authGuard → authorize('doctor','admin') | All appointments (used by Doctor Panel) |

Global pipeline (in order): `requestLogger` → `cors` → `express.json` → routes → `notFound` (404) → `errorHandler` (registered last). Every error is `{ "success": false, "message": "..." }` with no stack trace.

**Business rules implemented on the server**
- Fee = doctor's `consultationFee`, or 80 % for a `video` visit (rounded). Any `fee` sent by the client is ignored.
- Date is stored at **midnight UTC** so two bookings for the same day compare equal.
- Slot clash: `Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } })` → **409**.
- Unknown or unavailable doctor → **400**. `appointmentNo` = `MS` + timestamp + 3 random digits.
- Cancel only when status is `booked` (else 400); a cancelled slot can be booked again.
- Status moves forward one step only: `booked → checked-in → in-consultation → completed` (backward or skipped → 400).

**Database error mapping (errorHandler)**

| Error | HTTP | Example response |
|---|---|---|
| Mongoose `ValidationError` | 400 | `{ "success": false, "message": "Validation failed", "errors": ["Phone must be exactly 10 digits"] }` |
| Duplicate key `11000` | 409 | `{ "success": false, "message": "Email already registered" }` |
| `CastError` (bad ObjectId) | 400 | `{ "success": false, "message": "Invalid id: \"not-an-id\"" }` |

A Postman collection with every request (201, 409, 400, 401, 403, 404 cases) is in `backend/postman/`. Import it and run the requests from top to bottom; tokens and ids are saved automatically.

### Richardson Maturity Model: Level 2
The API exposes separate **resources** (`/doctors`, `/appointments`, `/auth`) and uses the right **HTTP verbs** (GET reads, POST creates, PATCH partially updates) with meaningful **status codes** (200, 201, 400, 401, 403, 404, 409, 500). It is not Level 3 because responses do not include hypermedia (HATEOAS) links to the next possible actions.

---

## 6. Task 2: Lazy loading – bundle-size evidence

`DoctorPanel` is loaded with `React.lazy(() => import('./pages/DoctorPanel.jsx'))` inside `<Suspense fallback="Loading doctor tools...">`. `ProtectedRoute role="doctor"` runs **before** Suspense, so a patient opening `/doctor` is redirected to `/my-appointments` and the chunk is never downloaded.

Results of `npm run build` (Vite 5.4):

| Build | Main JS bundle (`index-*.js`) | gzip | Separate DoctorPanel chunk |
|---|---|---|---|
| Before lazy loading (normal `import DoctorPanel`) | 181.19 kB | 58.30 kB | – (inside main bundle) |
| After lazy loading (`React.lazy` + `Suspense`) | 178.58 kB | 58.01 kB | `DoctorPanel-*.js` 3.84 kB (gzip 1.38 kB) |

The main bundle shrinks by the size of the panel (about 2.6 kB) and the panel code is downloaded only when a doctor opens `/doctor`. The saving grows as the panel gets more features. Most of the main bundle is React, ReactDOM and React Router.

*Report screenshots:* build output showing `DoctorPanel-*.js`; DevTools → Network → **Slow 3G** → log in as doctor → the `DoctorPanel-*.js` request appears only when `/doctor` opens (use `npm run build && npm run preview` to see the real chunk name).

---

## 7. Task 5: Caching, events and scaling

### (a) node-cache
`GET /doctors` checks the key `doctors:all`. If present → `X-Cache: HIT` (no DB query). If not → query MongoDB, store the result for 60 s, `X-Cache: MISS`. `PATCH /doctors/:id` calls `cache.del('doctors:all')`, so the next GET is a MISS and shows the new availability.

### (b) Response-time evidence (GET /api/v1/doctors)

Measured in Postman (or with `npm run measure:cache`, which prints this table ready to paste):

| Request | X-Cache | Time (ms) |
|---|---|---|
| MISS 1 | MISS | _fill in_ |
| MISS 2 | MISS | _fill in_ |
| MISS 3 | MISS | _fill in_ |
| HIT 1 | HIT | _fill in_ |
| HIT 2 | HIT | _fill in_ |
| HIT 3 | HIT | _fill in_ |
| **Average MISS** | | _fill in_ |
| **Average HIT** | | _fill in_ |

**Interpretation:** HIT responses are faster because the doctor list is read from process memory instead of making a network round-trip to MongoDB and serialising the query result, so repeated morning-rush requests do not load the database.

### (c) Event-driven background work
`events/appointmentEvents.js` exports one shared instance of `class AppointmentEvents extends EventEmitter`. After an appointment is saved, the controller emits `appointment-booked` with `{ appointmentNo, doctorName, date, timeSlot }` and immediately returns 201. `listeners/reminderListener.js` (registered once in `server.js`) logs `[REMINDER] start`, waits 2 seconds (simulated SMS gateway) and logs `[REMINDER] done`. Errors in the listener are caught and logged, so they never crash the server.

Expected console order (the POST is logged about 2 s before `done`):

```
2026-12-08T08:15:55.511Z [REMINDER] start -> MS1796717755510121 | Dr. Ananya Mehta | 09/12/2026 10:00
2026-12-08T08:15:55.512Z [POST] [/api/v1/appointments] [201] [2.83 ms]
2026-12-08T08:15:57.513Z [REMINDER] done  -> SMS reminder sent for MS1796717755510121
```

### (d) Scaling analysis (3 instances behind a load balancer)
1. **node-cache** is per-process: after a doctor toggles availability on instance A, instances B and C keep serving the stale list for up to 60 s. Fix: a shared cache such as **Redis**, so one `DEL` invalidates it for everyone.
2. **In-process EventEmitter** events stay on the instance that emitted them and are lost if it crashes before the SMS is sent. Fix: a durable message queue (**RabbitMQ / BullMQ on Redis / Kafka**) with separate worker processes.
3. **Slot-clash check** is "read then write". Two instances can both read "no clash" at the same moment and both insert, so the slot is double-booked. Fix: let MongoDB enforce it atomically with a **unique partial index** on `{ doctorId, date, timeSlot }` for non-cancelled appointments (or a transaction/distributed lock), and return 409 on the duplicate-key error.
4. Moving cache, events and locking out of the process makes each API instance **stateless**: any instance can serve any request, so instances can be added or removed freely behind the load balancer.

---

## 8. Frontend checklist (Task 1 and 2)
- Pages: `LoginPage` (login + patient registration), `BookAppointmentPage`, `MyAppointmentsPage`, lazy `DoctorPanel`.
- Components: `AppointmentCard` (presentational, 7 values + `onCancel`, colour-map status pill, VIDEO tag, Cancel only when `booked`, date as DD/MM/YYYY), `NavBar` (uses `Link`), `ProtectedRoute` (no token → `/`, wrong role → `/my-appointments`).
- `AuthContext` holds `{ user, token, role }` plus `login()` and `logout()` (session kept in localStorage; an expired token is dropped on reload).
- Booking form: controlled inputs; **Payable fee** derived during render from the selected doctor and visit type; shows the returned `appointmentNo` or the server error (e.g. 409 slot taken).
- My Appointments: `useEffect` + `fetch` with `Authorization: Bearer <token>`; `appointments` / `loading` / `error` states; "Unable to load your appointments. Please try again." on failure; 401 → `logout()` and redirect to `/`; status and visit-type filters combine on the fetched array; Cancel updates that item from the PATCH response (no re-fetch).

## 9. Report screenshots (`24IT097_SetB_Report.pdf`)
1. My Appointments with status badges and both filters.
2. Postman `POST /api/v1/appointments` → 201.
3. Postman same slot again → 409.
4. `npm run build` output with the separate DoctorPanel chunk + Network tab (Slow 3G).
5. Postman headers `X-Cache: MISS` then `HIT`.
6. Backend console: POST log line before `[REMINDER] done`.
7. MongoDB Compass showing a saved Appointment document.
