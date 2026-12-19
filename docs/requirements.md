# Blood Donation Platform — Software Requirements Specification

**Project name:** Blood Donation Platform  
**Project type:** Full-Stack Web Application  
**Document status:** Requirements specification  
**Requirement labels:** Mandatory unless explicitly marked Optional or Open Question.

## 1. Project Overview

The Blood Donation Platform is a full-stack web application that connects blood donors with people who need blood donations. It provides public donor search and pending donation request listings, role-based dashboards for donors, volunteers, and administrators, funding through a test-mode payment gateway, and an AI-powered chatbot for general blood donation information.

The platform uses Next.js App Router, TypeScript, Tailwind CSS, and shadcn/ui on the frontend, with Node.js, Express 5, TypeScript, MongoDB, and Mongoose on the backend. Authentication uses Better Auth with its official MongoDB adapter. API authorization uses JWT verification and role-based access control. Payments use Stripe Test Mode, avatar images use ImageBB, the chatbot integrates an AI API, and the API base path is `/api/v1`.

## 2. Project Objectives

- **OBJ-001:** Connect donors with people who need blood.
- **OBJ-002:** Let donors create and manage blood donation requests and express interest in donating.
- **OBJ-003:** Provide role-appropriate tools for donors, volunteers, and administrators.
- **OBJ-004:** Let users find donors by blood group and location.
- **OBJ-005:** Support funding through a test-mode payment gateway.
- **OBJ-006:** Provide general blood donation information through an AI chatbot, without replacing professional medical advice.

## 3. Project Scope

### 3.1 In scope

- **SCP-001:** User registration, login, authentication, and role-based authorization.
- **SCP-002:** Donor profiles and donor search.
- **SCP-003:** Donation request creation, viewing, status management, and donor interest confirmation.
- **SCP-004:** Donor, volunteer, and administrator dashboard functions and statistics specified here.
- **SCP-005:** Funding display and test-mode payment processing with server-side verification and webhooks.
- **SCP-006:** AI chatbot responses to the four specified blood donation topics.
- **SCP-007:** Responsive public pages and dashboards.
- **SCP-008:** Deployment and project delivery requirements listed in Sections 17 and 18.

### 3.2 Out of scope

- **SCP-009:** Email verification and forgot/reset password functionality are out of scope for the initial version and may be considered as future enhancements. Social login is out of scope.
- **SCP-010:** Database schema and API endpoint design are not specified by this requirements document.
- **SCP-011:** Framer Motion, search-result PDF download, and daily/weekly/monthly donation charts are optional (see Section 19).

## 4. User Roles and Permissions

All permissions must be enforced by the backend. The application has three roles.

| Requirement ID | Role | Required permissions and restrictions |
|---|---|---|
| RBAC-001 | Admin | View all users; block and unblock users, except cannot block their own account; change other users' roles only as follows: donor to volunteer or admin; volunteer to admin; admin to donor or volunteer. Only active admins can change other users' roles, and an admin cannot change their own role; create, view, edit, and delete all donation requests; view funding information; view dashboard statistics. |
| RBAC-002 | Donor | Update own profile; create, edit, delete, and view own requests; view other pending requests; express interest in donating blood. |
| RBAC-003 | Volunteer | View all donation requests and update donation status only; exact status transitions are unresolved by OQ-010. Volunteers cannot create, edit, or delete requests, manage users, change roles, or access other admin-only features. |
| RBAC-004 | All roles | The backend must enforce role permissions for protected operations and prevent unauthorized access. |

## 5. Functional Requirements

| ID | Requirement |
|---|---|
| FR-001 | The system must allow a user to register with name, email, avatar image (ImageBB), blood group, district, upazila, password, and password confirmation. |
| FR-002 | A newly registered user's role must default to donor and status must default to active. |
| FR-003 | The system must allow a user to log in using email and password. |
| FR-004 | The system must provide the donor, volunteer, and admin capabilities and restrictions in Section 4. |
| FR-005 | A donor must be able to create a blood donation request. |
| FR-006 | A donor must be able to edit, delete, and view their own requests. |
| FR-007 | A donor must be able to view other pending donation requests and express interest in donating. |
| FR-008 | An administrator must be able to manage all donation requests. |
| FR-009 | A volunteer must be able to view all donation requests and update their statuses only. |
| FR-010 | The system must provide a public home page at `/` with navbar, hero banner, Join as a Donor button, Search Donors button, featured section, Contact Us, and footer. |
| FR-011 | The system must provide `/donation-requests`, listing only requests whose status is Pending. Each listing must show recipient name, location, blood group, date, time, and a View button. |
| FR-012 | A donation request details page must require login. |
| FR-013 | The system must provide donor search at `/search`, using blood group, district, and upazila filters. |
| FR-014 | The search page must not display donors before the Search button is clicked; after searching, it must display matching donors. |
| FR-015 | When a donor selects Donate on a request, the system must open a confirmation modal showing the donor's name and email as read-only values and a Confirm button. |
| FR-016 | After confirmation, the request status must become inprogress and the donor's information must be saved in that request. |
| FR-017 | Donation request statuses must include Pending, inprogress, Done, and Canceled. |
| FR-018 | Done and Cancel buttons must appear only when a request status is inprogress. |
| FR-019 | The funding page must display user name, fund amount, funding date, and a Give Fund button. |
| FR-020 | The application must use Stripe Test Mode. |
| FR-021 | Payment completion must include server-side payment verification and payment gateway webhooks. |
| FR-022 | Admin and volunteer dashboards must display total funding. |
| FR-023 | The chatbot must use an AI API and answer the four topics in Section 14. |
| FR-024 | The admin dashboard must show total users, total funding, and total blood donation requests. |
| FR-025 | The donor dashboard home must display the latest three donation requests. |
| FR-026 | The application must provide charts and graphs as a design requirement. The exact chart data and presentation are unspecified (see OQ-006). |

## 6. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-001 | Public pages and dashboards must support mobile, tablet, and desktop layouts. |
| NFR-002 | The dashboard sidebar must be responsive. |
| NFR-003 | The interface must use a professional, unique design, consistent color theme, proper spacing, proper typography, and equal-sized cards. |
| NFR-004 | The visual design must be original and professionally suited to the platform. |
| NFR-005 | Private routes must maintain the user's login state after a page reload. |
| NFR-006 | Deployment must not have CORS, 404, or 504 errors. |
| NFR-007 | The backend must use Node.js, Express.js, MongoDB, and TypeScript with a modular pattern. |
| NFR-008 | The frontend must use Next.js App Router, TypeScript, Tailwind CSS, and shadcn/ui. |
| NFR-009 | Authentication must use Better Auth with the MongoDB Adapter, JWT, and RBAC. |
| NFR-010 | Avatar upload must use ImageBB. |

## 7. Authentication Requirements

| ID | Requirement |
|---|---|
| AUTH-001 | The application must use Better Auth for authentication. |
| AUTH-002 | Registration must collect name, email, avatar (ImageBB), blood group, district, upazila, password, and confirm password. |
| AUTH-003 | New accounts must have role donor and status active by default. |
| AUTH-004 | Login must accept email and password. |
| AUTH-005 | Email verification and forgot/reset password functionality are out of scope for the initial version and may be considered as future enhancements. Social login is out of scope. |
| AUTH-006 | Private routes must retain the authenticated state after reload. |

## 8. Public Page Requirements

| ID | Requirement |
|---|---|
| PUB-001 | The home page must be available at `/` and include navbar, hero banner, Join as a Donor button, Search Donors button, featured section, Contact Us, and footer. |
| PUB-002 | The donation request listing must be available at `/donation-requests` and show only Pending requests. |
| PUB-003 | Each donation request listing must show recipient name, location, blood group, date, time, and a View button. |
| PUB-004 | Viewing donation request details must require login. |
| PUB-005 | Donor search must be available at `/search` and offer blood group, district, and upazila filters. |
| PUB-006 | Donor search results must remain hidden until the user clicks Search and then show matching donors. |

## 9. Dashboard Requirements

| ID | Requirement |
|---|---|
| DASH-001 | The donor dashboard menu must contain Dashboard Home, Profile, My Donation Requests, and Create Donation Request. |
| DASH-002 | Donor Dashboard Home must display the latest three donation requests. |
| DASH-003 | The admin dashboard menu must contain Dashboard Home, Profile, All Users, and All Blood Donation Requests. |
| DASH-004 | The admin dashboard must show total users, total funding, and total blood donation requests. |
| DASH-005 | The volunteer dashboard menu must contain Dashboard Home, Profile, and All Blood Donation Requests. |
| DASH-006 | The volunteer dashboard must display total funding. |
| DASH-007 | Admin and volunteer dashboards must display total funding. |
| DASH-008 | A profile section must be provided. Donors must be able to update their own profile. |
| DASH-009 | Dashboard UI must include charts and graphs and a responsive sidebar. The exact chart measures are unspecified (see OQ-006). |

**Shared All Blood Donation Requests page:** The Admin and Volunteer all-requests views are served at `/dashboard/all-blood-donation-request` with the same listing UI and filtering functionality (status and blood group filters with backend pagination). Admins can create, edit, and delete all requests. Volunteers can view all requests, but their allowed status transitions remain unresolved by OQ-010; until clarified, status mutation controls are unavailable and the backend rejects Volunteer status updates. Volunteers cannot create, edit, delete, or perform other Admin management actions. The legacy plural path `/dashboard/all-blood-donation-requests` redirects to the required singular route.

## 10. Donation Request Requirements

| ID | Requirement |
|---|---|
| DR-001 | Donors must be able to create, edit, delete, and view their own donation requests. |
| DR-002 | Donors must be able to view other Pending donation requests. |
| DR-003 | Admins must be able to create, edit, delete, and manage all users' donation requests. |
| DR-004 | Volunteers must be able to view all donation requests and update donation status only; the exact Volunteer status transitions are unresolved by OQ-010. |
| DR-005 | Supported statuses must be Pending, inprogress, Done, and Canceled. |
| DR-006 | Done and Cancel controls must be shown only for requests in inprogress status. |
| DR-007 | Selecting Donate must open a confirmation modal with the donor's name and email read-only and a Confirm button. |
| DR-008 | On confirmation, the request must change to inprogress and store the donor's information in the request. |
| DR-009 | The public donation request list must show only Pending requests and the fields specified in PUB-003. |
| DR-010 | The latest three donation requests must appear on the donor dashboard home. |

## 11. Donor Search Requirements

| ID | Requirement |
|---|---|
| SEARCH-001 | Search must offer blood group, district, and upazila filters. |
| SEARCH-002 | Donors must not be displayed before the Search button is clicked. |
| SEARCH-003 | After a search, the system must display donors matching the selected filters. |
| SEARCH-004 | Search results may be downloaded as PDF as an optional feature (see OPT-002). |

## 12. Funding and Payment Requirements

| ID | Requirement |
|---|---|
| FUND-001 | The funding page must display user name, fund amount, and funding date. |
| FUND-002 | The funding page must provide a Give Fund button. |
| FUND-003 | The payment gateway must be Stripe Test Mode. |
| FUND-004 | Payment completion must be verified server-side and supported by payment gateway webhooks. |
| FUND-005 | Admin and volunteer dashboards must display total funding. |
| FUND-006 | Admins must be able to view funding information. |

## 13. JWT and Security Requirements

| ID | Requirement |
|---|---|
| SEC-001 | The application must verify JWT tokens. |
| SEC-002 | Private APIs must require valid authentication. |
| SEC-003 | The backend must verify user roles and permissions for protected operations. |
| SEC-004 | Unauthorized users must be prevented from accessing admin APIs. |
| SEC-005 | User, role, request, and dashboard permissions must follow Section 4 and be enforced on the backend. |
| SEC-006 | Payment status must be verified on the server and through gateway webhooks. |

## 14. AI Chatbot Requirements

| ID | Requirement |
|---|---|
| CHAT-001 | The chatbot must use an AI API. |
| CHAT-002 | The chatbot must answer who can donate blood. |
| CHAT-003 | The chatbot must answer what to do before donating blood. |
| CHAT-004 | The chatbot must answer what happens during blood donation. |
| CHAT-005 | The chatbot must answer what to do after donating blood. |
| CHAT-006 | The chatbot must not replace professional medical advice. |

## 15. UI/UX Requirements

| ID | Requirement |
|---|---|
| UI-001 | The design must be original, professional, and suited to the platform audience. |
| UI-002 | The application must use a consistent color theme, proper spacing, proper typography, and equal-sized cards. |
| UI-003 | Layouts must support mobile, tablet, and desktop. |
| UI-004 | The dashboard sidebar must adapt to screen size. |
| UI-005 | Dashboards must include charts and graphs. The required measures and chart behavior are not specified (see OQ-006). |
| UI-006 | A profile section must be available in each role's dashboard menu. |
| UI-007 | The home page must include the sections and actions listed in PUB-001. |

## 16. Validation Requirements

The project defines fields and some interaction constraints, but does not define detailed validation rules. The following are explicit requirements; further rules are open questions.

| ID | Requirement |
|---|---|
| VAL-001 | Registration must collect all fields listed in AUTH-002, including both password and password confirmation. |
| VAL-002 | Search must use the blood group, district, and upazila filters and must not show donors before Search is clicked. |
| VAL-003 | The Donate confirmation modal must show donor name and email as read-only values. |
| VAL-004 | Done and Cancel controls must only be available when the request status is inprogress. |
| VAL-005 | Private donation request details must require login. |
| VAL-006 | The backend must validate authentication, roles, and permissions for protected actions as described in SEC-001 through SEC-005. |
| VAL-007 | Specific formats, length limits, required/optional field rules, password policy, error messages, and validation timing are unspecified (see OQ-001 through OQ-005). |

## 17. Deployment Requirements

| ID | Requirement |
|---|---|
| DEP-001 | The deployed application must not have CORS, 404, or 504 errors. |
| DEP-002 | Private routes must preserve login state after a reload in the deployed application. |
| DEP-003 | The deployed frontend URL must be documented in the project README. |
| DEP-004 | The source repository or repositories must be linked from the project README. |

## 18. Project Delivery Requirements

| ID | Requirement |
|---|---|
| DEL-001 | The project README must identify Blood Donation Platform as a Full-Stack Web Application and explain its purpose. |
| DEL-002 | The README must summarize key platform features and the confirmed technology stack. |
| DEL-003 | The README should link to the deployed frontend when a deployment is available. |
| DEL-004 | The README should link to the source repository or repositories and document setup/configuration at an appropriate level. |
| DEL-005 | Credentials, secrets, and privileged account passwords must not be published in project documentation or source control. |
## 19. Optional Features

These features are optional and are not required for the initial project scope.

| ID | Optional feature |
|---|---|
| OPT-001 | Framer Motion animations. |
| OPT-002 | Downloading donor search results as PDF. |
| OPT-003 | Daily, weekly, or monthly donation charts. |

## 20. Acceptance Criteria

The initial project release is complete when its mandatory criteria below are met. Optional items remain outside the initial scope.

| ID | Acceptance criterion |
|---|---|
| AC-001 | Registration and login use the specified fields and Better Auth; new accounts default to active donors. |
| AC-002 | Admin, donor, and volunteer access matches the role permissions, and protected permissions are enforced by the backend. |
| AC-003 | Donors can manage their own requests; admins can manage all requests; volunteers can view all requests and update statuses only. |
| AC-004 | Donation requests use the four specified statuses; Done and Cancel controls only appear for inprogress requests. |
| AC-005 | Donating opens the specified confirmation modal and, after confirmation, stores donor information and changes the request to inprogress. |
| AC-006 | The home, donation request list, request details, and donor search follow their specified routes, content, and access rules. |
| AC-007 | Search results do not appear until Search is clicked and then match the selected blood group and location filters. |
| AC-008 | Funding displays the specified information, uses Stripe Test Mode, and includes server-side verification and webhooks. |
| AC-009 | Admin and volunteer dashboards show total funding; the admin dashboard also shows total users and donation requests. |
| AC-010 | The chatbot addresses all four specified topics and does not replace professional medical advice. |
| AC-011 | The UI meets the specified responsive design, dashboard sidebar, profile, typography, spacing, card, color, and chart requirements. |
| AC-012 | JWTs, private APIs, roles, permissions, and admin-only APIs are protected as specified; private route login state persists after reload. |
| AC-013 | Deployment has no CORS, 404, or 504 errors. |
| AC-014 | Project delivery documentation identifies the project, summarizes its features and technology stack, and links to deployment and source repositories when available. |

## 21. Unclear Requirements and Open Questions

The project requirements do not settle the following questions. These items should be clarified before implementation decisions are made; no behavior is assumed in this SRS.

| ID | Open question |
|---|---|
| OQ-001 | Which blood group values must be offered, and are district and upazila values restricted to a defined list? |
| OQ-002 | What are the required formats, length limits, and required/optional rules for registration and profile fields? |
| OQ-003 | What password rules and password-confirmation error behavior are required? |
| OQ-004 | What donation request fields must be collected beyond recipient name, location, blood group, date, and time shown in the public listing? |
| OQ-005 | What validation rules, date/time constraints, and field formats apply when creating or editing a donation request? |
| OQ-006 | Which data should the mandatory charts and graphs display? Optional daily/weekly/monthly donation charts are listed separately, but the baseline chart measures are unspecified. |
| OQ-007 | Does “latest three donation requests” mean the three most recently created requests, and should requests of all statuses be included? |
| OQ-008 | Which payment gateway, currency, minimum/maximum fund amount, and payment failure/cancellation behavior should be used? Stripe Test Mode is selected; confirm currency, amount limits, and payment failure/cancellation behavior. |
| OQ-009 | What should happen if multiple donors confirm interest in the same request, or if a request status changes before confirmation? |
| OQ-010 | Which exact status transitions may Volunteers perform? Donor-owned inprogress requests may be marked Done or Canceled; Volunteer transitions are not specified. |
| OQ-012 | Which AI API/provider, chatbot availability/access, response language, and handling of questions outside the four topics are expected? |
| OQ-013 | What contact details and behavior are required for the Contact Us section? |
| OQ-014 | What content constitutes the Featured Section on the home page? |
| OQ-015 | What dashboard statistics or chart content should the volunteer and donor dashboards show beyond the explicitly listed totals and latest requests? |
| OQ-016 | What does “block” mean for a user’s existing sessions and future login attempts, and may a blocked user be unblocked by any admin? |
| OQ-017 | What avatar file formats, size limits, and upload failure behavior are required for ImageBB? |
| OQ-018 | How will the initial administrator account be provisioned securely without exposing credentials? |

## Requirement Count and Coverage Check

- **Functional requirements:** 26 unique IDs (`FR-001`–`FR-026`).
- **Non-functional requirements:** 10 unique IDs (`NFR-001`–`NFR-010`).
- **Additional categorized requirements:** Objectives, scope, RBAC, authentication, public pages, dashboards, donation requests, search, funding, security, chatbot, UI/UX, validation, deployment, project delivery, optional features, and acceptance criteria are separately identified for traceability.
- **Coverage review:** All confirmed project requirements are represented in this document, including optional items and project delivery guidance.
- **Duplicate review:** Some requirements are intentionally cross-referenced across functional and detailed sections so they are easy to locate. They describe the same obligation and do not add extra functionality. The 26 FR and 10 NFR counts count only their respective uniquely identified lists.



