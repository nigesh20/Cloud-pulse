# CloudPulse — GPU & Cloud Instance Cost/Quota Tracker

## 1. Project Name & Description

**CloudPulse** is a full-stack MERN (MongoDB, Express.js, React, Node.js) application built to help cloud and ML engineers track active GPU/CPU compute instances, control `running` / `stopped` states, filter workloads by region or status, and monitor real-time hourly, daily (24h), and monthly (30d) cost projections.

---

## 2. Features & Functionality

- **Instance Lifecycle Management:** Register new GPU/CPU instances (`NVIDIA A100`, `NVIDIA H100`, `NVIDIA L40S`, `NVIDIA T4`, `CPU-Only`), edit configurations, and toggle `running` ↔ `stopped` states with one click.
- **Live Cost & Quota Aggregation:** Server-side MongoDB `$match` + `$group` aggregation pipeline computes total instances, active/stopped counts, live hourly burn rate (`$/hr`), projected 24-hour cost, and projected 30-day cost—safely returning zeros on an empty collection.
- **Multi-Dimensional Filtering & Sorting:** Filter instances by status (`All`, `Running`, `Stopped`), cloud region (`ap-south-1`, `us-east-1`, `eu-central-1`, `ap-southeast-1`), keyword search (name, GPU type, or tags), and sort order (`newest`, `rate_asc`, `rate_desc`).
- **Dual-Layer Validation & Centralized Error Handling:** Client-side form validation paired with Mongoose schema validation and centralized Express error middleware returning uniform `{ success: false, message, errors }` responses for `ValidationError` (`400`), `CastError` (`400`), and unexpected errors (`500`).
- **Developer-Focused UX:** Responsive dark/light theme toggle, loading skeletons, informative empty states, inline delete confirmation, and dismissible API connectivity error banners.

---

## 3. Technologies Used

- **Frontend:** React 18, Vite 5, Lucide React Icons, CSS Custom Properties (Dark/Light theming)
- **Backend:** Node.js, Express.js 4, Mongoose 8, CORS, dotenv
- **Database:** MongoDB (with compound index `{ status: 1, region: 1 }` and aggregation pipeline)
- **Testing:** Jest, Supertest, `mongodb-memory-server` (isolated in-memory fallback when `MONGO_URI_TEST` is not set)

---

## 4. Application Architecture

### Directory Structure

```text
Cloud-pulse/
├── .gitignore
├── README.md
├── docs/
│   └── screenshots/
│       ├── dashboard-dark.jpg
│       ├── dashboard-empty.jpg
│       ├── register-modal.jpg
│       └── register.png
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── instanceController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorHandler.js
│   │   └── validateRequest.js
│   ├── models/
│   │   ├── Instance.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── instanceRoutes.js
│   └── tests/
│       └── instance.test.js
└── client/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── api/
        │   └── instanceApi.js
        ├── components/
        │   ├── Antigravity.css
        │   ├── Antigravity.jsx
        │   ├── FilterBar.jsx
        │   ├── InstanceCard.jsx
        │   ├── InstanceForm.jsx
        │   └── StatsBar.jsx
        ├── context/
        │   └── AuthContext.jsx
        ├── hooks/
        │   └── useInstances.js
        └── pages/
            ├── Dashboard.jsx
            ├── Login.jsx
            └── Register.jsx
```

### Request & Data Flow

1. **Client State (`useInstances.js`):** Debounces filter changes (`150ms`) and dispatches parallel requests via `instanceApi.js` to `GET /api/instances` and `GET /api/instances/summary`.
2. **API Routing & Validation (`instanceRoutes.js` & `validateRequest.js`):** Express routes `/api/instances/summary` before `/:id` to prevent route collision, and sanitizes `POST` / `PATCH` payloads (e.g., normalizing comma-separated `tags` and numeric `hourlyRate`).
3. **Controller & Database (`instanceController.js` & `Instance.js`):** Executes indexed Mongoose queries (`{ status: 1, region: 1 }`) and MongoDB `aggregate()` pipelines (`$match` + `$group`), returning standardized JSON payloads.
4. **Error Normalization (`errorHandler.js`):** Catches Mongoose `ValidationError` and `CastError` and serializes them into `{ success: false, message, errors }` with HTTP `400`.

---

## 5. Setup & Installation Instructions

### Prerequisites

- Node.js `v18+` (tested on `v22.21.0`)
- npm `v9+`
- MongoDB instance (local `mongod` or MongoDB Atlas URI)

### 1. Clone & Install Dependencies

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Configure Environment Variables

Create `server/.env` from `server/.env.example`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/cloudpulse
MONGO_URI_TEST=mongodb://127.0.0.1:27017/cloudpulse_test
CLIENT_URL=http://localhost:5173
JWT_SECRET=your_jwt_secret_here
JWT_EXPIRES_IN=7d
```

### 3. Authentication & Demo Credentials

CloudPulse uses JWT Bearer authentication across all `/api/instances` endpoints:

- **Register:** `POST /api/auth/register` (`{ name, email, password }`)
- **Login:** `POST /api/auth/login` (`{ email, password }`)
- **One-Click Demo Login:** `POST /api/auth/demo` (creates/logs into the seeded demo account and populates sample GPU instances if empty)
  - **Email:** `demo@cloudpulse.dev`
  - **Password:** `DemoPassword123!`

In the React frontend, `AuthContext` stores the JWT in `localStorage`, and an Axios request interceptor in `client/src/api/instanceApi.js` attaches `Authorization: Bearer <token>` to every API call while automatically logging out on `401 Unauthorized` responses.

Create `client/.env` from `client/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 6. Instructions to Run the Application & Tests

### Run Backend API

```bash
cd server
npm run dev
```

The API server starts on `http://localhost:5000` (health check: `GET /api/health`).

### Run Frontend Dashboard

```bash
cd client
npm run dev
```

The Vite dev server starts on `http://localhost:5173`.

### Run Automated Integration Tests

```bash
cd server
npm test
```

If `MONGO_URI_TEST` is set in the environment, Jest connects to that isolated database; otherwise, it automatically spins up an isolated `mongodb-memory-server` instance.

---

## 7. Screenshots

### Authentication — Create Account
![Create Account](docs/screenshots/register.png)

### Dashboard — Empty State
![Dashboard Empty State](docs/screenshots/dashboard-empty.jpg)

### Register Compute Instance Modal
![Register Compute Instance Modal](docs/screenshots/register-modal.jpg)

### Active Dashboard — Live Cost & Quota Tracking
![CloudPulse Active Dashboard](docs/screenshots/dashboard-dark.jpg)

---

## 8. AI Development Experience

During this project, the **Code0** VS Code extension was used alongside the local terminal and browser workflow as a pair-programming assistant. Rather than blindly accepting generated code, Code0 was used to scaffold repetitive boilerplate (such as Mongoose schema definitions, Express route wiring, and React component shells) while architectural decisions, edge-case validation, MongoDB aggregation logic, and integration test assertions were verified directly against local Node.js, Jest, and Vite builds.

---

## 9. Code0 Development Log (5 Detailed Tasks)

### Task 1: Mongoose Schema, Compound Indexing & Validation Middleware
- **Task & Goal:** Design the `Instance` schema (`models/Instance.js`) with strict enums, numeric bounds (`0.01`–`100`), `{ status: 1, region: 1 }` indexing, and centralized error handling (`errorHandler.js`).
- **How Code0 Helped:** Generated the initial Mongoose schema fields, enum arrays, and boilerplate Express error-handling middleware structure.
- **What I Independently Verified & Adjusted:** Added explicit `CastError` and `entity.parse.failed` handling to `errorHandler.js` so malformed JSON and invalid ObjectIds both return `{ success: false, message, errors }` with HTTP `400`. Added `validateRequest.js` to strip unknown fields and safely parse comma-separated tags before Mongoose runs.
- **Final Outcome:** Clean, predictable validation and error responses across all API endpoints.

### Task 2: MongoDB Cost & Quota Aggregation Pipeline
- **Task & Goal:** Implement `GET /api/instances/summary` using `Instance.aggregate()` (`$match` + `$group`) to calculate active/stopped counts and hourly/24h/30d burn rates.
- **How Code0 Helped:** Drafted the initial `$group` stage with `$cond` accumulators for `running` vs `stopped` instances.
- **What I Independently Verified & Adjusted:** Verified the empty-collection edge case where MongoDB `aggregate()` returns `[]` instead of a zeroed object, and added an explicit guard returning `{ totalInstances: 0, activeCount: 0, stoppedCount: 0, activeHourlyRate: 0, projectedDailyCost: 0, projectedMonthlyCost: 0 }`. Also ensured `/summary` was registered before `/:id` in `instanceRoutes.js`.
- **Final Outcome:** Accurate, zero-safe cost projections verified by automated Supertest assertions.

### Task 3: React Dashboard, Custom Hook & Form Validation UX
- **Task & Goal:** Build the Vite + React dashboard (`useInstances.js`, `StatsBar.jsx`, `FilterBar.jsx`, `InstanceCard.jsx`, `InstanceForm.jsx`) with client/server validation, loading skeletons, and empty/error states.
- **How Code0 Helped:** Scaffolded the component hierarchy, `fetch` wrapper in `instanceApi.js`, and responsive CSS Grid layout.
- **What I Independently Verified & Adjusted:** Added `ApiError` in `instanceApi.js` to preserve the backend `errors` array so `InstanceForm.jsx` can display server-side validation messages alongside client-side checks. Replaced browser `window.confirm` with an inline two-step delete confirmation on `InstanceCard.jsx` and verified the production bundle with `vite build`.
- **Final Outcome:** Responsive dark/light dashboard that builds cleanly and handles unreachable-API states gracefully.

### Task 4: Jest & Supertest Integration Test Suite
- **Task & Goal:** Write automated integration tests in `server/tests/instance.test.js` covering instance creation, validation failures, summary aggregation, status toggling, and `CastError` handling.
- **How Code0 Helped:** Generated the initial `describe`/`it` test blocks and Supertest request skeletons.
- **What I Independently Verified & Adjusted:** Added `GET /api/instances/:id` so `GET /api/instances/invalid-id` exercises `Instance.findById` and triggers `CastError` (`400`), and configured `instance.test.js` to honor `MONGO_URI_TEST` when provided while falling back to `mongodb-memory-server` for zero-config local test execution.
- **Final Outcome:** All integration tests pass cleanly under `npm test`.

### Task 5: JWT Authentication Middleware & Multi-Tenant Scoping
- **Task & Goal:** Add JWT-based authentication (`bcryptjs` + `jsonwebtoken`), `User` model, `/api/auth/*` endpoints, `authMiddleware.js`, and user-scoped `/api/instances` queries + React `AuthContext` / Axios interceptors.
- **How Code0 Helped:** Scaffolded the `User` schema, Express auth route handlers, and React `Login` / `Register` form components.
- **What I Independently Verified & Adjusted:** Verified that `Instance.aggregate()` in `GET /api/instances/summary` does not auto-cast string IDs in `$match`, so `req.user.id` was explicitly wrapped with `new mongoose.Types.ObjectId(req.user.id)`. Verified that `authMiddleware.js` rejects missing, malformed, and expired Bearer tokens with `401`, and added integration tests confirming `401` responses on unauthenticated `/api/instances` requests and per-user data isolation.
- **Final Outcome:** Protected API routes, user-scoped cost aggregations, and automatic `401` session handling in the frontend.

---

## 10. Known Limitations & Future Improvements

- **Workspace & RBAC:** Currently isolates instances per authenticated user; adding shared team workspaces and role-based access control (RBAC) is a natural next step.
- **Simulated Billing Clock:** Cost projections (`24h` and `30d`) are computed from the instantaneous active hourly rate rather than historical state-transition logs. Tracking `startedAt`/`stoppedAt` session intervals would enable exact historical invoicing.
- **Quota Enforcement:** Currently tracks instance counts and burn rates; future versions could enforce per-region GPU quota caps and trigger webhook/Slack alerts when burn rates exceed a threshold.
