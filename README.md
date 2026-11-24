# UniHub

> **One Campus. One Hub. Everything Connected.**

UniHub is a centralized campus resource management and reservation platform designed to unify laboratories, media studios, computing resources, and academic equipment across educational institutions.

Built with **Next.js 15 App Router**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, and **MongoDB / Mongoose**.

---

## Problem Statement

Educational campuses frequently manage high-value resources (cameras, drones, lab benches, VR rigs, studio suites) across disjointed departmental spreadsheets and email threads. This leads to:
- **Inventory Hoarding & Double Booking**: Lack of real-time reservation conflict prevention causes scheduling clashes.
- **Lost Accountability**: Equipment returned in damaged or incomplete conditions without tracking records.
- **Untracked Overdue Assets**: Checked-out gear remains missing indefinitely without automated aging alerts.
- **Blind Asset Utilization**: Campus administrators lack quantitative data on which facilities or equipment warrant capital reinvestment.

**UniHub solves this** by providing a unified campus operating system with strict inventory conservation math, transactional concurrency protection, interactive calendar visualization, and SaaS analytics.

---

## Core Features

### 🎓 Student Experience
- **Resource Directory**: Search, filter by category (Media, Lab, Studio, Computing), and view real-time available quantities.
- **Interactive Reservation Form**: Pick date/time windows, input research purpose, and receive instant capacity pre-validation.
- **Booking History Portal (`/my-bookings`)**: Query active and past bookings via student email with real-time status badges.
- **Pre-Start Cancellation**: Students can safely cancel pending requests or approved reservations strictly before scheduled start times.

### 🛡️ Manager Operations
- **Approval Queue (`/manager/bookings`)**: Review student requests with real-time availability checks and conflict-free approval workflows.
- **Equipment Issuance & Check-in (`/manager/inventory`)**: Hand out gear with manager notes; process returns under `good`, `damaged`, or `missing` conditions.
- **Asset Protection & Maintenance**: Damaged and missing items are automatically sequestered into maintenance buffers, preventing over-commitment.
- **Overdue Monitoring**: Checked-out equipment past scheduled return dates is flagged with real-time overdue aging counters.
- **Interactive Booking Calendar (`/manager/calendar`)**: Month, Week, and Day views with category filters and event inspector modals.
- **SaaS Analytics Dashboard (`/manager/dashboard`)**: Recharts-powered trend analysis, fleet distribution pie charts, top-booked equipment, and underutilized asset alerts.
- **Operational Reports & RFC 4180 CSV Export (`/manager/reports`)**: Paginated utilization reports with quantity-weighted unit-hour formulas and streaming CSV downloads.
- **In-App Notification Center**: Bell dropdown with live badges for pending approvals and critical overdue checkouts.

---

## Technical Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 15 (App Router, Server Components & Route Handlers) |
| **Language** | TypeScript (Strict mode) |
| **Styling** | Tailwind CSS & CSS Variables |
| **Component System** | shadcn/ui & Radix UI primitives |
| **Icons** | Lucide React |
| **Database** | MongoDB Atlas |
| **Object Data Modeling (ODM)** | Mongoose 8 (Global connection caching) |
| **Validation** | Zod (Runtime input validation) |
| **Package Manager** | pnpm |

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── resources/            # Resource CRUD & Availability endpoints
│   │   ├── bookings/             # Booking submission, approval, issue, return, cancel
│   │   └── manager/
│   │       ├── dashboard/        # Aggregate analytics & chart datasets
│   │       ├── calendar/         # Booking calendar query endpoint
│   │       ├── reports/          # Resource, Category, Overdue & RFC 4180 CSV exports
│   │       └── activity/         # Chronological system activity log
│   ├── resources/                # Public campus catalog & reservation forms
│   ├── my-bookings/              # Student self-service reservation tracking
│   ├── manager/
│   │   ├── dashboard/            # Visual analytics & metrics command center
│   │   ├── calendar/             # Interactive Month/Week/Day booking calendar
│   │   ├── reports/              # Operational & utilization tabular reports with CSV
│   │   ├── bookings/             # Lifecycle approval & issuance queue
│   │   ├── inventory/            # Check-in return processing
│   │   └── resources/            # Inventory registration & catalog administration
│   ├── layout.tsx                # App root layout with dynamic Navbar & sub-nav
│   ├── page.tsx                  # Landing page & featured resources
│   └── globals.css               # Design system tokens & Tailwind base
│
├── components/
│   ├── ui/                       # Reusable UI primitives (Button, Card, Badge, Modal, etc.)
│   ├── layout/                   # Navbar (with secondary manager bar) & Footer
│   ├── manager/
│   │   ├── analytics/            # Recharts components (Trends, Utilization, Donut, Overdue)
│   │   ├── calendar/             # BookingCalendar (Month/Week/Day, inspector modal)
│   │   ├── reports/              # ReportsDashboard (Utilization formula banner, filters)
│   │   └── ManagerNotificationsMenu.tsx # In-app notification center bell dropdown
│   └── resources/                # ResourceCard, ResourceList, AvailabilityCalendar
│
├── models/
│   ├── Resource.ts               # Inventory schema with lockVersion, damaged & missing
│   ├── Booking.ts                # Reservation schema with status state-machine
│   └── ActivityLog.ts            # Audit logging schema
│
├── services/
│   ├── analytics.service.ts      # Analytics aggregations, reports & CSV generation
│   ├── booking-lifecycle.service.ts # Approvals with DB write-conflict locking, issue, return
│   ├── availability.service.ts   # Continuous timeline conflict detection engine
│   └── resource.service.ts       # Resource CRUD operations
│
├── lib/
│   ├── mongodb.ts                # Mongoose connection with hot-reload caching
│   ├── constants.ts              # Categories, statuses, pagination defaults
│   └── utils.ts                  # Classname merging utility (cn)
│
└── validators/
    ├── booking.schema.ts         # Zod reservation validation schemas
    └── resource.schema.ts        # Zod resource validation schemas
```

---

## Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Configure your MongoDB Atlas connection string inside `.env.local`:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/unihub?retryWrites=true&w=majority
```

> **Note:** `.env.local` is listed in `.gitignore` to prevent leaking credentials.

---

## Getting Started

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Run the Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

### 3. Build for Production

```bash
pnpm build
pnpm start
```

### 4. Code Linting & Type Checking

```bash
pnpm lint
```

---

## API Documentation

All routes use standard Next.js App Router Route Handlers and return standardized JSON responses.

### 1. List Resources

- **Endpoint:** `GET /api/resources`
- **Query Parameters:**
  - `search` *(optional)*: Case-insensitive search on name, description, building, or room.
  - `category` *(optional)*: Filter by category (e.g., `Lab Equipment`, `Computing`, `Audio/Visual`).
  - `status` *(optional)*: `active` | `inactive` | `maintenance`.
  - `page` *(optional, default: 1)*: Page number.
  - `limit` *(optional, default: 12)*: Records per page (max 50).
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": [
      {
        "_id": "67406a09f87c2b3d8c11aa2b",
        "name": "Sony FX3 Cinema Camera Kit",
        "description": "Full-frame cinema line camera with 24-70mm f/2.8 GM lens.",
        "category": "Audio/Visual",
        "location": {
          "building": "Media Arts Complex",
          "floor": "3",
          "room": "Studio B"
        },
        "totalQuantity": 4,
        "images": [],
        "instructions": "Battery must be recharged before returning.",
        "status": "active",
        "createdAt": "2026-11-20T18:00:00.000Z",
        "updatedAt": "2026-11-20T18:00:00.000Z"
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 12,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    }
  }
  ```

---

### 2. Create Resource

- **Endpoint:** `POST /api/resources`
- **Request Body (JSON):**
  ```json
  {
    "name": "VR Research Headset (Meta Quest 3)",
    "description": "512GB standalone headset for spatial computing lab.",
    "category": "Computing",
    "location": {
      "building": "Engineering Hall",
      "floor": "2",
      "room": "Lab 204"
    },
    "totalQuantity": 8,
    "images": [],
    "instructions": "Return with all lens protectors installed.",
    "status": "active"
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "data": { ... },
    "message": "Resource created successfully"
  }
  ```
- **Error Response `400 Bad Request`:**
  ```json
  {
    "success": false,
    "error": "Validation failed",
    "details": {
      "name": ["Resource name is required"]
    }
  }
  ```

---

### 3. Get Resource By ID

- **Endpoint:** `GET /api/resources/:id`
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": { ... }
  }
  ```
- **Response `404 Not Found`:**
  ```json
  {
    "success": false,
    "error": "Resource not found"
  }
  ```

---

### 4. Update Resource

- **Endpoint:** `PATCH /api/resources/:id`
- **Request Body (JSON):** Any partial subset of resource fields (e.g., status, totalQuantity, description).
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": { ... },
    "message": "Resource updated successfully"
  }
  ```

---

### 5. Safe Deactivate Resource

- **Endpoint:** `DELETE /api/resources/:id`
- **Behavior:** Safely sets resource status to `inactive` instead of permanently dropping records to preserve historical booking data.
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": { ... },
    "message": "Resource deactivated safely"
  }
  ```

---

### 6. Check Resource Availability (Phase 2)

- **Endpoint:** `GET /api/resources/:id/availability`
- **Query Parameters:**
  - `startAt` *(required)*: ISO Date string.
  - `endAt` *(required)*: ISO Date string (must be after startAt).
  - `quantity` *(optional, default: 1)*: Units requested.
- **Response `200 OK`:**
  ```json
  {
    "success": true,
    "data": {
      "resourceId": "67406a09f87c2b3d8c11aa2b",
      "totalQuantity": 5,
      "reservedQuantity": 2,
      "availableQuantity": 3,
      "requestedQuantity": 1,
      "canRequest": true,
      "startAt": "2026-11-22T09:00:00.000Z",
      "endAt": "2026-11-22T17:00:00.000Z"
    }
  }
  ```

---

### 7. Submit Booking Request (Phase 2)

- **Endpoint:** `POST /api/bookings`
- **Request Body (JSON):**
  ```json
  {
    "resourceId": "67406a09f87c2b3d8c11aa2b",
    "studentName": "Alex Morgan",
    "studentEmail": "alex.morgan@university.edu",
    "studentId": "CS-2024-042",
    "department": "Computer Science & Engineering",
    "purpose": "Final capstone project machine learning model training.",
    "quantity": 1,
    "startAt": "2026-11-22T09:00:00.000Z",
    "endAt": "2026-11-22T17:00:00.000Z"
  }
  ```
- **Response `201 Created`:**
  ```json
  {
    "success": true,
    "data": {
      "_id": "67406b...",
      "bookingCode": "UB-20261122-A9F2K",
      "status": "pending",
      ...
    },
    "message": "Booking request submitted successfully. Your request is pending manager approval and is not yet confirmed."
  }
  ```
- **Error Response `409 Conflict`:**
  ```json
  {
    "success": false,
    "error": "Requested quantity exceeds available units for the selected time window.",
    "availableQuantity": 0,
    "requestedQuantity": 2
  }
  ```

---

### 8. List Student Bookings (Phase 2)

- **Endpoint:** `GET /api/bookings`
- **Query Parameters:**
  - `studentEmail` *(optional)*: Filter by student's email.
  - `status` *(optional)*: `pending` | `approved` | `rejected` | `cancelled` | `issued` | `returned`.
  - `page` *(optional, default: 1)*
  - `limit` *(optional, default: 20)*
- **Response `200 OK`:** Returns array of bookings with populated resource information and pagination metadata.

---

### 9. Get Booking Details (Phase 2)

- **Endpoint:** `GET /api/bookings/:id`
- **Supports:** Lookup by MongoDB `_id` or unique reference `bookingCode`.
- **Response `200 OK`:** Full booking document including populated resource details.

---

### 10. Approve Booking Request (Phase 3)

- **Endpoint:** `POST /api/bookings/:id/approve`
- **Request Body (JSON):**
  ```json
  {
    "managerNotes": "Approved for Capstone Lab session."
  }
  ```
- **Behavior:** Re-verifies real-time capacity under mutex & transaction protection. Fails with `409 Conflict` if inventory is exhausted by overlapping approvals.
- **Response `200 OK`:** Updated booking object with status `approved` and timestamp `approvedAt`.

---

### 11. Reject Booking Request (Phase 3)

- **Endpoint:** `POST /api/bookings/:id/reject`
- **Request Body (JSON):**
  ```json
  {
    "reason": "Overcapacity during scheduled final exam block.",
    "managerNotes": "Please reschedule for following Monday."
  }
  ```
- **Behavior:** Transitions status to `rejected`, records mandatory reason and manager notes, logs audit trail.
- **Response `200 OK`:** Updated booking object.

---

### 12. Issue Physical Equipment (Phase 3)

- **Endpoint:** `POST /api/bookings/:id/issue`
- **Request Body (JSON):**
  ```json
  {
    "managerNotes": "Handed over equipment unit #03."
  }
  ```
- **Rules:** Allowed only when status is `approved`. Rejects unissued expired bookings (`endAt` in past) with `409 Conflict`.
- **Response `200 OK`:** Booking object with status `issued` and timestamp `issuedAt`.

---

### 13. Process Equipment Return (Phase 3)

- **Endpoint:** `POST /api/bookings/:id/return`
- **Request Body (JSON):**
  ```json
  {
    "returnCondition": "good", // "good" | "damaged" | "missing"
    "managerNotes": "Inspected and verified all accessories."
  }
  ```
- **Inventory Impact:**
  - `good`: Restores inventory availability immediately.
  - `damaged` / `missing`: Automatically increments `Resource.maintenanceQuantity` by `booking.quantity`, permanently locking damaged units out of active booking circulation until repaired.
- **Response `200 OK`:** Booking object with status `returned`, `returnedAt`, and `returnCondition`.

---

### 14. Cancel Booking Reservation (Phase 3)

- **Endpoint:** `POST /api/bookings/:id/cancel`
- **Request Body (JSON):**
  ```json
  {
    "cancellationReason": "Experiment schedule postponed by faculty advisor.",
    "studentEmail": "alex.morgan@university.edu"
  }
  ```
- **Rules:**
  - Allowed for `pending` reservations at any time.
  - Allowed for `approved` reservations **strictly prior to scheduled `startAt`**.
  - Rejects cancellation of `issued` or `returned` bookings with `409 Conflict`.
- **Response `200 OK`:** Booking object with status `cancelled`.

---

### 15. Booking Activity Audit Trail (Phase 3)

- **Endpoint:** `GET /api/bookings/:id/activity`
- **Response `200 OK`:** Chronological timeline of all lifecycle events (`submitted`, `approved`, `issued`, `returned`, `rejected`, `cancelled`) with actor role, descriptions, and metadata.

---

### 16. Manager Operations Dashboard & Inventory Audit (Phase 3)

- **Endpoints:**
  - `GET /api/manager/dashboard`: Aggregate statistics, inventory distribution breakdown, overdue alerts, booking trends, and resource utilization.
  - `GET /api/manager/bookings`: Paginated booking queue with search, category filters, and status filters.

---

### 17. Booking Calendar Feed (Phase 4)

- **Endpoint:** `GET /api/manager/calendar`
- **Query Parameters:** `start` (ISO), `end` (ISO), `resourceId` (optional), `category` (optional), `status` (optional)
- **Response `200 OK`:** Normalized calendar event items with `startAt`, `endAt`, `bookingCode`, `resourceName`, `studentName`, and `status`. Stored in UTC and formatted for display in `Asia/Kolkata` (IST).

---

### 18. Resource Utilization & Operational Reports (Phase 4)

- **Endpoints:**
  - `GET /api/manager/reports/resources`: Paginated resource utilization report with used hours, total capacity hours, utilization rate percentage, and turnover rate.
  - `GET /api/manager/reports/categories`: Category-level rollup summarizing resource counts, total fleet inventory, active bookings, and category utilization.
  - `GET /api/manager/reports/overdue`: Dedicated list of overdue bookings with days overdue calculation and student contact details.
  - `GET /api/manager/activity`: Paginated system audit activity log feed with actor metadata.

---

### 19. RFC 4180 CSV Data Export (Phase 4)

- **Endpoint:** `GET /api/manager/reports/export?type=:reportType`
- **Supported Types:** `resources`, `bookings`, `utilization`, `overdue`
- **Response `200 OK`:** Streamed CSV file with `Content-Type: text/csv; charset=utf-8` and `Content-Disposition: attachment; filename="..."`. Adheres strictly to RFC 4180 quoting and escaping rules.

---

## Lifecycle State Machine (Phase 3)

```text
               ┌─────────────┐
               │  submitted  │
               └──────┬──────┘
                      │
                      ▼
               ┌─────────────┐   reject (reason required)    ┌────────────┐
   ┌───────────┤   pending   ├──────────────────────────────►│  rejected  │ (terminal)
   │           └──────┬──────┘                               └────────────┘
   │ student          │
   │ cancel           │ approve (capacity check)
   │                  ▼
   │           ┌─────────────┐
   ├───────────┤  approved   │
   │ (before   └──────┬──────┘
   │  startAt)        │ issue (at/after startAt, before endAt)
   │                  ▼
   │           ┌─────────────┐
   │           │   issued    │◄─── (holds inventory indefinitely if overdue)
   │           └──────┬──────┘
   │                  │ return (good / damaged / missing)
   │                  ▼
   │           ┌─────────────┐
   │           │  returned   │ (terminal; damaged/missing updates maintenanceQuantity)
   │           └─────────────┘
   ▼
┌────────────┐
│ cancelled  │ (terminal)
└────────────┘
```

---

## Inventory Accounting & Availability Formulation

UniHub enforces a strict conservation-of-inventory accounting rule across all resource lifecycles:

```text
TotalOwned = Available + Reserved + CheckedOut + Damaged + Missing
Available = TotalOwned - Reserved - CheckedOut - Damaged - Missing
```

1. **Pending requests** do not reserve inventory to avoid unconfirmed inventory hoarding.
2. **Approved bookings** reserve inventory (`Reserved`) only during their active scheduled interval `[startAt, endAt]`.
3. **Issued equipment** (`CheckedOut`) holds inventory continuously until `returnedAt` is confirmed. An overdue booking past `endAt` continues consuming inventory indefinitely.
4. **Damaged / Missing items** are tracked distinctly in MongoDB (`damagedQuantity` and `missingQuantity`), with both contributing to total maintenance deductions.

---

## Timezone Normalization

All datetime timestamps across models, database documents, and API responses are stored and exchanged in standard **UTC (ISO 8601)** format.
Calendar views, analytics date grouping, and operational reports are strictly projected and rendered in **`Asia/Kolkata` (IST)** timezone without client-side timezone drift or off-by-one errors.

---

## Database Models

### 1. Resource (`src/models/Resource.ts`)
- `name` (String, required, indexed text): Campus resource asset title.
- `description` (String, required, indexed text): Operational specs and policies.
- `category` (String, required, indexed): E.g., `Lab Equipment`, `Media Production`, `Studio Space`, `Computing Clusters`.
- `location` ({ building, floor, room }): Physical campus positioning.
- `totalQuantity` (Number, integer, min 1): Fleet inventory owned by campus.
- `maintenanceQuantity` (Number, integer, min 0): Units locked in servicing.
- `damagedQuantity` (Number, integer, min 0): Units broken during checkouts.
- `missingQuantity` (Number, integer, min 0): Units unreturned/lost.
- `lockVersion` (Number, integer): Version counter for optimistic concurrency locking.
- `images` (String[]): Asset photography URLs.
- `status` (`active` | `inactive` | `maintenance`): Operational availability flag.

### 2. Booking (`src/models/Booking.ts`)
- `bookingCode` (String, unique, indexed): Formatted reference (e.g. `UB-20261121-1NZVP`).
- `resourceId` (ObjectId, ref `Resource`, indexed): Target equipment/facility.
- `studentName`, `studentEmail`, `studentId`, `department` (String, required): Requester credentials.
- `purpose` (String, required): Academic or capstone rationale.
- `quantity` (Number, integer, min 1): Units requested.
- `startAt`, `endAt` (Date, indexed): Planned reservation interval (UTC).
- `status` (`pending` | `approved` | `rejected` | `cancelled` | `issued` | `returned`): Lifecycle state.
- `managerNotes`, `returnCondition` (`good` | `damaged` | `missing`): Operational inspection audit.
- `approvedAt`, `issuedAt`, `returnedAt` (Date): Lifecycle completion timestamps.

### 3. ActivityLog (`src/models/ActivityLog.ts`)
- `bookingId` (ObjectId, ref `Booking`): Associated reservation record.
- `action` (`submitted` | `approved` | `rejected` | `issued` | `returned` | `cancelled`): State transition.
- `description` (String): Human-readable event description.
- `actor` ({ role: `student` | `manager`, email: String }): Identity trail.
- `metadata` (Record<string, unknown>): Supplemental notes or reason codes.

---

## Automated Test Verification

UniHub includes comprehensive automated end-to-end test suites verifying 77 test scenarios across all 5 project phases:

```bash
# Run Phase 2: Booking Engine & Availability Verification (23 Tests)
node scratch/test-phase2.js

# Run Phase 3: Manager Approval Queue, Issuance, Return & Audit Verification (20 Tests)
node scratch/test-phase3.js

# Run Phase 4: Analytics Dashboard, Calendar, Reports, CSV & Concurrency Verification (18 Tests)
node scratch/test-phase4.js

# Run Phase 5: Final QA, E2E Workflow, Security, Edge Cases & Formula Defense (16 Tests)
node scratch/test-phase5.js
```

---

## Architecture Principles

- **Separation of Concerns:** Route Handlers (`src/app/api/...`) remain thin controllers delegating business and database logic to the Service Layer (`src/services/...`).
- **Database Write-Conflict Concurrency Protection:** Resource approvals employ optimistic lock versioning (`lockVersion`) and database-level write serialization with automatic transaction retries on write conflict.
- **Real-Time Analytics & Reporting:** In-app operational dashboards and Recharts visual analytics are computed dynamically against MongoDB aggregations, complete with RFC 4180 streaming CSV export capabilities.
- **Connection Optimization:** MongoDB connection is cached across hot reloads in development and serverless invocations on Vercel via global caching (`src/lib/mongodb.ts`).
- **Fail-Safe Client UX:** Pages gracefully fall back to structured Empty States when the database connection is not yet configured or contains zero records.
- **Defense in Depth**: Spreadsheet formula injection sanitization, bulk student PII enumeration blocks, and strict state transition checks.

---

## Vercel Deployment Instructions

Deploying UniHub to Vercel requires zero code modifications:

1. **Create MongoDB Atlas Cluster**:
   - Create a free tier cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
   - In **Network Access**, add `0.0.0.0/0` (Allow Access from Anywhere) to permit Vercel's serverless IP pools.
   - In **Database Access**, create a user with `readWriteAnyDatabase` privileges.
   - Obtain your connection URI: `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/unihub?retryWrites=true&w=majority`.

2. **Push to GitHub**:
   - Ensure all changes are committed on your `main` branch.

3. **Import into Vercel**:
   - Go to [Vercel Dashboard](https://vercel.com/dashboard) and click **Add New > Project**.
   - Import your UniHub GitHub repository.
   - Framework Preset will auto-detect as **Next.js**.

4. **Configure Environment Variables**:
   - Add `MONGODB_URI` under **Environment Variables** with your Atlas connection string.

5. **Deploy**:
   - Click **Deploy**. Vercel will run `next build` and generate optimized serverless route handlers.

6. **Verify Deployment**:
   - Open your deployed URL (`https://your-unihub-domain.vercel.app`).
   - Navigate to `/resources` to view catalog and submit a test booking.
   - Navigate to `/manager/dashboard` to verify real-time analytics aggregation.

---

## Known Limitations

- **Demonstration Mode (No Authentication)**: In strict accordance with assignment requirements, authentication, passwords, and sessions are intentionally not implemented. The manager portal is accessible directly for demonstration and code-review purposes.
- **Single-Campus Tenancy**: The application is tailored for a single university campus and does not isolate data across multiple separate educational institutions.
- **Image Hosting**: Resource images accept external image URLs; object storage (e.g. AWS S3 or Cloudinary) upload endpoints are not bound to student forms.

---

## Visual Interface & Application Map

| Route | Interface | Purpose |
|---|---|---|
| `/` | **Landing Page** | Campus hero banner, feature highlights, and featured resources. |
| `/resources` | **Resource Catalogue** | Public catalog with category filters, search bar, and capacity badges. |
| `/resources/[id]` | **Resource Detail** | Specifications, location, handling instructions, and availability status. |
| `/resources/[id]/book` | **Reservation Form** | Date/time window selection, quantity picker, purpose input, and submission. |
| `/my-bookings` | **Student Portal** | Self-service reservation tracking by student email with cancellation actions. |
| `/my-bookings/[id]` | **Booking Details** | Full reservation slip, pickup instructions, and timeline status history. |
| `/manager/dashboard` | **Manager Command Center**| KPI summary cards, Recharts visualizations, and notification center. |
| `/manager/bookings` | **Approval Queue** | Manager queue to review, approve, or reject pending student reservations. |
| `/manager/calendar` | **Booking Calendar** | Month, Week, and Day grid with event inspector modal and category filters. |
| `/manager/inventory` | **Check-in / Asset Audit**| Real-time inventory status, checked-out gear, and return processing. |
| `/manager/reports` | **Reports & CSV Export** | Utilization tabular rollups and streaming RFC 4180 CSV downloads. |
| `/manager/resources` | **Catalog Admin** | Add new campus facilities, edit specs, and deactivate resources. |
