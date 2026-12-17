# EventSphere Management — Expo & Trade Show Management System

**EventSphere Management** is a full-stack Expo and Trade Show Operations Platform built with React, Tailwind CSS, Node.js, Express, MongoDB (Mongoose), JWT authentication, bcrypt password hashing, Recharts analytics, and React Router DOM.

---

## 1. Architecture & Folder Structure

```text
/
├── server.ts                       # Express + Vite server entry point (Port 3000)
├── backend/
│   ├── config/
│   │   └── db.ts                   # MongoDB Mongoose connector + persistent store adapter
│   ├── models/
│   │   └── schemas.ts              # 12 Mongoose schemas & indexes
│   ├── controllers/
│   │   ├── authController.ts       # Register, Login, Logout, Reset Password, Profile
│   │   ├── expoController.ts       # Expos CRUD, Analytics, CSV Export
│   │   ├── exhibitorController.ts  # Exhibitor profiles, Applications, Floor Plan Booths
│   │   ├── attendeeController.ts   # Sessions, Workshops, Registrations, Bookmarks
│   │   └── commController.ts       # Messages, Notifications, Feedback, File Uploads
│   ├── middleware/
│   │   ├── auth.ts                 # JWT bearer auth, RBAC authorize(), rate limiter
│   │   └── upload.ts               # Multer secure upload (allowlist + 2MB cap)
│   ├── routes/
│   │   └── index.ts                # REST API routes (/api/*)
│   └── utils/
│       ├── notifications.ts        # Event-driven notification helper
│       ├── security.ts             # JWT helpers, input sanitization, URL safety
│       └── seed.ts                 # Idempotent demo data seeder
├── src/
│   ├── components/                 # ConfirmDialog, FloorPlanGrid, StatusText
│   ├── context/                    # AuthContext (in-memory JWT + notifications)
│   ├── hooks/                      # useDebounce
│   ├── layouts/                    # DashboardLayout (Navy sidebar + top bar)
│   ├── pages/
│   │   ├── admin/                  # Overview, Expos, Exhibitors, Booths, Schedule, Analytics
│   │   ├── exhibitor/              # Expo Applications, Interactive Booths, Profile
│   │   ├── attendee/               # Discover Expos, Registrations, Exhibitor Directory, Schedule
│   │   └── shared/                 # MessagesPage, FeedbackPage, ProfilePage
│   ├── routes/                     # AppRoutes with role-based ProtectedRoute
│   ├── services/                   # API client, upload helper, CSV download helper
│   └── types/                      # Shared TypeScript interfaces
└── .env.example                    # Environment configuration template
```

---

## 2. Database Collections (MongoDB / Mongoose)

All 12 collections are defined in `backend/models/schemas.ts` with validation, unique indexes, ObjectId references, and timestamps (`createdAt`, `updatedAt`):

1. `Users` — Credentials, role (`admin`, `organizer`, `exhibitor`, `attendee`), reset token
2. `Expos` — Event details, venue, dates, capacity, status (`draft`, `published`, `ongoing`, `completed`, `cancelled`)
3. `Exhibitors` — Company profiles, industry, products/services, logo, compliance documents
4. `Attendees` — Delegate profiles and interests
5. `Booths` — Floor plan grid coordinates (`row`, `col`), size, category, price, status (`available`, `reserved`, `booked`), assigned exhibitor
6. `Applications` — Exhibitor expo applications (`pending`, `approved`, `rejected`)
7. `Registrations` — Attendee expo & workshop passes with unique `ticketCode`
8. `Sessions` — Keynotes and workshops with speaker, room, date, time, capacity
9. `Messages` — Inquiries, appointment requests, and direct messages
10. `Notifications` — Real-time workflow notifications with unread tracking
11. `Feedback` — Ratings, bug reports, and support tickets with admin responses
12. `Bookmarks` — Attendee bookmarked sessions

---

## 3. Installation & Setup

### Prerequisites
- **Node.js** 20+
- **MongoDB** (Local Community Server `mongodb://127.0.0.1:27017/eventsphere` or MongoDB Atlas)

### Steps
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables by copying `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Set your MongoDB connection string in `.env`:
   ```env
   MONGODB_URI="mongodb://127.0.0.1:27017/eventsphere"
   ```
   *(If `MONGODB_URI` is left empty, EventSphere runs on the built-in persistent local document store at `backend/data/eventsphere-db.json`.)*
3. Start the full-stack server (Express API + Vite React frontend on port 3000):
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   npm start
   ```

---

## 4. Demo Login Credentials

The database seeds sample accounts on first startup (all passwords hashed with `bcryptjs`):

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@eventsphere.com` | `Admin@123` |
| **Organizer** | `organizer@eventsphere.com` | `Organizer@123` |
| **Exhibitor** | `exhibitor@eventsphere.com` | `Exhibitor@123` |
| **Attendee** | `attendee@eventsphere.com` | `Attendee@123` |

---

## 5. Demonstration Walkthrough Plan

1. **Public Landing Portal (`/`)**: Showcase upcoming published expos, featured exhibitors, and keynote sessions pulled live from the database.
2. **Authentication & Role Security (`/auth`)**: Demonstrate creating a new account, password recovery/reset, and signing in across Admin, Exhibitor, and Attendee roles.
3. **Admin & Organizer Console (`/admin/overview`)**:
   - Inspect live KPI cards and Recharts registration/expo performance graphs.
   - Create/Edit/Publish an Expo in **Expo Events** (auto-generates a 12-booth floor plan).
   - Review a pending exhibitor application in **Exhibitors** and assign a booth.
   - Manage the interactive **Booth Floor Plan** (Available Green / Reserved Yellow / Booked Red) and export the **CSV Analytics Report**.
4. **Exhibitor Portal (`/exhibitor/expos`)**:
   - Update company profile, products list, and upload logo/PDF documents.
   - Apply for an expo and reserve an available green booth on the floor plan while verifying duplicate booking prevention.
5. **Attendee Portal (`/attendee/discover`)**:
   - Filter expos by category/city, register for an expo to receive a confirmation ticket code, bookmark sessions in **Event Schedule**, and send an appointment request in **Exhibitor Directory**.
6. **Notifications, Messaging & Support (`/messages`, `/feedback`)**:
   - Verify unread notification badge updates, read/reply to messages, and submit/resolve a feedback ticket as Admin.
