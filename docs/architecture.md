# Blood Donation Platform — Architecture

**Status:** Architecture plan for an independent real-world software project.  
**Labels:** **Confirmed** means selected for this project. **Proposed** means a planning choice. **Open** means the behavior requires a product or deployment decision.

## 1. Architecture Overview

**Confirmed:** A TypeScript Next.js App Router frontend communicates with a TypeScript Express 5 API. MongoDB is the shared database. Better Auth owns authentication data through its official MongoDB adapter; Mongoose owns application data. Stripe test mode, ImageBB, and an AI API provide external services.

**Proposed:** Keep Next.js and Express as separate deployable applications. Host Better Auth's server handler with Express and expose it to the frontend through the API origin or a configured trusted origin. Mount the documented auth handler before `express.json()`. Use Better Auth's JWT plugin for API bearer tokens; Express validates signature and standard claims against JWKS, then reads the current application profile to enforce current account status and role.

The frontend calls Express for application data. Better Auth endpoints handle Email & Password registration and login, session management, and JWT issuance. Do not require email verification and do not provide forgot-password or password-reset flows in the initial version. Better Auth owns name, email, password/authentication credentials, sessions, and accounts. Mongoose models handle the application Profile, donation requests, and funding records. The Mongoose Profile is authoritative for application role and account status; do not duplicate those as authoritative Better Auth fields.

**Open:** Whether Next.js and Express share a public origin, and where Better Auth's handler is hosted, must be decided against the deployment provider and cookie/CORS setup.

## 2. Technology Stack and Reasons

| Layer | Status and technology | Reason |
|---|---|---|
| Frontend | **Confirmed:** Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui | User-confirmed stack; App Router supports public pages and role dashboards. |
| Backend | **Confirmed:** Node.js, Express.js 5, TypeScript, modular pattern | Selected backend stack and modular architecture. |
| Application data | **Confirmed:** MongoDB and Mongoose | Mongoose manages application-owned models and operations. |
| Authentication storage | **Confirmed:** Better Auth official MongoDB adapter | Adapter stores Better Auth data using the MongoDB driver. |
| Validation | **Confirmed:** Zod | User-confirmed runtime validation choice. |
| Authorization | **Confirmed:** JWT and RBAC | Backend authorization requires token verification and role-based permission checks. |
| Payments | **Confirmed:** Stripe test mode | Stripe test mode supports development and payment-flow validation. |
| Avatar hosting | **Confirmed:** ImageBB | Selected project requirement. |
| Chatbot | **Confirmed:** AI API | An AI API is required; vendor remains open. |
| JWT verification library | **Proposed:** standards-compatible JOSE verifier such as `jose` | Official Better Auth JWT documentation demonstrates remote JWKS verification with `jose`. Package/version selection remains for implementation. |

Backend learning references: [Express.js with TypeScript](https://medium.com/@nazmus-sakib/how-to-set-up-an-express-js-backend-with-typescript-a-complete-guide-ebe6a0bac603?postPublishedType=repub) and [MongoDB with Mongoose in Express.js and TypeScript](https://medium.com/@nazmus-sakib/how-to-connect-mongodb-with-mongoose-in-express-js-and-typescript-a-complete-guide-12b27a950a59). Adapt their concepts to this project architecture and requirements; they are guidance, not prescriptive templates.

## 3. Frontend Architecture

**Proposed:** Organize the frontend around App Router route groups and feature components. Use server-rendered pages for public content where practical, and client components for interactive forms, search submission, modal confirmation, charts, and chatbot messaging. Put API request helpers and Better Auth client setup in `lib/`. Keep shadcn/ui primitives separate from blood-donation feature components.

Use a typed API client wrapper to call Express, attach the short-lived JWT bearer token where the API requires it, and normalize API errors for the UI. Frontend route guards and hidden buttons are usability controls only; the backend remains authoritative for authorization.

## 4. Frontend Folder Structure

**Proposed planning structure; no files are created here.**

```text
client/
  src/
    app/
      (public)/
        page.tsx
        search/page.tsx
        donation-requests/page.tsx
        donation-requests/[id]/page.tsx
        funding/page.tsx
        login/page.tsx
        register/page.tsx
      dashboard/
        layout.tsx
        donor/...
        volunteer/...
        admin/...
    components/
      ui/                          # shadcn/ui primitives
      layout/
      shared/
    features/
      auth/
      donors/
      donation-requests/
      funding/
      chatbot/
      dashboards/
    lib/
      auth-client.ts
      api-client.ts
      utils.ts
    types/
```

**Open:** Exact repository layout (monorepo or separate client/server repositories) is unspecified. The client and server may be maintained as separate repositories or within a monorepo; this tree depicts separate application roots.

## 5. Backend Modular Architecture

**Confirmed:** Express 5, TypeScript, MongoDB, Mongoose, modular pattern. Every backend feature module must follow the four-layer structure below:

1. **Model** — Database schema and model definitions (`*.model.ts`).
2. **Route** — API endpoint definitions and middleware attachment (`*.route.ts`).
3. **Controller** — Handles HTTP requests and responses (`*.controller.ts`).
4. **Service** — Contains business logic and database operations (`*.service.ts`).

**Confirmed request flow:**

```text
Frontend → Route → Controller → Service → Model → MongoDB
```

Authentication/RBAC and validation middleware attach at the route layer as applicable. Keep cross-cutting configuration in `config`, reusable middleware in `middlewares`, and small shared utilities in `utils`. Avoid a repository layer and unnecessary abstractions.

**Confirmed module folder structure example:**

```text
modules/
└── donations/
    ├── donation.model.ts
    ├── donation.route.ts
    ├── donation.controller.ts
    └── donation.service.ts
```

**Confirmed Mongoose development guideline:** Use Mongoose at a beginner-friendly basic level that a MERN Stack beginner can maintain and understand. Keep schemas and models simple, use basic CRUD methods and straightforward queries, and use simple schema validation. Use direct references or string IDs where needed, add only necessary indexes, and keep models within the existing feature modules. Avoid Repository Pattern, complex aggregation pipelines, advanced Mongoose middleware/hooks, complex transactions, unnecessary plugins, and over-engineered database abstractions. This guideline does not change the selected technology stack.

**Proposed REST routing convention:** `/api/v1` is the global base path for every backend REST endpoint, including application modules, Better Auth's mounted handler, and the Stripe webhook. Express mounts each module's routes below this prefix (for example, `/api/v1/donations`). Do not introduce unversioned REST routes. Provider callbacks remain under the same base path but authenticate using provider signature verification rather than a user JWT.

Better Auth's handler and payment webhook route need request bodies preserved as required by their integrations. Mount these before generic JSON parsing when required, then mount normal API parsing and routes.

## 6. Backend Folder Structure

**Proposed planning structure for the backend.** Feature modules follow the four-layer file convention described in Section 5 (model, route, controller, service).

```text
server/
  src/
    config/                        # environment, MongoDB/Mongoose, Better Auth, providers
    modules/
      users/                       # user-facing profile and auth-related operations
      donors/                      # donor search
      donations/                   # donation-request operations
      funding/                     # funding operations and Stripe webhook
      admin/                       # admin-only user/request management
      dashboard/                   # aggregate read operations
      chatbot/                     # route, controller, service; no persistent model unless needed
    middlewares/                   # authenticate, authorize, validate, not-found, error handler
    utils/                         # small shared helpers and response/error types
    app.ts                         # Express configuration and route mounting
    server.ts                      # startup, database connection, graceful shutdown
```

The `users` module must not duplicate Better Auth's user collection. Admin operations should use a documented Better Auth user-management path or a deliberately defined integration. Application profiles remain Mongoose-owned.

## 7. MongoDB and Mongoose Architecture

**Confirmed:** Better Auth's official MongoDB adapter and Mongoose connect to the same MongoDB database. The adapter is not assumed to use Mongoose: official documentation shows a MongoDB `MongoClient`/`Db` interface. Mongoose is separately used for application models.

**Confirmed ownership:** Better Auth's collections own authentication data: name, email, password/authentication credentials, sessions, and accounts. Mongoose owns application collections, including Profile fields `authUserId`, blood group, district, upazila, role, and account status. Do not create Mongoose models for Better Auth-owned collections or write to those collections through Mongoose. Do not create authoritative Better Auth role/status fields.

**Proposed:** Configure both connections to the same database name. Keep collection ownership explicit and avoid cross-owner writes.

**Confirmed Mongoose usage level:** Use easy-to-understand schemas/models, basic CRUD, simple schema validation, straightforward database queries, simple references or string IDs, and only necessary indexes. The unique Profile `authUserId` index is required; other indexes should be added only for clear query or uniqueness needs. Keep model files in their feature modules. Do not introduce complex aggregation pipelines, advanced Mongoose middleware/hooks, complex transactions, unnecessary plugins, Repository Pattern, or other database abstraction layers. Dashboard totals should use the simplest queries that meet the confirmed requirements.

**Open:** Sharing one `MongoClient` between Mongoose and the adapter versus using independent clients has operational and typing implications. The adapter accepts a `Db` from `MongoClient`; Mongoose manages its own connection by default. Independent connections to the same database are proposed until a supported shared-client integration is confirmed. Confirm lifecycle, transaction support, and deployment topology before implementation.

Official adapter documentation says transactions are available when the client is passed for a replica set or sharded cluster; standalone MongoDB does not support transactions. Do not promise cross-owner transactional guarantees until topology is known.

## 8. Better Auth and MongoDB Adapter Integration

**Confirmed capability verified from current official docs:** Better Auth provides an official MongoDB adapter that takes a MongoDB database object from the Node MongoDB driver. It stores auth data without requiring Mongoose. Documentation describes the `MongoClient` connection option and different transaction behavior for replica sets/sharded clusters versus standalone MongoDB.

**Proposed integration:** Configure one server-side Better Auth instance and its MongoDB adapter in the backend. Mount the documented Express 5 catch-all auth handler at the configured path before body parsing. Configure the Next.js Better Auth client to call that auth origin. Enable the JWT plugin to issue JWKS-verifiable tokens for Express application APIs; do not assume the primary Better Auth session cookie itself is a JWT (official docs describe it as an opaque session token).

The JWT plugin exposes a token endpoint and JWKS endpoint. Express can verify issued tokens with the public JWKS and a JOSE verifier. Keep the Better Auth secret and private signing keys server-only.

**Compatibility questions:** Confirm deployed Better Auth version and JWT plugin behavior/options; frontend client plugin and token retrieval; CORS/trusted origins and cookie settings; Express 5 catch-all syntax and handler mount order; and compatibility among adapter, Mongoose, and MongoDB server versions.

References: [Better Auth MongoDB Adapter](https://better-auth.com/docs/adapters/mongo), [Better Auth JWT plugin](https://better-auth.com/docs/plugins/jwt), [Better Auth Express integration](https://better-auth.com/docs/integrations/express), [Better Auth session management](https://better-auth.com/docs/concepts/session-management).

## 9. User Profile and Authentication Data Relationship

**Confirmed relationship and ownership:** Better Auth owns the user's name, email, password/authentication credentials, sessions, and accounts. Mongoose owns the application Profile with `authUserId`, blood group, district, upazila, role, and account status. Set `authUserId` to the Better Auth user ID. Add a unique index on `authUserId` to prevent duplicate profiles. The profile also has its own Mongoose `_id`; the relationship uses the Better Auth ID, not an assumption about MongoDB `_id` representation.

Never store password material in the Mongoose Profile. Do not add separate authoritative role or account-status fields to Better Auth. The avatar field's canonical owner and synchronization behavior remain unspecified; the confirmed ownership decision places name and email in Better Auth.

Use Better Auth user ID as JWT `sub`, or verify the JWT plugin's default subject is that ID; map claims to the same `authUserId` value for profile lookup. The unique index prevents duplicate application profiles for one auth account.

**Open:** Decide what happens if Better Auth user creation succeeds but Profile creation fails, and define a straightforward registration/profile-creation workflow. Do not imply a cross-collection transaction until connection topology supports it; avoid adding advanced Mongoose hooks to hide this workflow.

## 10. JWT Authentication Flow

**Proposed flow, based on the official JWT plugin:**

1. The user signs in through Better Auth.
2. The frontend obtains a JWT from Better Auth's JWT plugin token flow. The primary Better Auth session cookie remains distinct from this JWT.
3. The frontend sends `Authorization: Bearer <token>` to protected Express application APIs.
4. Authentication middleware verifies the signature using Better Auth JWKS and validates expiry, issuer, and audience. It rejects malformed, expired, wrong-issuer, wrong-audience, or unverifiable tokens.
5. Middleware takes the verified subject/user ID and loads the Mongoose Profile by `authUserId`. A missing profile or `blocked` status denies access to protected application APIs; only `active` profiles proceed.
6. Authorization middleware checks the current role from that Profile and the requested permission, then attaches a typed identity for downstream handlers. JWT role/status claims, if present, are never authoritative; preferably omit them from API JWTs.

Do not trust a decoded but unsigned token. Do not treat Better Auth's `session_data` cache JWT as the JWT plugin's API token; official docs identify distinct token profiles. Token lifetime and refresh behavior remain open pending implementation policy.

Official JWT docs demonstrate remote JWKS verification and recommend refreshing keys when an unseen `kid` is received. Use a verifier that supports key rotation instead of hardcoding public keys.

## 11. RBAC Permission Flow

**Confirmed:** Mongoose Profile is the authoritative source for role and account status. Default role is `donor`; default status is `active`. Allowed roles: `donor`, `volunteer`, `admin`. Allowed statuses: `active`, `blocked`. Better Auth remains responsible for authentication and does not hold duplicate authoritative role/status fields. Backend authorization is mandatory.

**Confirmed authorization flow:** Authentication middleware verifies Better Auth-issued JWT, loads the current Profile using `authUserId`, and denies protected API access when the profile is missing or status is `blocked`. A separate authorization middleware checks the current Profile role and action. Admin role changes and block/unblock operations update the Mongoose Profile. Never authorize using a role or status claim from a JWT as the source of truth.

| Capability | Admin | Donor | Volunteer |
|---|---:|---:|---:|
| View all users; block/unblock; change specified roles | Yes | No | No |
| Manage all donation requests | Yes | No | No |
| Manage own donation requests | Admin management applies; details open | Yes | No |
| View all requests/change status | Manage all | View pending/own; express interest | View all/change status only |
| Update own profile | Profile menu exists; action not explicit | Yes | Profile menu exists; action not explicit |
| View funding/dashboard total | Yes | Funding page behavior open | Total funding on dashboard |

The table preserves unspecified permission details as open rather than granting extra powers. “Manage all requests” and volunteer status transitions need clarification.

## 12. Database Collections Planning

All collection names and fields below are **proposed**, not requirements or schemas. No Mongoose schema is defined here.

| Proposed collection | Owner and purpose | Important fields (planning only) | Relationships and indexes |
|---|---|---|---|
| Better Auth user | Better Auth adapter; authentication identity | Adapter-defined ID, name, email, password/authentication credential data, timestamps | Better Auth-managed indexes and identity behavior. Role and account status are not authoritative fields here. Not Mongoose-managed. |
| Better Auth session | Better Auth adapter; server sessions | Adapter-defined session ID, user ID, token, expiry | Relates to Better Auth user ID; adapter-managed indexes. |
| Better Auth account | Better Auth adapter; credential/account provider data | Adapter-defined account and user identifiers | Relates to Better Auth user ID; adapter-managed indexes. |
| Better Auth verification | Better Auth adapter; verification records for enabled features | Adapter-defined fields | Core/plugin managed; email verification is not required. |
| Better Auth JWKS | Better Auth JWT plugin; signing key records | Plugin-defined key identifiers, key material, algorithm, timestamps | Plugin-managed; private key access restricted. Exact storage depends on plugin version/config. |
| profiles (confirmed ownership; collection proposed) | Mongoose; authoritative application profile and authorization data | `authUserId`, blood group, district, upazila, role (`donor`/`volunteer`/`admin`), account status (`active`/`blocked`), timestamps | `authUserId` links to Better Auth user ID and has a required unique index. Defaults: role `donor`, status `active`. Candidate search indexes on blood group/district/upazila depend on query patterns. |
| donationRequests (proposed) | Mongoose; requests and status | Requester auth ID, recipient/location/blood group/date/time, status, donor reference/summary, timestamps; exact fields open | Requester/donor references use Better Auth IDs. Candidate status/date index for pending list and requester ID index for own requests; sort semantics open. |
| fundings (proposed) | Mongoose; verified payment/funding history | User auth ID, amount/currency, provider reference, verified status, funding date/timestamps | Relates to Better Auth ID. Candidate unique provider payment/event reference for idempotency; verified status/date index for totals/history. Currency rules open. |

The public list includes Pending requests only. Indexes are candidates; confirm query patterns and uniqueness rules before creating them. Do not store card data. A separate webhook event collection may help idempotency, but the current product scope does not specify it; whether to add one is open.

## 13. API Endpoint Planning

Every method/path below is **proposed**; product behavior does not define endpoint paths. The global REST API base is **`/api/v1`**. Every proposed backend REST endpoint, including Better Auth's mounted route and Stripe webhook, starts with this prefix. `Public` means no user login required. `Authenticated` means a valid Better Auth JWT is required. Admin/ownership checks remain backend-enforced.

### Users module

| Method | Proposed endpoint | Purpose | Allowed roles | Authentication requirement |
|---|---|---|---|---|
| GET | `/api/v1/users/me` | Read current user's application profile | Donor/Volunteer/Admin | Authenticated |
| PATCH | `/api/v1/users/me` | Update permitted own application profile fields; must not change role or account status | Donor; other roles to confirm | Authenticated |
| Any handled by Better Auth | `/api/v1/auth/*` | Registration, login, session, JWT token, and JWKS operations as configured | Public for sign-in/registration; Better Auth rules for other operations | Better Auth authentication rules |

### Donors module

| Method | Proposed endpoint | Purpose | Allowed roles | Authentication requirement |
|---|---|---|---|---|
| GET | `/api/v1/donors/search` | Search donors by blood group, district, and upazila after explicit search | Public | No |

### Donations module

| Method | Proposed endpoint | Purpose | Allowed roles | Authentication requirement |
|---|---|---|---|---|
| GET | `/api/v1/donations` | List pending requests publicly; authenticated dashboard views receive role-scoped results | Public for pending list; Donor/Admin/Volunteer for scoped views | Optional; API applies role scope |
| POST | `/api/v1/donations` | Create a donation request | Donor | Authenticated |
| GET | `/api/v1/donations/:donationId` | Load request details | Authenticated users | Authenticated |
| PATCH | `/api/v1/donations/:donationId` | Edit own request | Donor owner; Admin scope to confirm | Authenticated |
| DELETE | `/api/v1/donations/:donationId` | Delete own request | Donor owner; Admin scope to confirm | Authenticated |
| POST | `/api/v1/donations/:donationId/donors` | Express interest, save donor information, and transition request as specified | Donor | Authenticated |
| PATCH | `/api/v1/donations/:donationId/status` | Update request status | Volunteer, Admin; donor only if clarified | Authenticated |

### Funding module

| Method | Proposed endpoint | Purpose | Allowed roles | Authentication requirement |
|---|---|---|---|---|
| GET | `/api/v1/funding` | Read funding history; visibility is undecided | Admin; user visibility pending decision | Authenticated pending visibility decision |
| POST | `/api/v1/funding/checkout` | Start Stripe test-mode payment | Authenticated user | Authenticated |
| POST | `/api/v1/funding/webhooks/stripe` | Verify Stripe event and record funding idempotently | Stripe webhook | No user JWT; verify Stripe signature |

### Admin module

| Method | Proposed endpoint | Purpose | Allowed roles | Authentication requirement |
|---|---|---|---|---|
| GET | `/api/v1/admin/users` | View all users | Admin | Authenticated |
| PATCH | `/api/v1/admin/users/:userId/status` | Update account status (`active` or `blocked`) on the Mongoose Profile | Admin | Authenticated; update Profile only |
| PATCH | `/api/v1/admin/users/:userId/role` | Update Profile role (`donor`, `volunteer`, or `admin`) within the defined role model | Admin | Authenticated; update Profile only |
| GET | `/api/v1/admin/donations` | List/manage all donation requests | Admin | Authenticated |

### Dashboard and chatbot modules

| Method | Proposed endpoint | Purpose | Allowed roles | Authentication requirement |
|---|---|---|---|---|
| GET | `/api/v1/dashboard/admin` | Admin totals/statistics | Admin | Authenticated |
| GET | `/api/v1/dashboard/volunteer` | Volunteer dashboard including total funding | Volunteer | Authenticated |
| GET | `/api/v1/dashboard/donor` | Donor dashboard latest three requests | Donor | Authenticated |
| POST | `/api/v1/chatbot/messages` | Send supported question to AI service | Public or authenticated; decision open | Pending |

These RESTful paths and methods are proposals, not a final API contract. Resource names are plural where appropriate; item operations use resource IDs, and HTTP methods express read/create/update/delete actions. Better Auth's internal endpoints are mounted below `/api/v1/auth` using its configured handler and selected version. Donor list visibility, funding history visibility, profile update scope, chatbot access, and exact status actions remain open.

## 14. Frontend Route and Page Planning

**Proposed route map; requirements-defined routes are marked confirmed.**

| Route | Page | Access and content |
|---|---|---|
| `/` | Home | **Confirmed.** Navbar, hero, Join as Donor, Search Donors, featured section, Contact Us, footer. |
| `/search` | Donor search | **Confirmed.** Blood group/district/upazila; no donors before Search click. |
| `/donation-requests` | Pending requests | **Confirmed.** Pending only; recipient, location, blood group, date, time, View. |
| `/donation-requests/[id]` | Request details | **Proposed.** Login required; detail fields beyond listing and Donate flow need clarification. |
| `/register` | Registration | **Proposed.** Required registration fields, avatar upload, password confirmation. |
| `/login` | Login | **Proposed.** Email and password. |
| `/funding` | Funding | **Proposed.** Name, fund amount, date, Give Fund action. |
| `/dashboard/donor` | Donor home | **Proposed.** Latest three requests and donor menu. |
| `/dashboard/donor/profile` | Donor profile | **Proposed.** Profile read/update. |
| `/dashboard/donor/requests` | Own requests | **Proposed.** View/manage own requests. |
| `/dashboard/donor/requests/new` | Create request | **Proposed.** Request form. |
| `/dashboard/volunteer` | Volunteer home | **Proposed.** Profile, all request status actions, total funding. |
| `/dashboard/admin` | Admin home | **Proposed.** User/funding/request totals and statistics. |
| `/dashboard/admin/users` | All users | **Proposed.** Admin user management. |
| `/dashboard/admin/donation-requests` | All requests | **Proposed.** Admin request management. |
| `/dashboard/all-blood-donation-request` | All Blood Donation Requests | **Confirmed.** Shared Admin/Volunteer listing at the required route with the same status and blood-group filters, pagination, and responsive listing UI. Admin management actions remain permission-aware; Volunteer actions are limited to viewing requests and updating statuses. Backend authorization rejects Volunteer edit, delete, create, and admin-management operations. |
| `/dashboard/all-blood-donation-requests` | Legacy All Requests redirect | Redirects to `/dashboard/all-blood-donation-request` so older links keep working. |

Dashboard paths are proposals because the product defines menus and roles, not URLs, except `/dashboard/all-blood-donation-request` above. Inaccessible routes must be rejected by the API regardless of frontend guards.

## 15. Dashboard Layout Planning for All Three Roles

**Proposed shared layout:** responsive dashboard shell with role-appropriate navigation, page title, profile entry, and content region. On small screens use compact navigation; on wider screens use a persistent sidebar. These are visual proposals.

- **Donor:** Dashboard Home, Profile, My Donation Requests, Create Donation Request. Home includes latest three requests. Done/Cancel appear only for inprogress.
- **Volunteer:** Dashboard Home, Profile, All Blood Donation Requests. Can view all requests and change statuses only. Show total funding. No user/role management or admin-only features.
- **Admin:** Dashboard Home, Profile, All Users, All Blood Donation Requests. Show total users, total funding, and total requests. Includes specified user and request management.

Charts and graphs are required, but measures are unspecified. Do not populate with invented metrics; resolve product questions OQ-006 before implementation.

## 16. UI/UX Design Direction

**Proposed original visual direction:** calm, trustworthy civic-service design with warm off-white surfaces, deep burgundy/red as a restrained action color, charcoal text, and muted teal/green for completion or verified states. Use sufficient contrast and text labels so status is not conveyed by color alone. Palette is a proposal, a product design proposal.

**Typography:** readable sans-serif with clear hierarchy, generous line spacing, and legible form labels. Select a final family during visual design; no specific family is required.

- **Navbar:** brand mark/name, Home, Search Donors, Donation Requests, Funding, chatbot entry, and sign-in/profile actions. Role-dependent visibility is a proposal.
- **Home:** hero with donor/search actions; featured content, Contact Us, footer. Featured content and contact details remain open.
- **Donor search:** compact blood group/district/upazila filters and explicit Search button; empty initial result region; matching donor cards only after submit.
- **Request listing:** consistent equal-sized cards with required fields and View action; Pending requests only.
- **Request details:** recipient/location/need details and login-required access; logged-in donor sees Donate action and confirmation modal. Other fields remain open.
- **Funding:** clear funding list with user name, amount, date, Give Fund CTA. Never represent unverified payment as completed.
- **Chatbot:** floating or dedicated panel with input and visible medical-advice limitation; greeting and off-topic behavior open.
- **Donor dashboard:** status/list area, latest three requests, direct create/manage actions.
- **Volunteer dashboard:** all-request status work area and total funding without admin controls.
- **Admin dashboard:** user, funding, and request totals; user/request navigation; charts after metrics are clarified.
- **Responsive layouts:** mobile uses stacked content and compact navigation; tablet adapts columns as space permits; desktop uses wider content and dashboard sidebar. Preserve readable card and form sizing.

Use an original visual design appropriate to a professional blood donation service. Optional animations are not mandatory.

## 17. Reusable Components Planning

**Proposed components:** site navbar/footer; dashboard shell/sidebar; page header; form field wrappers; blood-group/location selectors; donor card; request card and status badge; status action group; Donate confirmation dialog; funding record row/card; total-stat card; chart container; chatbot panel; and loading, empty, and error states.

Use shadcn/ui primitives for accessible dialogs, buttons, inputs, selects, navigation, and tables where suitable; compose product-specific components from them. Role-aware visibility supports usability, while backend authorization provides security.

## 18. Zod Validation Planning

**Confirmed:** Zod is selected. **Proposed:** validate request/response shapes at the API boundary and share compatible validation/types only if repository organization supports it safely. Validate route parameters, query filters, JSON bodies, and webhook payloads/signatures as appropriate. Return field-level errors consistently.

Current product constraints: registration collects specified fields including password confirmation; search accepts blood group/district/upazila and results stay hidden until explicit submission; Donate confirmation shows read-only donor name/email; status controls appear only for inprogress. Do not invent field lengths, password rules, date constraints, blood-group options, or optionality. Resolve product questions OQ-001–OQ-005 before final validation schemas.

## 19. Stripe Payment Flow

**Confirmed:** Stripe test mode, server-side verification, and webhooks. **Proposed flow:**

1. Authenticated user enters a fund amount; currency and amount limits need clarification.
2. Frontend calls the proposed checkout endpoint; server validates and creates a Stripe test-mode payment/checkout session using secret credentials.
3. Frontend redirects to Stripe-hosted payment or selected Stripe UI (choice to confirm).
4. Browser return page reports pending/result state only; it does not mark payment paid.
5. Stripe sends a signed webhook. Backend verifies it using the raw request body, checks event/payment reference and expected amount/currency, then handles it idempotently.
6. Only verified successful payment is recorded as funding. Dashboard totals aggregate verified records.

**Open:** Checkout Session versus PaymentIntent, currency, amount constraints, refund behavior, and funding list visibility are unspecified. Do not store card data.

## 20. ImageBB Upload Flow

**Confirmed:** ImageBB hosts avatar images. **Proposed:** user selects an avatar during registration/profile update; frontend or backend sends it to ImageBB using a credential-safe approach; on success store its URL with the profile/user identity; on failure show an actionable error and do not persist a broken URL.

**Open:** API key exposure model, direct versus server-mediated upload, accepted formats/size, deletion/update behavior, and canonical avatar field location need decisions. Verify current ImageBB capabilities before implementation if browser upload is selected.

## 21. AI Chatbot Architecture

**Confirmed:** chatbot uses an AI API and answers who can donate; what to do before donating; what happens during donation; and what to do after donating. It must not replace professional medical advice.

**Proposed:** frontend chat panel sends a message to a backend endpoint; backend calls the selected AI provider with a server-held key and returns the response. The backend service can constrain its instruction to the specified topics and include the required limitation. Do not expose provider credentials to the browser.

**Open:** provider/model, public versus authenticated access, language, conversation persistence, usage limits, retention, and handling of unrelated or urgent medical questions are unspecified.

## 22. Error Handling Strategy

**Proposed:** central Express error middleware maps validation, authentication, authorization, not-found, conflict, provider, and unexpected failures to consistent HTTP responses. Do not return stack traces, secrets, raw database errors, or payment credentials. Controllers forward errors to the central handler.

Frontend forms display field errors; pages provide loading, empty, and recoverable error states. Payment UI distinguishes pending from server-verified success. Log diagnostics without passwords, bearer tokens, payment secrets, or sensitive user data.

Exact error format and logging/monitoring provider are open implementation choices.

## 23. Environment Variables Planning

Names are **proposed placeholders**, not secrets or final configuration. Keep secrets only in the relevant server environment; never commit real values.

| Proposed variable | Used by | Purpose |
|---|---|---|
| `MONGODB_URI` | Backend | MongoDB connection string. |
| `MONGODB_DATABASE` | Backend | Explicit database name if not embedded in URI. |
| `BETTER_AUTH_SECRET` | Backend/auth | Better Auth server secret. |
| `BETTER_AUTH_URL` | Backend/auth | Canonical auth base URL/issuer. |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Backend/auth | Allowed browser origins if supported/configured by selected version. |
| `API_BASE_URL` | Frontend | Public Express API URL. |
| `NEXT_PUBLIC_AUTH_URL` | Frontend | Public auth endpoint if distinct from app origin. |
| `STRIPE_SECRET_KEY` | Backend | Stripe test-mode secret key. |
| `STRIPE_WEBHOOK_SECRET` | Backend | Webhook signature secret. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Frontend | Publishable test key only if chosen flow needs it. |
| `IMAGEBB_API_KEY` | Backend/upload path | ImageBB credential per chosen upload design. |
| `AI_API_KEY` | Backend | AI provider secret. |
| `AI_API_BASE_URL` | Backend | Optional provider URL. |
| `CLIENT_ORIGIN` | Backend | Frontend origin for cross-origin CORS. |
| `PORT` | Backend | Express listener port. |
| `NODE_ENV` | Backend | Runtime environment mode. |

Align actual names and origins with deployment. Never expose secrets through `NEXT_PUBLIC_` names.

## 24. Deployment Architecture

**Proposed:** deploy Next.js and Express as separate services connected to the same MongoDB database. Configure Better Auth base URL and trusted origins for production. Configure narrow CORS if cross-origin API requests are used, with credentials only if selected cookie/session flow requires them. Configure Stripe webhook URL/secret. Keep ImageBB and AI credentials server-side where possible.

Use HTTPS in production. Configure frontend API/auth URLs and backend CORS/trusted origins together. Verify public routes, private-route session persistence after reload, backend health, not-found handling, and Stripe test webhook delivery. Production deployment must avoid CORS, 404, and 504 errors.

**Open:** hosting providers, domain/origin arrangement, MongoDB topology (including replica set), build/start commands, and CI are unspecified. Deployment must support Express 5 request-body needs for auth and webhooks.

## 25. Security Considerations

- Verify JWT signature, issuer, audience, expiry, and key ID using Better Auth JWKS; never authorize from decoded token content alone.
- Use TLS for deployed frontend, API, and provider callbacks.
- Better Auth authenticates users; Mongoose Profile is the sole authoritative source for application role and account status. Do not duplicate authoritative role/status fields in Better Auth.
- For each protected application API, load the current Profile by `authUserId`; deny access if missing or blocked, then authorize using its current role. Admin block/unblock and role changes update this Profile, so changes apply without trusting stale JWT claims.
- Enforce ownership and permissions on the backend for each protected operation. Do not use JWT role/status claims as authorization truth.
- Keep Better Auth private keys/secrets, MongoDB URI, Stripe keys, ImageBB credentials, and AI key out of frontend bundles and source control.
- Verify Stripe webhook signatures against raw request body; process events idempotently before adding funding totals.
- Restrict CORS/trusted origins; configure cookie security/CSRF protections for selected Better Auth transport.
- Validate inputs at API boundaries; do not pass untrusted filters directly into MongoDB queries.
- Limit donor search results to necessary profile fields. Public contact data is unspecified and remains an open decision.
- Do not store card data. Avoid logging tokens, passwords, private keys, or sensitive user data.

## 26. Implementation Phases

**Proposed sequence only; this document does not start implementation.**

1. Resolve blocking questions: profile creation failure handling, avatar ownership, request fields/transitions, chart measures, payment details, and auth/deployment origins. Profile role/status ownership and defaults are confirmed.
2. Foundation: client/server setup, environment handling, MongoDB connections, Better Auth configuration, Express app/server, and error conventions.
3. Authentication/profile: Email & Password registration/login, JWT issuance/verification, profile linkage, and backend RBAC.
4. Core requests: donor request management, pending public list, protected details, donor search, Donate confirmation, volunteer updates, admin request management.
5. Dashboards/admin: role menus, profiles, totals, user administration, and charts after clarification.
6. Funding: Stripe test flow, server verification, webhook idempotency, funding view and totals.
7. External services: ImageBB avatar upload and scoped AI chatbot.
8. Responsive design/deployment: responsive layouts, deployment configuration, and project delivery readiness.

Adjust sequence after questions and deployment constraints are resolved.

## 27. Technical Decisions and Reasons

| Decision | Status | Reason / consequence |
|---|---|---|
| Use Next.js App Router, TypeScript, Tailwind, shadcn/ui, Express 5, MongoDB, Mongoose, and Zod | Confirmed | Explicitly selected by user and compatible with project requirements. |
| Use Better Auth official MongoDB adapter for auth data and Mongoose for app data in the same database | Confirmed | Explicit architecture requirement; adapter is not treated as Mongoose-backed. |
| Use Better Auth JWT plugin/JWKS for Express bearer-token validation | Proposed from verified official capability | Official plugin provides token and JWKS endpoints and demonstrates independent verification; version/config still needs confirmation. |
| Keep Better Auth opaque session cookie distinct from API JWT | Verified technical distinction | Official session docs describe primary session token as opaque; plugin JWT and cookie-cache JWT have distinct purposes/profiles. |
| Link each Mongoose Profile to Better Auth user ID through unique `authUserId` | Confirmed | Prevents duplicate profiles and gives API middleware a stable identity link. |
| Keep name/email/credentials/sessions/accounts in Better Auth; keep blood group/location/role/status in Mongoose Profile | Confirmed | Assigns each data category a clear owner and avoids duplicate authoritative role/status fields. |
| Make Mongoose Profile the authority for role/status; check current Profile on every protected API | Confirmed | Ensures blocked users are denied and admin role/status changes are applied to authorization checks. |
| Keep Mongoose beginner-friendly: simple models, basic CRUD/validation, straightforward queries, minimal indexes, and no unnecessary abstractions | Confirmed | Makes the database layer maintainable and explainable by a beginner MERN Stack developer while keeping the requested modular structure. |
| Use Stripe Test Mode | Confirmed decision | Supports development and payment-flow validation without live charges. |
| Use feature modules without repository layer | Confirmed guideline | Matches requested beginner-friendly modular pattern. |
| Use a four-layer module structure (Model, Route, Controller, Service) for every backend feature module | Confirmed | Establishes a consistent request flow — Frontend → Route → Controller → Service → Model → MongoDB — and separates HTTP handling from business logic and database operations. |
| Use `/api/v1` as the global REST API base and organize routes by module | Proposed routing convention | Gives all planned REST endpoints a consistent versioned prefix; paths remain proposals because product requirements define capabilities, not paths. |
| Leave chart metrics, data exposure, and payment constraints undecided | Open | Requirements do not define them; inventing values would change scope. |

## 28. Unresolved Questions

### 28.1 Better Auth, JWT, and database compatibility

1. Which Better Auth version will be used, and does it include the current JWT plugin endpoint/configuration described by official docs?
2. Will Better Auth's server instance and MongoDB adapter live in Express, with Next.js as client, or is another hosting model intended?
3. Will frontend/API share an origin? What are production trusted origins, CORS, cookie, and token transport requirements?
4. Confirm exact frontend token flow, plugin/client integration, token lifetime/refresh, issuer/audience, and sign-out/revocation effect on issued API JWTs.
5. Confirm Better Auth `user.id` representation for the selected adapter/version so it can be stored consistently in Profile `authUserId`.
6. Should adapter and Mongoose use independent MongoDB clients or a supported shared client? What MongoDB topology and transaction expectations apply?
7. What is the failure/retry behavior if Better Auth user creation succeeds but Mongoose Profile creation fails?
8. Which record owns the avatar URL, and how are avatar updates synchronized? Name and email are owned by Better Auth; role and status are owned by Profile.

### 28.2 Application behavior and API scope

9. What request form fields are required beyond public listing fields, and which status transitions are allowed to each role?
10. What may admins do under “manage all donation requests,” including edit/delete?
11. Can donors update statuses, and can they edit/delete requests after another donor expresses interest?
12. What happens if multiple donors confirm interest or request state changes during confirmation?
13. Which roles can view request details, and which fields appear there?
14. Which donor fields/contact details may public donor search return?
15. Can volunteers/admins update their own profile, or only donors?
16. Is funding history public, signed-in, or admin-only? To whom is the funder's name shown?
17. What does blocking do to existing Better Auth sessions, and who may unblock? Protected API requests are denied based on Profile status.
18. Which dashboard charts/graphs and metrics/time periods are mandatory?
19. What content belongs in the Home Featured Section and Contact Us section?

### 28.3 External services, validation, and operations

20. Which Stripe flow (Checkout Session or PaymentIntent), currency, amount limits, refund behavior, and failure/cancel UX are required?
21. Should webhook event IDs be stored in a dedicated idempotency collection or funding records?
22. How should ImageBB credentials/uploads work; what formats/size limits apply; how are old images replaced/deleted?
23. Which AI provider/model, access policy, language, retention, and out-of-scope question behavior are expected?
24. Which blood group/district/upazila lists and registration/profile/request validation rules apply?
25. What API error response format and logging/monitoring expectations are required?
26. Which hosting providers, domain topology, MongoDB topology, and repository organization will be used?
27. Which versions and deployment targets will be used for the Express, TypeScript, MongoDB, Mongoose, and Better Auth integrations?

## Future Enhancements

The following authentication capabilities are outside the initial version and may be considered for a later release: email verification, forgot-password flow, and password reset.

## Official Better Auth References

- [MongoDB adapter](https://better-auth.com/docs/adapters/mongo)
- [JWT plugin](https://better-auth.com/docs/plugins/jwt)
- [Express integration](https://better-auth.com/docs/integrations/express)
- [Session management](https://better-auth.com/docs/concepts/session-management)
- [Server API](https://better-auth.com/docs/concepts/api)




