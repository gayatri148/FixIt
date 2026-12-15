# FixIt – Community Issue Reporting & Resolution Platform

## 1. Project Description

**FixIt** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) civic-tech platform that enables citizens to report public infrastructure and environmental issues—such as potholes, broken streetlights, exposed electrical wires, garbage dumping, water leakage, and open manholes—and track their resolution transparently.

Citizens can report issues **without creating an account**, optionally **anonymously**, attach photographs, pinpoint locations on an interactive map, upvote existing reports, and track complaints using a secure Reference ID and Tracking Token. Administrators have a separate JWT-authenticated dashboard featuring category-wise queues, lifecycle enforcement, priority scoring, resolution evidence uploads, and visual analytics.

---

## 2. Feature Documentation

### Citizen-Facing Features
- **Zero-Friction Reporting**: Submit issues without registration or login.
- **Anonymous Reporting Toggle**: Hides and omits personal contact data from both public and admin views while issuing a unique `referenceId` and `trackingToken`.
- **Interactive Map & Geolocation**: Pinpoint coordinates via Leaflet + OpenStreetMap, browser GPS geolocation, or Nominatim address search.
- **Geographic Duplicate Detection**: Queries MongoDB `2dsphere` geospatial index for unresolved issues in the same category/subcategory within a configurable radius (default 250m) and offers to upvote an existing report instead.
- **Public Issue Explorer**: Card-based list view and interactive map view with search, category/subcategory, status, priority, and sort filters.
- **Community Upvoting**: Server-side duplicate-vote prevention using a unique `(issue, voterHash)` index.
- **Secure Complaint Tracking**: Track status history, assigned team, and resolution evidence via `referenceId` + `trackingToken`.

### Administrative Features
- **Secure Admin Authentication**: Separate login with `bcryptjs` password hashing, JWT tokens, and role-based access control (`super_admin`, `admin`, `moderator`).
- **Live Dashboard Overview**: Consistent MongoDB-backed counts for Total, Finished (`Resolved`), Ongoing (`Assigned`, `In Progress`), Unfinished (`Reported`, `Verified`), Rejected, and Overdue issues.
- **Category-Wise Issue Management**: Dedicated category cards and per-category management queues with subcategory, status, priority, overdue, search, sort, and pagination controls.
- **Enforced Issue Lifecycle**: Backend-validated state machine (`Reported → Verified → Assigned → In Progress → Resolved`, or `Rejected` with reason).
- **Transparent Priority Scoring**: Calculated from severity, community upvotes, issue age, and overdue status, with manual admin override support.
- **Resolution Evidence**: Upload completion photos and notes when resolving issues.
- **Extensible Classifications**: Add categories and subcategories dynamically from the Admin Portal without code changes.
- **Analytics Dashboard**: Recharts visualizations for category distribution, resolved vs. pending breakdown, monthly trends, average resolution time, top affected localities, and high-priority unresolved issues.

---

## 3. Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router, TanStack Query, Axios, Leaflet (`react-leaflet`), Recharts, Lucide Icons.
- **Backend**: Node.js, Express.js, Mongoose, MongoDB Atlas / MongoDB, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Cloudinary (with local `/uploads` fallback), Helmet, `express-rate-limit`.
- **Testing**: Vitest, Supertest, `mongodb-memory-server`, Postman.

---

## 4. Architecture Diagram

```mermaid
flowchart LR
    Citizen["Citizen Browser (React + Vite + Leaflet)"] -->|HTTPS / REST| API["Express.js API"]
    Admin["Admin Portal (React + Recharts)"] -->|JWT Bearer / Cookie| API

    subgraph Backend ["Modular Monolith (Node.js / Express)"]
        API --> Auth["Auth & RBAC Middleware"]
        API --> Val["Zod Validators & Rate Limiter"]
        Val --> Services["Business Services (Issue, Priority, Duplicate, Analytics)"]
        Services --> Upload["Upload Service (Cloudinary / Local)"]
    end

    Services -->|Mongoose + 2dsphere| DB[("MongoDB")]
```

---

## 5. Database Schema Overview

- **`users`**: Admin accounts (`name`, `email`, `password` hashed with bcrypt, `role`, `department`, `isActive`).
- **`categories`**: Extensible categories (`name`, `slug`, `icon`, `color`, `defaultSeverity`, embedded `subcategories[]`).
- **`issues`**: Core complaint records (`referenceId`, `trackingTokenHash`, `title`, `description`, `category`, `subcategory`, `status`, `severity`, `priority`, `priorityScore`, GeoJSON `location` with `2dsphere` index, `address`, `images`, `resolutionEvidence`, `isAnonymous`, `reporter`, `upvotes`, `assignedTo`, `dueAt`).
- **`votes`**: Community upvotes (`issue`, `voterHash`) with unique compound index `{ issue: 1, voterHash: 1 }`.
- **`activities`**: Chronological audit timeline (`issue`, `action`, `fromStatus`, `toStatus`, `message`, `performedBy`, `actorLabel`).

---

## 6. API Documentation

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check |
| `GET` | `/api/categories` | Public | List active categories & subcategories |
| `GET` | `/api/issues/stats` | Public | Homepage summary counts |
| `GET` | `/api/issues` | Public | List/filter/paginate public issues |
| `POST` | `/api/issues/check-duplicates` | Public | Geospatial duplicate detection |
| `POST` | `/api/issues` | Public | Submit new issue (multipart/form-data) |
| `GET` | `/api/issues/:id` | Public | Get issue details & activity timeline |
| `POST` | `/api/issues/:id/upvote` | Public | Upvote an issue (1 per voter) |
| `POST` | `/api/issues/track` | Public | Track complaint by `referenceId` + `trackingToken` |
| `POST` | `/api/auth/login` | Public | Admin login |
| `GET` | `/api/auth/me` | Admin | Get current admin profile |
| `GET` | `/api/categories/stats` | Admin | Category-wise issue counts |
| `POST` | `/api/categories` | Admin | Create new category |
| `POST` | `/api/categories/:id/subcategories` | Admin | Add subcategory |
| `GET` | `/api/admin/overview` | Admin | Dashboard status overview counts |
| `GET` | `/api/admin/analytics` | Admin | Trends, distributions, KPIs |
| `GET` | `/api/admin/issues` | Admin | Admin filtered issue queue |
| `PATCH` | `/api/admin/issues/:id/status` | Admin | Transition issue status |
| `PATCH` | `/api/admin/issues/:id/assign` | Admin | Assign team/officer |
| `PATCH` | `/api/admin/issues/:id/priority` | Admin | Override issue priority |
| `POST` | `/api/admin/issues/:id/notes` | Admin | Add progress note |
| `POST` | `/api/admin/issues/:id/resolution-evidence` | Admin | Upload resolution photos & resolve |

---

## 7. Installation & Setup Instructions

### Prerequisites
- Node.js >= 20
- MongoDB Atlas URI or local MongoDB instance

### Clone & Install
```bash
git clone <repository-url>
cd frigge

cd backend
npm install

cd ../frontend
npm install
```

---

## 8. Environment Variable Examples

Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`:

```env
# backend/.env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/fixit
# Set a unique secret of at least 32 characters before starting the backend.
JWT_SECRET=
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
SEED_ADMIN_EMAIL=
SEED_ADMIN_PASSWORD=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
DUPLICATE_RADIUS_METERS=250
```

Generate a JWT secret, for example, with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and set the result as `JWT_SECRET`. The backend refuses to start in non-test environments when the secret is missing, shorter than 32 characters, or a known placeholder. The seed command requires `SEED_ADMIN_EMAIL` and a unique `SEED_ADMIN_PASSWORD` of at least 12 characters; it does not create an administrator with default credentials.

```env
# frontend/.env
VITE_API_URL=http://localhost:5000/api
VITE_MEDIA_URL=http://localhost:5000
```

---

## 9. Running Frontend and Backend

### Seed Initial Categories, Admin Account, and Sample Issues
Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `backend/.env` before running the seed command. Use a unique password with at least 12 characters; the seeder has no default administrator credentials and never logs the password.

```env
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=replace-with-a-unique-password-of-at-least-12-characters
```

```bash
cd backend
npm run seed
```

### Start Backend
```bash
cd backend
npm run dev
```

### Start Frontend
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 10. Screenshots & Demonstration Links

- Citizen Home & Live Stats: `http://localhost:5173/`
- Issue Reporting Form (Map + Duplicate Detection): `http://localhost:5173/report`
- Public Issue Explorer & Map: `http://localhost:5173/issues`
- Secure Complaint Tracker: `http://localhost:5173/track`
- Admin Dashboard & Analytics: `http://localhost:5173/admin`

---

## 11. Testing Instructions

### Automated Integration Tests (Vitest + Supertest + MongoDB Memory Server)
```bash
cd backend
npm test
```

### Postman Collection
Import `backend/postman/FixIt.postman_collection.json` into Postman to test citizen reporting, duplicate checks, upvoting, tracking, and admin workflows.

---

## 12. Known Limitations

- **Reverse Geocoding / Search**: Location search relies on OpenStreetMap's public Nominatim endpoint, which has rate limits under heavy traffic.
- **Voter Fingerprinting**: Without mandatory citizen login, duplicate upvote prevention relies on a client-stored voter token combined with IP/User-Agent hashing; clearing browser storage or switching devices allows a separate vote.
- **Local Image Fallback**: When Cloudinary credentials are omitted, uploaded images are stored on the local filesystem (`backend/uploads/`), which is not suitable for ephemeral multi-instance cloud hosting without configuring Cloudinary.

---

## 13. AI-Assisted Development Experience

1. **Modular Backend Architecture & Data Modeling**: Used AI assistance to structure the Express/Mongoose separation (models, Zod validators, services, controllers, routes) and design the `Issue` `2dsphere` geospatial index and `Vote` unique compound index. Independently verified by inspecting schema indexes and running Supertest integration tests against `mongodb-memory-server`.
2. **Enforced Status State Machine & Priority Scoring**: Collaborated on `ALLOWED_STATUS_TRANSITIONS` and the multi-factor priority scoring formula (severity, upvotes, age, overdue bonus). Verified by writing unit/integration assertions that reject invalid jumps (e.g., `Reported → Resolved`) and confirm automatic priority escalation.
3. **Interactive Citizen Reporting & Duplicate Detection UI**: Built the multi-section React reporting form with Leaflet map pin selection, browser geolocation, and pre-submit duplicate checking. Verified the production bundle with `vite build` and validated API payload compatibility with Multer `multipart/form-data`.
4. **Admin Category-Wise Dashboard & Recharts Analytics**: Implemented the separate admin portal with category-grouped queues, resolution evidence uploads, and aggregation pipelines for monthly trends and resolution times. Verified aggregation outputs and role-based access restrictions (`401`/`403`) in the automated test suite.
