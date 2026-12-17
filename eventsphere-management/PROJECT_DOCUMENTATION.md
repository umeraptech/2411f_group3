# EventSphere Management — Aptech eProject Complete Documentation

## 1. Project Overview & Problem Statement
Large-scale trade shows, conventions, and industry expos require tight coordination across event organizers, corporate exhibitors, and attending delegates. Traditional spreadsheet-driven workflows lead to double-booked exhibition booths, delayed exhibitor approvals, fragmented session schedules, and limited operational visibility.

**EventSphere Management** solves these challenges with an integrated, role-based web platform featuring:
- Automated exhibition floor plan management with real-time duplicate-booking prevention.
- Multi-role dashboards tailored to **Admins**, **Organizers**, **Exhibitors**, and **Attendees**.
- Live analytics charts and one-click CSV reporting for management reviews.
- Direct in-app messaging, appointment scheduling, notifications, and support ticketing.

---

## 2. Technology Stack
| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite | Component-driven SPA interface |
| **Styling** | Tailwind CSS v4 | Responsive SaaS UI layout & typography |
| **Routing** | React Router DOM | Role-protected client-side navigation |
| **Charts & Icons** | Recharts, Lucide React | Interactive analytics & interface icons |
| **Notifications** | React Hot Toast | Real-time action feedback toasts |
| **Backend** | Node.js, Express.js | RESTful API & Vite middleware server |
| **Database** | MongoDB + Mongoose ODM | 12-collection persistent data layer |
| **Security** | JWT, bcryptjs, express-rate-limit, Multer | Auth, password hashing, RBAC, safe uploads |

---

## 3. Database Design (12 MongoDB Collections)

All schemas are defined in `backend/models/schemas.ts`, and pre-populated database exports are included in `database/collections/*.json` and `backend/data/eventsphere-db.json`.

1. **Users**: `_id`, `fullName`, `email` (unique), `phone`, `companyName`, `passwordHash`, `role` (`admin` | `organizer` | `exhibitor` | `attendee`), `avatarUrl`, `resetToken`, `resetTokenExpires`, `createdAt`, `updatedAt`
2. **Expos**: `_id`, `title`, `description`, `theme`, `category`, `startDate`, `endDate`, `location`, `venue`, `bannerUrl`, `registrationDeadline`, `maxAttendees`, `status` (`draft` | `published` | `ongoing` | `completed` | `cancelled`), `createdBy`
3. **Exhibitors**: `_id`, `userId` (ref User), `companyName`, `companyEmail`, `contactNumber`, `companyAddress`, `industryCategory`, `productsServices[]`, `description`, `logoUrl`, `documents[]`, `verified`
4. **Attendees**: `_id`, `userId` (ref User), `fullName`, `email`, `phone`, `companyName`, `jobTitle`, `interests[]`
5. **Booths**: `_id`, `expoId` (ref Expo), `boothNumber` (unique per expo), `size`, `category`, `price`, `status` (`available` | `reserved` | `booked`), `row`, `col`, `assignedExhibitorId`, `assignedCompanyName`
6. **Applications**: `_id`, `expoId`, `exhibitorId`, `userId`, `companyName`, `preferredBoothId`, `productsShowcase`, `notes`, `status` (`pending` | `approved` | `rejected`), `reviewedBy`, `reviewNotes`
7. **Registrations**: `_id`, `expoId`, `userId`, `attendeeId`, `sessionId`, `registrationType` (`expo` | `workshop`), `ticketCode` (unique), `status` (`confirmed` | `cancelled`)
8. **Sessions**: `_id`, `expoId`, `title`, `description`, `speakerName`, `speakerRole`, `topic`, `date`, `startTime`, `endTime`, `location`, `isWorkshop`, `capacity`
9. **Messages**: `_id`, `senderId`, `senderName`, `senderRole`, `recipientId`, `recipientName`, `recipientRole`, `expoId`, `subject`, `body`, `type` (`inquiry` | `appointment` | `direct`), `requestedDate`, `read`
10. **Notifications**: `_id`, `userId`, `title`, `message`, `category`, `read`, `link`
11. **Feedback**: `_id`, `userId`, `userName`, `userRole`, `expoId`, `subject`, `category` (`feedback` | `bug` | `support`), `rating`, `message`, `adminResponse`, `status` (`open` | `in_progress` | `resolved`)
12. **Bookmarks**: `_id`, `userId`, `sessionId`, `expoId`

---

## 4. Role Permissions Matrix

| Feature | Admin | Organizer | Exhibitor | Attendee |
| :--- | :---: | :---: | :---: | :---: |
| Overview KPIs, Analytics & CSV Export | Yes | Yes | — | — |
| Create / Edit / Publish / Delete Expos | Yes | Yes | — | — |
| Approve / Reject Exhibitor Applications | Yes | Yes | — | — |
| Assign / Edit Floor Plan Booths | Yes | Yes | — | — |
| Create / Edit / Delete Sessions & Workshops | Yes | Yes | — | — |
| Company Profile & Document Uploads | — | — | Yes | — |
| Apply for Expos & Reserve Available Booths | — | — | Yes | — |
| Discover & Register for Expos / Workshops | — | — | — | Yes |
| Search Exhibitors & Book Appointments | — | — | — | Yes |
| Bookmark Sessions & Receive Reminders | — | — | Yes | Yes |
| Direct Messaging & Feedback Submission | Yes | Yes | Yes | Yes |
| Respond & Resolve Feedback Tickets | Yes | Yes | — | — |

---

## 5. REST API Reference
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PATCH /api/auth/me`, `GET /api/auth/contacts`
- **Expos & Analytics**: `GET /api/expos`, `GET /api/expos/:id`, `POST /api/expos`, `PUT /api/expos/:id`, `PATCH /api/expos/:id/status`, `DELETE /api/expos/:id`, `GET /api/analytics/overview`, `GET /api/analytics/export-csv`
- **Exhibitors & Booths**: `GET /api/exhibitors`, `GET /api/exhibitors/me`, `PUT /api/exhibitors/me`, `DELETE /api/exhibitors/:id`, `GET /api/applications`, `POST /api/applications`, `PATCH /api/applications/:id/review`, `GET /api/booths`, `POST /api/booths`, `PATCH /api/booths/:id/assign`, `POST /api/booths/:id/book`
- **Schedule, Registrations & Bookmarks**: `GET /api/sessions`, `POST /api/sessions`, `PUT /api/sessions/:id`, `DELETE /api/sessions/:id`, `GET /api/registrations/me`, `POST /api/registrations`, `PATCH /api/registrations/:id/cancel`, `GET /api/bookmarks/me`, `POST /api/bookmarks/toggle`
- **Communication & Support**: `GET /api/messages`, `POST /api/messages`, `PATCH /api/messages/:id/read`, `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all`, `GET /api/feedback`, `POST /api/feedback`, `PATCH /api/feedback/:id`, `POST /api/upload`

---

## 6. Database Setup & Execution Guide

### Option A — Run Immediately (Pre-loaded Database Included)
The project ships with a pre-seeded database (`backend/data/eventsphere-db.json`) and runs out of the box without extra database installation:
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

### Option B — Connect to Local MongoDB or MongoDB Atlas
1. Copy `.env.example` to `.env` and set your MongoDB URI:
   ```env
   MONGODB_URI="mongodb://127.0.0.1:27017/eventsphere"
   ```
2. Seed MongoDB automatically (or import `database/collections/*.json` via MongoDB Compass / `database/import_mongodb.sh`):
   ```bash
   npm run db:seed
   npm run dev
   ```

---

## 7. Demo Credentials
- **Admin**: `admin@eventsphere.com` / `Admin@123`
- **Organizer**: `organizer@eventsphere.com` / `Organizer@123`
- **Exhibitor**: `exhibitor@eventsphere.com` / `Exhibitor@123`
- **Attendee**: `attendee@eventsphere.com` / `Attendee@123`

---

## 8. Demonstration Video Script (5-Minute Walkthrough)
1. **0:00–0:45 — Introduction & Public Portal**: Open `/`, explain the problem solved by EventSphere Management, and show live published expos, exhibitors, and keynote tracks.
2. **0:45–1:30 — Authentication & Security**: Open `/auth`, register a new user or demonstrate forgot/reset password, then sign in using the Admin demo account.
3. **1:30–2:45 — Admin Operations**: Walk through KPI cards and Recharts graphs in `/admin/overview`, create or edit an Expo in `/admin/expos`, approve an Exhibitor application in `/admin/exhibitors`, inspect the color-coded floor plan in `/admin/booths`, and download the CSV report in `/admin/analytics`.
4. **2:45–3:45 — Exhibitor Portal**: Sign in as Exhibitor, update company profile/products in `/exhibitor/profile`, apply to an expo in `/exhibitor/expos`, and reserve an available green booth in `/exhibitor/booths`.
5. **3:45–4:45 — Attendee Experience**: Sign in as Attendee, filter expos and register in `/attendee/discover`, view digital ticket codes in `/attendee/registrations`, bookmark a session in `/attendee/schedule`, and request a booth appointment in `/attendee/exhibitors`.
6. **4:45–5:00 — Notifications, Messaging & Support**: Show live unread notification count, reply to a message in `/messages`, and submit/resolve a feedback ticket in `/feedback`.
