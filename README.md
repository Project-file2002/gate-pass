# GatePass — Digital Hostel Outing Approval System

A full-stack web application for managing student outing requests in a hostel environment. Built with React 18, ASP.NET Core 8 Web API, and MSSQL.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, react-scripts 5, native `fetch` API |
| Backend | ASP.NET Core 8 (C# 12), Entity Framework Core 8 |
| Database | Microsoft SQL Server (MSSQL) |
| Styling | Inline JS styles (no CSS framework) |
| Auth | None (system is open, student ID entry only) |

## Architecture

```
┌─────────────┐       ┌──────────────────┐       ┌──────────┐
│  React 18   │ ───→  │ ASP.NET Core 8   │ ───→  │  MSSQL   │
│  localhost:3000│     │  localhost:5000  │       │ GatePassDB│
└─────────────┘       └──────────────────┘       └──────────┘
```

## Project Structure

```
gate-pass/
├── backend/
│   ├── Controllers/          # API controllers
│   │   ├── GatePassController.cs   # 12 CRUD + verification endpoints
│   │   └── AdminController.cs      # Database reset endpoint
│   ├── Data/                 # EF Core DbContext
│   ├── DTOs/                 # Request/response data transfer objects
│   ├── Middleware/           # Global error logging middleware
│   ├── Models/               # Entity models (GatePass, ErrorLog, PassStatus)
│   ├── Services/             # Business logic + error logger
│   ├── Properties/           # Launch settings (port 5000)
│   ├── Program.cs            # App entry point + DI configuration
│   └── appsettings.json      # Connection strings + logging config
├── database/
│   └── schema.sql            # Full MSSQL schema (tables, indexes, SPs)
├── frontend/
│   ├── public/index.html     # HTML shell with CSS animations
│   └── src/
│       ├── App.jsx           # Root app: portal selection + navigation
│       ├── config.js         # API base URL configuration
│       ├── services/api.js   # HTTP client wrapper (all endpoints)
│       ├── hooks/useApi.js   # Generic async data-fetching hook
│       └── components/
│           ├── common/       # Toast, ConfirmDialog, ErrorBoundary, SkeletonCard, StatusBadge
│           ├── Student/      # StudentDashboard, OutingRequestForm, PassHistory
│           ├── Warden/       # WardenDashboard, PendingQueue, ArchivedRecords, RejectModal
│           └── Guard/        # GuardDashboard (pass verification)
└── README.md
```

## Features

### Three Portals

| Portal | Role | Key Actions |
|--------|------|-------------|
| **Student** | Request outings | Submit pass request, view history, see active pass status |
| **Warden** | Approve/Reject | Review pending queue, approve with confirmation, reject with reason |
| **Security Guard** | Verify passes | Verify student identity against approved passes at gate |

### Student Portal
- Student ID login (no password required)
- New outing request form with:
  - Room number, destination, purpose category (Weekend Home Visit / Local Shopping / Medical Emergency / Other)
  - Departure and return datetime pickers
  - Client-side validation (departure must be in future, return must be after departure)
- Active pass banner — if a pass is PENDING or APPROVED, blocks new submissions
- Pass history list with status badges, approval/rejection details, staggered fade-in animation
- Skeleton loading states, empty state with icon
- Status indicator: "Inside Campus" (green) / "On Active Outing" (red)

### Warden Portal
- **Pending Queue**: Card grid showing all PENDING passes, sorted by departure time
- **Auto-refresh**: Polls every 10 seconds, with manual "Refresh Now" button
- **Approve**: Two-step confirmation dialog, then approve via API
- **Reject**: Modal with mandatory rejection reason textarea
- **Archived Records**: Full HTML table of APPROVED/REJECTED passes with:
  - Search by student roll number
  - Color-coded rows (green = approved, pink = rejected)
  - Record count footer
- Tab navigation with badge counts
- Staggered fade-in animations

### Security Guard Portal
- Single input for student roll number
- Verify button hits `GET /api/gatepass/verify/{studentId}`
- Result card with:
  - Color-coded border (green = valid, yellow = pending, red = invalid/expired)
  - Status icon (checkmark / hourglass / cross)
  - Full pass details: student, room, destination, purpose, departure, return, status, approval time

### Common Components
- **Toast Notifications**: Green/red/blue/yellow messages, slide-in animation, 4-second auto-dismiss, stackable
- **Confirm Dialog**: Reusable modal with danger/primary variants, overlay click-to-close
- **Error Boundary**: Catches render errors, shows "Something went wrong" with reload button
- **Skeleton Loaders**: Card and table variants with gradient pulse animation
- **Status Badge**: Color-coded pill (PENDING=yellow, APPROVED=green, REJECTED=red)

### Database Reset (Testing)
- "Reset Database" button on portal selection screen and navbar
- Two-step danger confirmation dialog
- Deletes all rows from GatePasses and ErrorLogs, reseeds identity counter
- Endpoint: `POST /api/admin/reset`

## State Machine

```
Submit → [PENDING] → Approve → [APPROVED]
                  ↘ Reject  → [REJECTED]
```

- Only one active pass (PENDING or APPROVED) allowed per student at a time
- Overlap prevention enforced at both application layer and database (unique filtered index)
- Passes cannot be modified after creation
- Approvals and rejections are final (no undo)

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
| GET | `/gatepass/verify/{studentId}` | Guard pass verification |
| GET | `/gatepass/{id}` | Get pass by ID |
| POST | `/gatepass` | Create new pass request |
| PATCH | `/gatepass/{id}/approve` | Approve a pass |
| PATCH | `/gatepass/{id}/reject` | Reject a pass (requires body: `{rejectionReason}`) |
| GET | `/gatepass/logs` | List error log files |
| GET | `/gatepass/logs/{fileName}` | Get log file content |

### Admin Controller (`/admin`)

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/admin/reset` | Delete all passes and reset identity counter |

## Database Schema

### GatePasses Table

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
| RejectionReason | VARCHAR(200) (nullable) | Rejection reason |

### ErrorLogs Table

| Column | Type | Notes |
|--------|------|-------|
| ErrorId | INT (PK, IDENTITY) | Auto-increment |
| Timestamp | DATETIME | When error occurred |
| Level | VARCHAR(20) | ERROR or WARN |
| Message | VARCHAR(MAX) | Error description |
| StackTrace | VARCHAR(MAX) (nullable) | Full stack trace |
| Source, RequestPath, RequestMethod, UserAgent, IpAddress | Metadata |

### Key Constraints
- **Unique filtered index** on `StudentId WHERE Status IN ('PENDING', 'APPROVED')` — prevents overlapping active passes
- **Check constraint**: `InboundAt > OutboundAt`
- **Check constraint**: Rejection reason is required when status is REJECTED

## Stored Procedures

- `sp_SubmitGatePass` — Inserts pass with overlap check
- `sp_ApproveGatePass` — Approves a PENDING pass
- `sp_RejectGatePass` — Rejects a PENDING pass with reason

## Error Handling

- **Global middleware**: Catches unhandled exceptions, returns JSON 500 with request ID
- **Dual-channel logging**: Errors written to both daily log files (`logs/error-YYYY-MM-DD.log`) and `ErrorLogs` database table
- **Client-side**: Custom `ApiError` class, `useApi` hook with centralized loading/error state, ErrorBoundary for render errors, toast notifications for user-facing errors

## Setup

### Prerequisites
- Node.js 16+
- .NET 8 SDK
- SQL Server (local or remote)

### 1. Database
Run `database/schema.sql` against your SQL Server instance to create the database, tables, indexes, and stored procedures.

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
# Set REACT_APP_API_URL env var if backend is not on localhost:5000
npm start
```

The app opens at `http://localhost:3000`.

## Animations & UX
- `fadeIn`: Cards, modals, and list items fade in with slight upward translation
- `slideIn`: Toast notifications slide in from the right
- `pulse`: Skeleton loaders pulse with gradient animation
- Staggered delays for lists (cards/rows fade in sequentially)

## Logging

The backend generates daily error logs in `backend/logs/`. These are also exposed via the API at `GET /api/gatepass/logs` and viewable per-file at `GET /api/gatepass/logs/{fileName}`.
