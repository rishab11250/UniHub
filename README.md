# UniHub

> **One Campus. One Hub. Everything Connected.**

UniHub is a centralized campus resource booking and inventory management platform for laboratories, media gear, computing workstations, seminar rooms, and sports equipment.

---

## Core Features

### Student Portal
- **Campus Catalog (`/resources`)**: Search by keyword, filter by category, building location, status, and **available for selected period** (`from`, `to`, `quantity`).
- **Resource Details (`/resources/[id]`)**: View specifications, handling instructions, live capacity, and a **14-day Unavailable Times** schedule rendered in IST.
- **Reservation Form (`/resources/[id]/book`)**: Pre-fills from catalog period filters, validates availability in real time, and highlights blocked windows in IST.
- **My Reservations (`/my-bookings`, `/my-bookings/[id]`)**: Look up bookings by student email, track status (`Pending Approval`, `Approved`, `Issued`, `Completed`, `Rejected`, `Cancelled`), view the audit timeline, and cancel pre-start reservations.

### Manager Operations
- **Analytics Dashboard (`/manager/dashboard`)**: Fleet KPIs, Recharts booking trends, inventory distribution, resource utilization, overdue aging breakdown, and live operational activity trail.
- **Approval Queue (`/manager/bookings`)**: Approve, reject, issue, return, or cancel requests with transactional capacity checks and overdue alerts.
- **Booking Calendar (`/manager/calendar`)**: Month, Week, and Day views in IST with category, resource, and status filters.
- **Inventory & Returns Desk (`/manager/inventory`, `/manager/returns`)**: Real-time inventory accounting (`Available = Owned - Reserved - Checked Out - Damaged - Missing`) and return condition logging (`good`, `damaged`, `missing`).
- **Reports & CSV Export (`/manager/reports`)**: Resource-wise and category-wise utilization tables with RFC 4180 CSV exports.
- **Resource Catalog Admin (`/manager/resources`)**: Create, edit, and manage campus assets and status flags (`active`, `maintenance`, `inactive`).

> **Note on Authentication:** Manager pages and endpoints (`/manager/*`, `/api/bookings/[id]/approve|reject|issue|return`, `/api/manager/*`) are intentionally unauthenticated for open demonstration purposes.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js `15.1.7` (App Router, Server Components & Route Handlers) |
| **UI Library** | React `19.0.0` |
| **Language** | TypeScript `5.7.3` |
| **Styling & Components** | Tailwind CSS `3.4.17`, Radix UI (`@radix-ui/react-slot`), Lucide React `0.475.0` |
| **Charts** | Recharts `3.11.0` |
| **Database & ODM** | MongoDB + Mongoose `8.10.1` |
| **Validation** | Zod `3.24.2` |
| **Package Manager** | `pnpm` |

---

## Local Setup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and set `MONGODB_URI`:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/unihub?retryWrites=true&w=majority
   ```
   > **MongoDB Replica Set Requirement:** Booking lifecycle mutations (`approve`, `issue`, `return`, `cancel`, `reject`) run inside MongoDB multi-document transactions. A replica set (such as MongoDB Atlas) is required. Standalone MongoDB instances return `503` by design rather than running without transactional protection.

3. **Run the development server:**
   ```bash
   pnpm dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Database Seeding

The seed script ([`src/scripts/seed-demo.js`](src/scripts/seed-demo.js)) prints the target database name and refuses to modify data unless `--confirm` is passed. All seeded records are tagged with `seeded: true`.

```bash
# Dry-run check (refuses without --confirm, exits 1)
pnpm seed

# Seed realistic campus resources, bookings (all statuses + 1 overdue), and activity logs
node --env-file=.env.local src/scripts/seed-demo.js --confirm

# List suspected test/duplicate records (read-only, deletes nothing)
node --env-file=.env.local src/scripts/seed-demo.js --list-suspect

# Delete ONLY records flagged with seeded: true
node --env-file=.env.local src/scripts/seed-demo.js --reset --confirm
```

---

## Deployment on Vercel

1. Push the repository to GitHub and import it into Vercel.
2. Add `MONGODB_URI` under **Project Settings → Environment Variables** pointing to your MongoDB Atlas replica set.
3. In MongoDB Atlas **Network Access**, allow Vercel's serverless connections (for open demos, `0.0.0.0/0` is commonly used; for stricter production setups, restrict via VPC peering or PrivateLink).
4. Deploy — Vercel automatically runs `next build`.

---

## Design Decisions

- **Peak-Concurrency Availability Engine (`src/services/availability.service.ts`)**: Evaluates overlapping `approved` bookings and unreturned `issued` checkouts (`returnedAt == null`, blocking indefinitely from `startAt`) at every interval boundary rather than summing total overlapping quantities. Usable capacity is computed uniformly via `computeUsableQuantity`.
- **Transactional Concurrency Control (`src/services/booking-lifecycle.service.ts`)**: Approval transactions increment `lockVersion` on the `Resource` document inside a MongoDB transaction and retry `TransientTransactionError` / `WriteConflict` up to 3 attempts, preventing distributed overbooking without in-process locks.
- **IST Timezone Normalization (`src/lib/format.ts`)**: Dates and schedules are stored as UTC ISO timestamps in MongoDB and formatted deterministically in `Asia/Kolkata` (`en-IN`) across server and client components.

---

## Verification Commands

```bash
npx tsc --noEmit
npx next lint
npx next build
```
