# GatePass — Digital Hostel Outing Approval System

A full-stack web application for managing student outing requests in a hostel environment. Four role-based portals (Student, Warden, Security Guard, Parent), real-time notifications, and offline-capable PWA frontend.

Built with **React 18 + Vite**, **Tailwind CSS**, **TanStack Query**, **React Router**, **ASP.NET Core 8 Web API**, **Entity Framework Core 8**, and **MSSQL**.

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend build | **Vite 5** (~2.5s production build) |
| Frontend framework | React 18 + React Router 6 (DOM) |
| Data layer | **TanStack Query 5** (caching, auto-refetch, optimistic updates) |
| Styling | **Tailwind CSS 3** with custom design tokens |
| PWA | `vite-plugin-pwa` (offline shell + API `NetworkFirst` cache) |
| HTTP | Native `fetch` wrapped in typed `ApiError` |
| State | React Context (student session in `localStorage`) |
| Backend | ASP.NET Core 8 (C# 12), Entity Framework Core 8 |
| Database | Microsoft SQL Server (MSSQL) |
| Realtime | HTTP polling (10–15s per resource) — SignalR planned |
| Auth | None yet (student ID entry only) — JWT planned |

---

## Architecture

```
┌──────────────────┐       ┌──────────────────┐       ┌──────────────┐
│  React 18 + Vite │ ───→  │ ASP.NET Core 8   │ ───→  │    MSSQL     │
│  PWA, port 3000  │       │   port 5000      │       │  GatePassDB  │
└──────────────────┘       └──────────────────┘       └──────────────┘
       │                            │
       │ TanStack Query             │ EF Core
       │ React Router               │ Notification + Pass services
       │ Tailwind UI                │ Daily file logs + DB error logs
       ▼                            ▼
   localStorage                 logs/error-YYYY-MM-DD.log
   (student session)            ErrorLogs / Notifications tables
```

---

## Project Structure

```
gate-pass/
├── backend/                          # ASP.NET Core 8 Web API
│   ├── Controllers/
│   │   ├── GatePassController.cs     # CRUD + verification + logs
│   │   ├── NotificationController.cs # Per-portal notifications
│   │   └── AdminController.cs        # Database reset (testing)
│   ├── Data/AppDbContext.cs          # EF Core DbContext (GatePasses, ErrorLogs, Notifications)
│   ├── DTOs/                         # Request/response DTOs
│   ├── Middleware/
│   │   └── ErrorLoggingMiddleware.cs # Global exception → file + DB
│   ├── Models/                       # GatePass, ErrorLog, Notification, PassStatus
│   ├── Services/
│   │   ├── GatePassService.cs        # Pass business logic
│   │   ├── NotificationService.cs    # Notification CRUD per portal
│   │   └── ErrorLogger.cs            # Dual-channel logger
│   ├── Properties/launchSettings.json
│   ├── Program.cs                    # DI, CORS, auto-create DB
│   └── appsettings.json
│
├── database/
│   └── schema.sql                    # Tables, indexes, stored procedures
│
├── frontend/                         # React 18 + Vite 5 PWA
│   ├── public/
│   │   ├── favicon.svg
│   │   ├── icon-192.svg              # PWA icon
│   │   └── icon-512.svg              # PWA icon (maskable)
│   ├── src/
│   │   ├── main.jsx                  # Entry: Router + QueryClient + Auth + Toast
│   │   ├── App.jsx                   # Route table
│   │   ├── index.css                 # Tailwind layers + .btn .input .card utilities
│   │   ├── config.js                 # API base URL (VITE_API_URL)
│   │   ├── lib/queryClient.js        # Tuned TanStack QueryClient
│   │   ├── services/api.js           # HTTP client + ApiError
│   │   ├── contexts/AuthContext.jsx  # Student session in localStorage
│   │   ├── queries/                  # TanStack Query hooks
│   │   │   ├── passes.js             # useStudentPasses, useApprovePass, …
│   │   │   └── notifications.js      # useNotifications, useMarkRead, …
│   │   └── components/
│   │       ├── layout/               # PortalSelect, PortalLayout (navbar)
│   │       ├── common/               # Toast, ConfirmDialog, ErrorBoundary,
│   │       │                         # SkeletonCard, StatusBadge, NotificationBell
│   │       ├── Student/              # StudentDashboard, OutingRequestForm, PassHistory
│   │       ├── Warden/               # WardenDashboard, PendingQueue, ArchivedRecords, RejectModal
│   │       ├── Guard/                # GuardDashboard
│   │       └── Parent/               # ParentDashboard
│   ├── index.html                    # Vite entry
│   ├── vite.config.js                # React + PWA plugin config
│   ├── tailwind.config.js            # Brand colors + animations
│   ├── postcss.config.js
│   ├── .env.example                  # VITE_API_URL example
│   └── package.json
│
└── README.md
```

---

## Routes (Frontend)

| URL | Component | Purpose |
|-----|-----------|---------|
| `/` | `PortalSelect` | Pick one of the four portals |
| `/student` | `StudentDashboard` | Student login + request + history |
| `/warden` | `WardenDashboard` | Pending queue + archived tab |
| `/guard` | `GuardDashboard` | Verify + live active passes grid |
| `/parent` | `ParentDashboard` | Track a child by student ID |
| `*` | redirect → `/` | Unknown routes fall back to home |

All routes are bookmarkable and refreshable (React Router with `BrowserRouter`).

---

## Features

### Four Role-Based Portals

| Portal | Role | Key Actions |
|--------|------|-------------|
| **Student** | Request outings | Submit pass, view history, see active pass status, persisted login |
| **Warden** | Approve / Reject | Review pending queue (auto-refresh), approve with confirmation, reject with reason |
| **Security Guard** | Verify passes | Search/verify by roll number, live grid of approved passes with ETA timers |
| **Parent** | Track child | Enter student roll number, see live status, history, and alert feed |

### Student Portal
- Student ID **persisted in `localStorage`** (no re-login on refresh)
- New outing request form with:
  - Room number, destination, purpose category (Weekend Home Visit / Local Shopping / Medical Emergency / Other)
  - Departure and return datetime pickers
  - Client-side validation (departure must be in future, return must be after departure)
- Active pass banner — if a pass is PENDING or APPROVED, blocks new submissions
- Pass history list with status badges, approval/rejection details, staggered fade-in
- Skeleton loading states, empty state with icon
- Status indicator: "Inside Campus" (green) / "On Active Outing" (red)

### Warden Portal
- **Pending Queue**: Responsive card grid (1 / 2 / 3 cols), sorted by departure time
- **Auto-refresh** via TanStack Query (`refetchInterval: 10s`) + manual refresh
- **Approve**: Two-step confirmation dialog
- **Reject**: Modal with mandatory rejection reason textarea
- **Archived Records**: Table of APPROVED/REJECTED passes with:
  - Search by student roll number
  - Color-coded rows (green = approved, pink = rejected)
  - Record count footer
- Tab navigation with live badge counts

### Security Guard Portal
- Verify bar: enter student roll number → instant verification banner
- Live grid (auto-refreshes every 15s) of all currently approved passes
- Each card shows:
  - Color-coded left border (Scheduled / Currently Out / Returned)
  - **Live ETA timers** ("in 3h 24m", "1h 12m left")
  - Destination, room, purpose, departure, return, approval time
- Client-side search by student ID

### Parent Portal
- Track any student by roll number
- Live status card with description ("Inside Hostel", "Currently Out", "Scheduled", "Returned")
- Active gate pass details (destination, purpose, room, schedule, return-by)
- Past outings log
- Sidebar **Live Alerts** feed (parent-specific notifications, auto-refresh 10s)

### Notifications
- Per-portal notification bell (in the top navbar) with unread badge
- **Optimistic mark-as-read** via TanStack Query mutations
- Auto-poll every 10s
- Server fires notifications on every state transition:
  - Student submits → warden gets "New Outing Request"
  - Warden approves → student + parent get "Outing Approved"
  - Warden rejects → student gets "Outing Rejected" with reason
  - Guard verifies → student + parent + warden get checkout alerts

### Common Components
- **Toast**: success / error / info / warning, slide-in animation, 4s auto-dismiss, stackable
- **ConfirmDialog**: reusable modal with danger/primary variants, overlay click-to-close, busy state
- **ErrorBoundary**: catches render errors, shows recovery UI
- **SkeletonCard**: card and table variants with shimmer animation
- **StatusBadge**: color-coded pill (PENDING / APPROVED / REJECTED)
- **NotificationBell**: drop-down panel with optimistic read marking

### PWA (Progressive Web App)
- **Installable** on desktop and mobile (Chrome menu → Install app)
- **Offline shell**: cached app boots without network
- **API cache**: `NetworkFirst` strategy with 5s timeout and 5-minute TTL
- Service worker auto-updates on every deploy (`registerType: 'autoUpdate'`)
- Manifest with brand colors, standalone display, custom icons

### Database Reset (Testing only)
- "Reset Database" button on portal selection screen and inside each portal navbar
- Two-step danger confirmation dialog
- Deletes all rows from `GatePasses` and reseeds identity counter
- Endpoint: `POST /api/admin/reset`

---

## State Machine

```
Submit → [PENDING] ─┬─→ Approve → [APPROVED]
                    └─→ Reject  → [REJECTED]
```

- Only one active pass (PENDING or APPROVED) allowed per student at a time
- Overlap prevention enforced at both application layer **and** database (unique filtered index)
- Passes cannot be modified after creation
- Approvals and rejections are final (no undo)

---

## API Endpoints

All endpoints are under `http://localhost:5000/api/`.

### GatePass Controller (`/gatepass`)

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/gatepass` | List all passes (newest first) |
| GET | `/gatepass/pending` | List PENDING passes (sorted by departure) |
| GET | `/gatepass/archived?studentId=` | List APPROVED/REJECTED passes (optional student filter) |
| GET | `/gatepass/student/{studentId}` | List all passes for a student |
| GET | `/gatepass/student/{studentId}/active` | Get student's current active pass |
| GET | `/gatepass/guard/active` | All APPROVED passes for guard grid |
| GET | `/gatepass/verify/{studentId}` | Guard pass verification (fires notifications) |
| GET | `/gatepass/{id}` | Get pass by ID |
| POST | `/gatepass` | Create new pass request |
| PATCH | `/gatepass/{id}/approve` | Approve a pass |
| PATCH | `/gatepass/{id}/reject` | Reject a pass — body `{ rejectionReason: string }` |
| GET | `/gatepass/logs` | List error log files |
| GET | `/gatepass/logs/{fileName}` | Get log file content |

### Notification Controller (`/notification`)

| Method | Route | Description |
|--------|-------|-------------|
| GET | `/notification?portal=&studentId=` | List notifications for portal (filtered by student for student/parent) |
| POST | `/notification/{id}/read` | Mark one notification as read |
| POST | `/notification/read-all?portal=&studentId=` | Mark all as read |

### Admin Controller (`/admin`)

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/admin/reset` | Delete all passes and reset identity counter |

---

## Database Schema

### `GatePasses` Table

| Column | Type | Notes |
|--------|------|-------|
| PassId | INT (PK, IDENTITY) | Auto-increment |
| StudentId | VARCHAR(50) | Student roll number |
| RoomNumber | VARCHAR(10) | Hostel room |
| Destination | VARCHAR(250) | Outing destination |
| OutboundAt | DATETIME | Departure time |
| InboundAt | DATETIME | Return time |
| PurposeCategory | VARCHAR(50) | Reason for outing |
| Status | VARCHAR(20) | PENDING / APPROVED / REJECTED |
| CreatedAt | DATETIME | Submission timestamp |
| ApprovedAt | DATETIME (nullable) | Approval timestamp |
| RejectedAt | DATETIME (nullable) | Rejection timestamp |
| RejectionReason | VARCHAR(200) (nullable) | Required when status is REJECTED |

### `Notifications` Table

| Column | Type | Notes |
|--------|------|-------|
| NotificationId | INT (PK, IDENTITY) | Auto-increment |
| Portal | NVARCHAR(20) | `student` / `warden` / `guard` / `parent` |
| StudentId | NVARCHAR(50) | Empty for warden/guard broadcasts |
| Title | NVARCHAR(100) | Short heading |
| Message | NVARCHAR(500) | Body text |
| Type | NVARCHAR(20) | `info` / `success` / `warning` / `error` |
| CreatedAt | DATETIME2 | UTC |
| IsRead | BIT | Defaults to 0 |

### `ErrorLogs` Table

| Column | Type | Notes |
|--------|------|-------|
| ErrorId | INT (PK, IDENTITY) | Auto-increment |
| Timestamp | DATETIME | When error occurred |
| Level | VARCHAR(20) | ERROR or WARN |
| Message | VARCHAR(MAX) | Error description |
| StackTrace | VARCHAR(MAX) (nullable) | Full stack trace |
| Source, RequestPath, RequestMethod, UserAgent, IpAddress | Metadata |

### Key Constraints
- **Unique filtered index** on `StudentId WHERE Status IN ('PENDING', 'APPROVED')` — prevents overlapping active passes at the DB level
- **Check constraint**: `InboundAt > OutboundAt`
- **Check constraint**: Rejection reason is required when status is REJECTED

### Stored Procedures
- `sp_SubmitGatePass` — Inserts pass with overlap check
- `sp_ApproveGatePass` — Approves a PENDING pass
- `sp_RejectGatePass` — Rejects a PENDING pass with reason

---

## Error Handling

### Backend
- **Global middleware** (`ErrorLoggingMiddleware`): catches unhandled exceptions, returns JSON 500 with request ID
- **Dual-channel logging**: errors written to both daily log files (`backend/logs/error-YYYY-MM-DD.log`) **and** the `ErrorLogs` table
- Domain errors thrown as `InvalidOperationException` / `KeyNotFoundException` → mapped to 409 / 404 by controllers

### Frontend
- Custom `ApiError` class wraps every non-200 response with `status` and parsed body
- **TanStack Query** centralizes loading, error, and retry state across the app
- `ErrorBoundary` at the root catches render errors
- Toast notifications surface user-facing errors

---

## Setup

### Prerequisites
- **Node.js 18+** (Vite 5 requirement)
- **.NET 8 SDK**
- **SQL Server** (local or remote)

### 1. Database
Run `database/schema.sql` against your SQL Server instance to create the database, tables, indexes, and stored procedures. The backend also auto-creates the `Notifications` table on first run if missing.

### 2. Backend
```bash
cd backend
# Update connection string in appsettings.json if needed
dotnet restore
dotnet build
dotnet run --urls "http://localhost:5000"
```

### 3. Frontend
```bash
cd frontend
npm install
# Optional: copy .env.example to .env and override the API URL
#   VITE_API_URL=http://your-host:5000/api
npm run dev
```

Frontend opens at `http://localhost:3000`.

#### Frontend scripts
| Command | Purpose |
|---------|---------|
| `npm run dev` | Vite dev server on port 3000 with HMR |
| `npm run build` | Production build into `frontend/dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint over `src/` |

### Install as PWA
1. Run `npm run build && npm run preview` (service worker is disabled in dev).
2. Open `http://localhost:3000` in Chrome / Edge.
3. Address bar → **Install GatePass** (or browser menu → Install app).

The app then launches in its own window, works offline (cached shell), and serves cached API responses for up to 5 minutes when the network is slow.

---

## Design System (Tailwind)

Defined in `frontend/tailwind.config.js`:

- **Brand colors**: `brand` (#1a1a2e), `brand-dark`, `brand-light`, `brand-accent` (#4e54c8)
- **Background**: `bg-brand-gradient` (used on portal select and student login)
- **Shimmer**: `bg-shimmer-gradient` + `animate-shimmer` for skeleton loaders
- **Animations**: `animate-fade-in`, `animate-slide-in`, `animate-soft-pulse`, `animate-shimmer`
- **Component classes** (in `src/index.css`):
  - `.btn` / `.btn-primary` / `.btn-outline` / `.btn-ghost` / `.btn-danger` / `.btn-success`
  - `.input`, `.label`
  - `.card`, `.card-padded`, `.card-hover`
  - `.skeleton`

---

## Animations & UX
- **fade-in**: cards, modals, and list items fade in with a slight upward translation
- **slide-in**: toast notifications slide in from the right
- **soft-pulse**: "Live Tracking Active" indicator on Parent Portal
- **shimmer**: skeleton loaders pulse with a moving gradient
- **Staggered delays**: lists fade in sequentially (50ms apart) for a polished feel
- **Responsive**: all dashboards work on phone, tablet, and desktop (Tailwind breakpoints)

---

## Logging

The backend generates daily error logs in `backend/logs/`. These are also exposed via the API at:
- `GET /api/gatepass/logs` — list available log files
- `GET /api/gatepass/logs/{fileName}` — read a log file's contents (capped at 50 KB)

All errors are simultaneously written to the `ErrorLogs` table with request metadata (path, method, UA, IP).

---

## Roadmap

| Priority | Feature |
|----------|---------|
| Auth | JWT-based login with roles (Student / Warden / Guard / Parent / Admin) |
| Realtime | Replace polling with **SignalR** hub for instant approve/reject/check-out events |
| QR | Generate QR code on approved pass + Guard webcam scanner |
| WhatsApp / SMS | MSG91 / Twilio integration for parent approval OTP and live alerts |
| Late tracking | Overdue status + auto-escalation when `now > InboundAt` |
| Multi-tenant | `OrganizationId` on every table → SaaS for multiple hostels/colleges |
| Analytics | Warden dashboard: outings/week, popular destinations, late returners |
| Docker | `docker-compose.yml` with backend + frontend + MSSQL |
| Migrations | EF Core migrations instead of `EnsureCreated` |

---

## License

College/private project. Not licensed for redistribution.
#   g a t e - p a s s  
 