# FixIt – Community Issue Reporting & Resolution Platform

## 1. Project Name & Description

**FixIt** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) civic-technology platform that enables citizens to report public infrastructure and environmental issues—such as potholes, broken streetlights, exposed electrical wires, garbage dumping, water leakage, and open manholes—and transparently track their resolution.

Citizens can submit complaints **without creating an account**, optionally **anonymously**, attach compressed photographs, pinpoint locations on an interactive map, upvote existing nearby reports, and track progress using a unique Reference ID, Tracking Token, and QR receipt. Administrators have a dedicated JWT-authenticated portal featuring category-wise queues, Kanban/table views, SLA countdowns, enforced status workflows, resolution evidence uploads, and visual analytics.

---

## 2. Features & Functionality

### Citizen-Facing Features
- **Zero-Login, 4-Step Guided Reporting Wizard**: Step-by-step flow (`Category` → `Details & Photos` → `Pin Location` → `Privacy & Submit`) with real-time validation.
- **Anonymous Reporting Toggle**: Omits and hides personal contact details from both public and admin views while issuing a unique `referenceId` and `trackingToken`.
- **Drag-and-Drop Photo Upload & Compression**: Compresses uploaded JPEG/PNG/WEBP images client-side before submission; supports up to 5 photos per report.
- **Interactive Map, GPS & Reverse Geocoding**: Pinpoint locations via Leaflet + OpenStreetMap, browser geolocation, or address search, with automatic `Street` and `Locality` auto-fill.
- **Geographic Duplicate Detection**: Queries MongoDB `2dsphere` geospatial index for unresolved issues in the same category/subcategory within a configurable radius (default 250m) and allows citizens to upvote an existing report instead.
- **Public Issue Explorer & Clustered Map**: Card-based list view and clustered Leaflet map view (`leaflet.markercluster`) with color-coded category pins, slide-over preview drawer, `"Near Me"` distance filter (`1 km`, `5 km`, `10 km`), and search/category/status/priority filters.
- **Community Upvoting**: Server-side duplicate-vote prevention using a unique `(issue, voterHash)` index plus persistent client-side `"Supported"` state.
- **Before/After Slider, Image Lightbox & QR Tracking Receipt**: Interactive before/after comparison slider on resolved issues, keyboard-accessible image lightbox, and printable/QR tracking receipt for `/track`.
- **Multi-Language Support (i18n) & Mobile Bottom Bar**: Language switcher (`English`, `Hindi`, `Spanish`) and a sticky mobile navigation bar.

### Administrative Features
- **Secure Admin Authentication & RBAC**: Separate login with `bcryptjs` password hashing, JWT tokens, and role-based access control (`super_admin`, `admin`, `moderator`).
- **Live Dashboard Overview**: Real-time MongoDB counts for Total, Finished (`Resolved`), Ongoing (`Assigned`, `In Progress`), Unfinished (`Reported`, `Verified`), Rejected, and Overdue issues.
- **Category-Wise Queues (Table & Kanban Views)**: Dedicated per-category management pages with Table and 5-column Kanban views, subcategory/status/priority/overdue filters, bulk verify/assign actions, SLA countdown badges (`Due in Xh/Xd` / `Overdue by Xd`), and CSV export.
- **Enforced Issue Lifecycle**: Backend-validated transitions (`Reported → Verified → Assigned → In Progress → Resolved`, or `Rejected` with reason).
- **Transparent Priority Scoring**: Computed from severity, community upvotes, issue age, and overdue status, with manual admin override support.
- **Resolution Evidence & Activity Timeline**: Upload completion photos/notes when resolving issues, with a full chronological audit trail.
- **Extensible Classifications & Analytics**: Add categories/subcategories dynamically from the Admin Portal and view Recharts analytics (category distribution, resolved vs. pending, monthly trends, average resolution time, and top affected localities).

---

## 3. Technologies Used

- **Frontend**: React 18, Vite, Tailwind CSS, React Router, TanStack Query, Axios, Leaflet (`react-leaflet`, `leaflet.markercluster`), Recharts, `qrcode.react`, Lucide Icons.
- **Backend**: Node.js, Express.js, Mongoose, MongoDB Atlas, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Cloudinary (with local `/uploads` fallback), Helmet, `express-rate-limit`.
- **Testing & Tooling**: Vitest, Supertest, `mongodb-memory-server`, Postman.
- **Deployment**: Vercel (Frontend), Render (Backend API), MongoDB Atlas (Database).

---

## 4. Application Architecture

FixIt uses a **modular monolithic MERN architecture** separating HTTP routing, request validation, business services, and Mongoose data models:

```mermaid
flowchart LR
    Citizen["Citizen Browser (React + Vite + Leaflet)"] -->|HTTPS / REST| API["Express.js API"]
    Admin["Admin Portal (React + Recharts)"] -->|JWT Bearer / Cookie| API

    subgraph Backend ["Modular Monolith (Node.js / Express)"]
        API --> Auth["Auth & RBAC Middleware"]
        API --> Val["Zod Validators & Rate Limiter"]
        Val --> Services["Business Services (Issue, Priority, Duplicate, Analytics)"]
        Services --> Upload["Upload Service (Cloudinary / Local Fallback)"]
    end

    Services -->|Mongoose + 2dsphere| DB[("MongoDB Atlas")]
```

### Project Structure
```text
├── backend/
│   ├── src/
│   │   ├── config/        # env, db (with DNS fallback), cloudinary, constants
│   │   ├── controllers/   # HTTP request/response handlers
│   │   ├── middleware/    # JWT auth, RBAC, Multer upload, Zod validate, rate limiter
│   │   ├── models/        # User, Category, Issue, Vote, Activity
│   │   ├── routes/        # auth, categories, issues, admin
│   │   ├── services/      # business logic, priority scoring, duplicate check, analytics
│   │   ├── validators/    # Zod schemas
│   │   ├── utils/         # AppError, apiResponse, tokens, imageType
│   │   └── scripts/       # seed.js
│   ├── tests/             # Vitest + Supertest integration tests
│   └── postman/           # Postman collection
└── frontend/
    ├── src/
    │   ├── components/    # Navbar, Footer, MobileBottomBar, IssueMap, IssueCard, Lightbox, Illustrations
    │   ├── context/       # AuthContext, ToastContext, LanguageContext
    │   ├── lib/           # api, formatters, imageUtils, upvotes
    │   └── pages/         # Citizen & Admin pages
    └── vercel.json        # SPA rewrite rules
```

---

## 5. Setup & Installation Instructions

### Prerequisites
- Node.js >= 20
- MongoDB Atlas URI (or local MongoDB instance)

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/gayatri148/FixIt.git
cd FixIt

cd backend
npm install

cd ../frontend
npm install
```

### 2. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env` and `frontend/.env.example` to `frontend/.env`:

```env
# backend/.env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/fixit?retryWrites=true&w=majority
JWT_SECRET=replace-with-a-strong-random-secret-at-least-32-chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
DUPLICATE_RADIUS_METERS=250
SEED_ADMIN_EMAIL=admin@fixit.civic
SEED_ADMIN_PASSWORD=YourStrongAdminPassword123!
```

```env
# frontend/.env
VITE_API_URL=http://localhost:5000/api
VITE_MEDIA_URL=http://localhost:5000
```

---

## 6. Instructions to Run the Application

### Seed Initial Categories, Admin Account & Sample Issues
```bash
cd backend
npm run seed
```

### Start Backend Server
```bash
cd backend
npm run dev
```

### Start Frontend Development Server
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

### Run Automated Tests
```bash
cd backend
npm test
```

---

## 7. Screenshots & Demonstration

### Live Deployment Links
- **Live Frontend (Vercel):** `https://fixit20-mu.vercel.app`
- **Live Backend API (Render):** `https://fixit-x8p8.onrender.com/api/health`

### Key Walkthrough Flows
1. **Home & Live Stats (`/`)**: Search issues, browse 7 civic categories, and view total reported/resolved metrics.
2. **4-Step Issue Reporting (`/report`)**: Select category/subcategory → upload compressed photos → pin location with auto-filled address & duplicate check → toggle anonymous mode → receive Reference ID, Tracking Token, and printable QR receipt.
3. **Public Explorer & Map (`/issues?view=map`)**: Switch between Card List and Clustered Map views, filter by `"Near Me"` radius, click pins for the slide-over preview drawer, and upvote reports.
4. **Secure Complaint Tracker (`/track`)**: Enter Reference ID + Tracking Token (or scan QR) to view status history and resolution evidence.
5. **Admin Portal (`/admin`)**: Sign in to view live overview cards, manage category-wise Table/Kanban queues, bulk-verify/assign issues, upload resolution photos, and export analytics CSVs.

---

## 8. AI Development Experience (Frigga Cloud Code0)

This project was built using **Frigga Cloud's Code0** AI coding extension directly inside the IDE. Code0 accelerated development by helping design the modular MERN architecture, scaffold clean service/controller layers, implement geospatial and UI workflows, debug production deployment issues, and verify changes against automated tests and production builds.

### Specific Tasks Where Code0 Was Used

1. **Modular Backend Architecture, GeoJSON Schema & State Machine**
   - **Assistance Received:** Code0 helped structure the Express/Mongoose separation (models, Zod validators, services, controllers, routes), configure the `Issue` `2dsphere` geospatial index and `Vote` unique compound index, and implement `ALLOWED_STATUS_TRANSITIONS` plus the multi-factor priority scoring formula.
   - **Independent Verification:** Verified by running the Vitest + Supertest suite against `mongodb-memory-server` (`17/17` tests passing), confirming invalid status transitions return `400`, duplicate upvotes return `409`, and anonymous reports omit reporter PII.

2. **4-Step Citizen Reporting Wizard, Reverse Geocoding & QR Receipt**
   - **Assistance Received:** Code0 refactored the reporting form into a 4-step guided wizard with client-side image compression (`canvas.toBlob`), drag-and-drop uploads, OpenStreetMap Nominatim reverse geocoding auto-fill, duplicate-detection prompts, and a printable QR tracking receipt (`qrcode.react`).
   - **Independent Verification:** Verified with `vite build` and end-to-end testing of `multipart/form-data` submissions against the Express API.

3. **Interactive Clustered Map, Side Drawer & Before/After Comparison UI**
   - **Assistance Received:** Code0 integrated `leaflet.markercluster` with custom category-colored pins, a slide-over issue preview drawer, `"Near Me"` `$geoWithin` distance filtering, an accessible image lightbox, and an interactive Before/After resolution slider.
   - **Independent Verification:** Verified the production bundle in Chrome DevTools after resolving a Rollup ESM `window.L` initialization issue (`leafletSetup.js`) so `/issues?view=map` renders clusters cleanly in production.

4. **Admin Category-Wise Kanban, Bulk Actions, SLA Badges & Analytics**
   - **Assistance Received:** Code0 built the admin Table/Kanban toggle, `POST /api/admin/issues/bulk` endpoint for bulk verification/assignment, SLA countdown badges (`Due in` / `Overdue by`), CSV exports, and Recharts analytics pipelines.
   - **Independent Verification:** Verified role-based access enforcement (`401`/`403`), aggregation accuracy, and CSV download formatting.

5. **Production Deployment & Troubleshooting (Atlas, Render, Vercel)**
   - **Assistance Received:** Code0 diagnosed and fixed production issues including `querySrv ETIMEOUT` on local Windows DNS (`dns.setServers(['8.8.8.8', '1.1.1.1'])`), Vercel's `404` root-directory/SPA routing (`vercel.json`), Render's reverse-proxy `trust proxy` rate-limit validation, CORS origin normalization, and Cloudinary fallback handling.
   - **Independent Verification:** Verified live `/api/health` and `/api/categories` responses on Render, confirmed `vite build` and `vitest run` (`17/17` passed), and pushed verified commits to GitHub.

---

## 9. Known Limitations

- **Reverse Geocoding Rate Limits**: Address search and auto-fill rely on OpenStreetMap's public Nominatim endpoint, which enforces strict rate limits under heavy concurrent usage.
- **Unauthenticated Voter Fingerprinting**: Without mandatory citizen login, duplicate upvote prevention combines a client-stored voter token with IP/User-Agent hashing; clearing browser storage or switching devices allows a separate vote.
- **Render Free-Tier Cold Starts**: On Render's free tier, the backend spins down after 15 minutes of inactivity and takes ~30–50 seconds to wake up on the first request.
- **Local Image Fallback**: If Cloudinary credentials are not configured, uploaded images fall back to local disk storage (`backend/uploads/`), which is ephemeral on free cloud containers.
