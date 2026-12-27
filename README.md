# 🩸 RoktoBondhu — Blood Donation Platform

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb)
![License](https://img.shields.io/badge/License-Not%20specified-lightgrey)

RoktoBondhu is a full-stack web platform that helps people find blood donors, publish and manage donation requests, and support donation campaigns. It provides public donor search and request listings, role-based dashboards, Stripe test-mode funding, and an AI assistant for general blood donation information.

## 📖 Project Overview

The application pairs a Next.js frontend with a versioned Express API. Users can search donors by blood group and location, browse pending requests, and use authenticated dashboards to manage profiles and donation workflows. API authorization supports Better Auth session cookies and Bearer Tokens, with application roles enforced by protected routes.

## ✨ Key Features

- Donor registration, email/password sign-in, profile view and update, and avatar upload.
- Public donor search by blood group, district, and upazila.
- Public listing of pending blood donation requests and authenticated request details.
- Donation request creation and management with `pending`, `inprogress`, `done`, and `canceled` statuses.
- Donor interest confirmation and role-specific request workflows.
- Donor, volunteer, and admin dashboards with funding information and dashboard statistics.
- Stripe test-mode funding checkout with server-side status verification and a webhook.
- Streaming AI chatbot for blood donation eligibility, preparation, process, and aftercare.
- Responsive public pages and dashboards.

## 👥 User Roles & Permissions

| Role | Implemented capabilities |
|---|---|
| **Donor** | Update their profile; create, view, edit, and delete their own requests; browse pending requests; express interest in a request. |
| **Volunteer** | View the request work queue and update request statuses; view volunteer dashboard funding information. |
| **Admin** | View and manage users and roles, access dashboard statistics and funding information, and manage donation requests. |

Protected actions are checked by the API using the authenticated profile and role. Exact permissions are enforced by backend routes and services.

## 🧰 Technology Stack

| Area | Technologies |
|---|---|
| Frontend | Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui (Base UI), Recharts |
| Backend | Node.js, Express 5, TypeScript |
| Database | MongoDB, Mongoose; Better Auth MongoDB adapter for authentication data |
| Authentication | Better Auth email/password session cookies, Bearer Token JWT verification, role-based access control |
| Integrations | Stripe (test mode), ImageBB (avatars), Google Gemini API (chatbot) |
| Validation | Zod |

## 🖼️ Screenshots

Screenshots currently available in the client assets:

| Preview | Preview |
|---|---|
| ![RoktoBondhu screenshot 1](./client/src/assets/Screenshot%202026-12-22%20034314.png) | ![RoktoBondhu screenshot 2](./client/src/assets/Screenshot%202026-12-22%20034327.png) |
| ![RoktoBondhu screenshot 3](./client/src/assets/Screenshot%202026-12-22%20034337.png) |  |

## ⚙️ Installation & Setup

### Prerequisites

- Node.js and npm
- A MongoDB connection string
- Credentials for the configured Better Auth, ImageBB, Stripe test-mode, and Google Gemini integrations

### Install dependencies

```bash
git clone https://github.com/fayzur030/blood-donor-platform.git
cd blood-donor-platform

cd client
npm install

cd ../server
npm install
```

Create local environment files from the committed examples:

```bash
# From the repository root
cp client/.env.example client/.env.local
cp server/.env.example server/.env
```

On Windows PowerShell, use `Copy-Item client/.env.example client/.env.local` and `Copy-Item server/.env.example server/.env` instead.

Fill in the local values described below. The server validates its required integration credentials at startup. `BETTER_AUTH_SECRET` must be at least 32 characters, and Stripe variables must be for test mode.

## 🔐 Environment Variables

Variable names are taken from the environment examples and runtime configuration. Replace placeholders locally; never commit real credentials.

### `client/.env.local`

| Variable | Example placeholder |
|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:5000/api/v1` |

### `server/.env`

| Variable | Example placeholder |
|---|---|
| `PORT` | `5000` |
| `NODE_ENV` | `development` |
| `CLIENT_URL` | `http://localhost:3000` |
| `MONGODB_URI` | `<mongodb-connection-string>` |
| `BETTER_AUTH_SECRET` | `<long-random-secret-at-least-32-characters>` |
| `BETTER_AUTH_URL` | `http://localhost:5000` |
| `IMAGEBB_API_KEY` | `<imagebb-api-key>` |
| `STRIPE_SECRET_KEY` | `<stripe-test-secret-key>` |
| `STRIPE_WEBHOOK_SECRET` | `<stripe-webhook-signing-secret>` |
| `AI_API_KEY` | `<google-gemini-api-key>` |

`PORT`, `NODE_ENV`, `CLIENT_URL`, and `BETTER_AUTH_URL` have development defaults in the server configuration. The integration credentials and MongoDB URI are required.

## 🚀 How to Run Locally

Start the API and frontend in separate terminals from the repository root.

**Terminal 1 — API**

```bash
cd server
npm run dev
```

The API runs on port `5000` by default.

**Terminal 2 — frontend**

```bash
cd client
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The frontend's default API base URL is `http://localhost:5000/api/v1`.

Available package scripts:

| Directory | Command | Purpose |
|---|---|---|
| `client` | `npm run dev` | Start the Next.js development server |
| `client` | `npm run build` | Build the frontend |
| `client` | `npm run start` | Serve the production build |
| `client` | `npm run lint` | Run ESLint |
| `server` | `npm run dev` | Start the API with file watching |
| `server` | `npm run build` | Compile TypeScript to `dist/` |
| `server` | `npm run start` | Start the compiled API |

## 🔌 API Overview

REST endpoints use the `/api/v1` base path. Protected routes accept either a Better Auth session cookie or an `Authorization: Bearer <token>` header. The server applies role checks to protected operations. Better Auth endpoints are mounted at `/api/v1/auth`.

| Base path | Purpose |
|---|---|
| `/api/v1/health` | Health check |
| `/api/v1/users` | Avatar upload, registration, and authenticated profile read/update |
| `/api/v1/donors` | Donor search |
| `/api/v1/donations` | Pending and authenticated request listing, request details and CRUD, donor interest, and status updates |
| `/api/v1/funding` | Funding history, checkout, checkout status, and cancellation |
| `/api/v1/funding/webhook` | Stripe webhook for payment events |
| `/api/v1/dashboard` | Volunteer dashboard data |
| `/api/v1/admin` | Admin dashboard statistics, user listing, role updates, and account status updates |
| `/api/v1/reports` | Authenticated report submission |
| `/api/v1/admin/reports` | Admin report listing and status updates |
| `/api/v1/notifications` | Authenticated notification listing, unread count, and read-status updates |
| `/api/v1/chatbot` | Chatbot messages |

### Reports and Notifications endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/v1/reports` | Submit a report |
| `GET` | `/api/v1/admin/reports` | List reports (admin only) |
| `PATCH` | `/api/v1/admin/reports/:id/status` | Update a report status (admin only) |
| `GET` | `/api/v1/notifications` | List the current user's notifications |
| `GET` | `/api/v1/notifications/unread-count` | Get the current user's unread notification count |
| `PATCH` | `/api/v1/notifications/read-all` | Mark all current-user notifications as read |
| `PATCH` | `/api/v1/notifications/:id/read` | Mark one notification as read |

## 🗂️ Project Folder Structure

```text
.
├── client/
│   ├── src/
│   │   ├── app/          # App Router pages and layouts
│   │   ├── components/   # Shared, layout, home, auth, and UI components
│   │   ├── features/     # Auth, donors, donations, funding, dashboards, chatbot
│   │   ├── lib/          # API, auth client, and shared utilities
│   │   └── types/        # Frontend TypeScript types
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/       # Database, auth, environment, and integrations
│   │   ├── middlewares/  # Authentication, rate limiting, error handling
│   │   ├── modules/      # Users, donors, donations, funding, admin, dashboard, chatbot
│   │   ├── shared/       # Shared location data
│   │   └── utils/        # Pagination and blood-group helpers
│   ├── tests/
│   └── package.json
├── docs/                 # Requirements, architecture, and design-system docs
└── README.md
```

## 🌐 Live Demo & Repository

- **Live client:** [https://rokto-bondhu-client.vercel.app](https://rokto-bondhu-client.vercel.app)
- **Live server:** [https://rokto-bondhu-server.vercel.app](https://rokto-bondhu-server.vercel.app)
- **Live API base:** [https://rokto-bondhu-server.vercel.app/api/v1](https://rokto-bondhu-server.vercel.app/api/v1)
- **GitHub repository:** [fayzur030/blood-donor-platform](https://github.com/fayzur030/blood-donor-platform)

## 🛣️ Future Improvements

Possible follow-up work identified in project requirements includes email verification, password recovery, and downloadable donor search results. These are not described as current features.

## ✍️ Author

**Md. Fayzur Rahman** — [GitHub profile](https://github.com/fayzur030)
