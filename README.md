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
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   └── instanceController.js
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   └── validateRequest.js
│   ├── models/
│   │   └── Instance.js
│   ├── routes/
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
        │   ├── FilterBar.jsx
        │   ├── InstanceCard.jsx
        │   ├── InstanceForm.jsx
        │   └── StatsBar.jsx
        ├── hooks/
        │   └── useInstances.js
        └── pages/
            └── Dashboard.jsx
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
```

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

## 7. Screenshots / Demo Placeholder

> **[PLACEHOLDER — Replace with your actual screenshots or GIF before submission]**
>
> - `docs/screenshots/dashboard-dark.png` — Main CloudPulse Dashboard (StatsBar + Instance Grid in Dark Mode)
> - `docs/screenshots/register-modal.png` — Register Instance Modal with Validation
> - `docs/screenshots/demo.gif` — End-to-end walkthrough: creating an instance, toggling `running`/`stopped`, and filtering by region

---

## 8. AI Development Experience

During this project, the **Code0** VS Code extension was used alongside the local terminal and browser workflow as a pair-programming assistant. Rather than blindly accepting generated code, Code0 was used to scaffold repetitive boilerplate (such as Mongoose schema definitions, Express route wiring, and React component shells) while architectural decisions, edge-case validation, MongoDB aggregation logic, and integration test assertions were verified directly against local Node.js, Jest, and Vite builds.

---

## 9. Code0 Development Log (4 Detailed Tasks)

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

---

## 10. Known Limitations & Future Improvements

- **Single-Tenant Mode:** Currently operates without user authentication or JWT-based multi-tenancy; adding user/team workspaces and RBAC is a natural next step.
- **Simulated Billing Clock:** Cost projections (`24h` and `30d`) are computed from the instantaneous active hourly rate rather than historical state-transition logs. Tracking `startedAt`/`stoppedAt` session intervals would enable exact historical invoicing.
- **Quota Enforcement:** Currently tracks instance counts and burn rates; future versions could enforce per-region GPU quota caps and trigger webhook/Slack alerts when burn rates exceed a threshold.
