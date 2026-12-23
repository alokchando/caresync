# CareSync — Client

Web client for CareSync, built with Next.js (App Router), TypeScript, Tailwind CSS v4, and shadcn/ui. The Express API and MongoDB database live in a separate `caresync-server` repository.

## Live deployment

- **Live app:** <https://caresync-client.vercel.app>
- **API:** <https://caresync-server-beta.vercel.app> (configured through `NEXT_PUBLIC_API_URL` and `API_URL`; see the `caresync-server` repository for its own deployment and seed instructions)

## Test credentials

The seeded administrator account has access to `/dashboard/admin` and `/dashboard/admin/doctors`:

| Role | Email | Password |
| --- | --- | --- |
| `admin` | `admin@gmail.com` | `12345678` |

The server must be seeded (or booted) so this account exists; the API repository documents additional seeded operator and patient accounts for local testing.

## Setup guide

### Prerequisites

- Node.js 20+ and npm
- A running CareSync API (`caresync-server`) with MongoDB. For local development, start the API on `http://localhost:5000` and seed its demo data so the test credentials above are available.

### 1. Clone and install

```bash
git clone https://github.com/alokchando/caresync.git
cd caresync
npm install
```

### 2. Configure environment variables

```bash
cp .env.local.example .env.local
```

Update `.env.local` with the URLs and keys for your environment:

#### Environment variables

| Variable              | Description                                                                                                                                           | Example                 |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `NEXT_PUBLIC_API_URL` | Base URL of the CareSync Express API (no trailing slash). Used by the browser for auth actions (`/api/auth/*`) and `apiClient`.                        | `http://localhost:5000` |
| `API_URL`             | Server-side base URL of the Express API. `/api/auth/session` calls `${API_URL}/api/auth/get-session` to hydrate sessions. Falls back to `NEXT_PUBLIC_API_URL` when omitted. | `http://localhost:5000` |
| `NEXT_PUBLIC_APP_URL` | Public URL of this client app                                                                                                                         | `http://localhost:3000` |
| `NEXT_PUBLIC_IMGBB_API_KEY` | Public ImgBB API key used by `/profile` to upload avatar images directly from the browser. Get a free key at [api.imgbb.com](https://api.imgbb.com/). | `your-imgbb-key` |

`.env.local` is git-ignored; only `NEXT_PUBLIC_*` values are exposed to the browser, so never put secrets in them. `API_URL` stays on the Next.js server. `NEXT_PUBLIC_IMGBB_API_KEY` is a public upload key, so use a dedicated key rather than sharing a secret key.

### 3. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), then sign in at `/login` with `admin@gmail.com` / `12345678` to explore the admin overview and doctor moderation pages. For a production check, run `npm run build` followed by `npm run start`.

## Scripts

| Command             | What it does                          |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Start the development server          |
| `npm run build`     | Create a production build             |
| `npm run start`     | Serve the production build            |
| `npm run lint`      | Run ESLint                            |
| `npm run typecheck` | Run the TypeScript compiler (`tsc`)   |

## Project structure

```
src/
  app/
    layout.tsx          Root layout: fonts, ThemeProvider, SessionProvider, Navbar, Footer, Toaster
    page.tsx            Home page: animated hero with specialty/city search + care highlights
    specialists/page.tsx  Specialist directory with filters, sorting, pagination, wishlist
    specialists/[id]/page.tsx  Specialist profile, live slots, and Reserve flow
    clinics/page.tsx    All 12 care departments + partner centers linking to filtered search
    how-it-works/page.tsx  Four-step care workflow, patient care tools, and sign-up CTA
    about/page.tsx      Company vision, mission, advisory board, partners, and clinical standards
    contact/page.tsx    Support hotlines, emergency info, contact form, and embedded office map
    ai-assistant/page.tsx  Authenticated AI symptom triage chat
    checkout/[appointmentId]/page.tsx  Authenticated Stripe Checkout redirect for an appointment
    payment/success/page.tsx  Payment confirmation landing page (Stripe success redirect)
    payment/fail/page.tsx     Payment failure landing page
    payment/cancel/page.tsx   Checkout cancelled landing page
    payments/success/page.tsx  Alias redirect to /payment/success (backend default URL)
    payments/fail/page.tsx     Alias redirect to /payment/fail
    payments/cancel/page.tsx   Alias redirect to /payment/cancel
    globals.css         Tailwind v4 import + shadcn/ui theme tokens
    icon.svg            Favicon
    login/page.tsx      Log in (email + password, Google OAuth)
    register/page.tsx   Create account (patient or operator, Google OAuth)
    auth/callback/page.tsx  Google OAuth landing point, redirects by role
    profile/page.tsx    Authenticated profile editor (name, bio, phone, ImgBB avatar)
    api/auth/session/route.ts  Same-origin session hydration endpoint
    dashboard/page.tsx  Sends signed-in visitors to their role dashboard
    dashboard/patient/page.tsx   Patient dashboard: payment history + saved specialists tabs (role: user)
    dashboard/patient/appointments/page.tsx  Patient appointments list, status filters, and cancellation
    dashboard/operator/page.tsx  Operator dashboard (role: operator)
    dashboard/operator/slots/page.tsx  Operator slot manager: create/edit/delete slots (role: operator)
    dashboard/operator/patients/page.tsx  Operator patient queue with chart sheet, status progression, notes & prescription
    dashboard/operator/analytics/page.tsx  Operator analytics: revenue, monthly volume, rating, completion charts
    dashboard/admin/page.tsx     Admin overview: platform analytics + transaction audit table (role: admin)
    dashboard/admin/doctors/page.tsx  Admin doctor moderation: credentials, approve/reject, badges, suspension, roles
  components/
    auth/
      auth-shell.tsx    Split layout: emerald intro panel + form column
      auth-card.tsx     Card surface for auth panels
      session-provider.tsx  Hydrates the session once and shares it app-wide
      auth-guard.tsx    Redirects signed-out visitors to /login?next=...
      role-guard.tsx    Keeps each role on its own dashboard
      guard-status-card.tsx  Shared loading / error / redirect / restricted card
      auth-page-gate.tsx  Session check + already-signed-in redirect
      login-form.tsx    Login form, validation, OAuth error handling
      register-form.tsx Registration form, role picker, avatar preview
      google-auth-button.tsx  Google OAuth button with loading state
      password-input.tsx  Password field with show/hide toggle
      oauth-callback.tsx  Callback status card, failure fallback
    dashboard/
      patient-dashboard.tsx  Patient tabbed workspace: payment history + saved specialists
      payment-history.tsx    Server-paginated payment table with status filters and PDF invoices
      saved-specialists.tsx  Bookmarked doctor cards joined with doctor profiles, with remove action
      dashboard-home.tsx  Role-specific welcome panel (operator dashboard)
      dashboard-redirect.tsx  Client redirect for the shared /dashboard route
    home/
      care-workflow.tsx  Four-step care workflow (find, slot, payment, consultation)
      department-grid.tsx  Department cards linking to filtered specialist searches
      featured-doctors.tsx Dynamic featured verified doctors fetched from the API
      home-hero.tsx     Framer Motion hero: entrance stagger, preview card, popular searches
      metrics-banner.tsx CareSync metrics banner
      specialty-search-form.tsx  Specialty + city search bar (GET fallback, routes to /specialists)
      testimonial-slider.tsx Auto-playing, accessible patient testimonial carousel
    specialists/
      specialist-card.tsx  Doctor profile card with verified badge, profile link, and wishlist toggle
      specialists-directory.tsx  Filterable, sortable, server-paginated directory
      doctor-profile.tsx  Specialist detail: credentials, mode selector, live slots, Reserve flow
    payments/
      checkout-redirect.tsx  Stripe Checkout session creation, redirect, and error states
      payment-result.tsx     Success/fail/cancel result card with DB status polling
    ai/
      ai-assistant-chat.tsx  Chat-style symptom intake, triage results, doctor cards, safety disclaimer
    appointments/
      appointment-status-badge.tsx  Status labels, icons, and color tones
      patient-appointments.tsx      Patient booking list, filters, pagination, cancel confirmation
    operator/
      operator-slots.tsx     Operator slot list, create/edit form, delete confirmation, 409 overlap toast
      operator-patients.tsx  Operator patient queue, filters, pagination, chart sheet launcher
      patient-chart-sheet.tsx  Chart sheet: symptoms, history, status progression, notes & prescription form
      operator-analytics.tsx  Operator analytics KPI cards with Recharts volume, rating, and outcomes charts
    admin/
      admin-overview.tsx     Admin platform analytics KPIs, top specialties and outcomes charts, transaction audit host
      admin-transactions-table.tsx  Admin-wide transaction audit table with filters, pagination, and PDF invoices
      doctor-badges.tsx      Verification, verified, badge, and suspension status chips
      admin-doctors.tsx      Admin doctor directory with filters, search, pagination, and review sheet launcher
      doctor-moderation-sheet.tsx  Review sheet: credentials, approve/reject, badges, suspension, and account role
    profile/
      profile-editor.tsx     Profile form, avatar upload/preview, validation, account summary
    contact/
      contact-form.tsx       Validated contact form with Sonner toast feedback
    layout/
      navbar.tsx        Sticky navbar: nav links, auth actions, sign-out
      mobile-nav.tsx    Right-side sheet menu for smaller screens
      user-menu.tsx     Avatar + role badge + account dropdown (logged in)
      role-badge.tsx    Role-styled badge (Admin / Operator / Patient)
      footer.tsx        Footer: links, X icon, medical disclaimer
      footer-account-links.tsx  Session-aware account links
    theme-provider.tsx  next-themes wrapper (class strategy)
    theme-toggle.tsx    Light / Dark / System dropdown
    ui/                 shadcn/ui components (button, card, sheet, sonner, …)
  lib/
    api-client.ts       Fetch wrapper with credentials + typed helpers + getApiErrorCode()
    auth-client.ts      Better Auth browser client + useAuth() wrapper
    auth-shared.ts      Directive-free auth types and pure helpers
    auth-validation.ts  Form validators (email, name, password, avatar URL)
    auth-errors.ts      Safe mappings for auth and OAuth callback errors
    navigation.ts       Shared nav links + active-route helper
    care-directory.ts   Shared 12-department metadata, home grid selection, and partner centers
    specialists.ts      Specialty/city suggestions + buildSpecialistsHref()
    doctors.ts          Public doctor types + directory, detail, and featured fetchers
    analytics.ts        Operator and admin analytics fetchers, response parsers, and metric types
    admin-doctors.ts    Admin doctor moderation + linked user role API helpers and types
    slots.ts            Slot types, query helpers, operator CRUD fetchers, and live availability
    appointments.ts     Appointment booking, listing, cancellation helpers + status types
    payments.ts         Stripe Checkout, payment outcome/status, payment history, and admin transaction helpers
    invoice.ts          Client-side jsPDF invoice builder, formatting helpers, and PDF download
    triage.ts           AI triage request helper and normalized response types
    profile.ts          Profile API types, fetchers, and field validators
    imgbb.ts            ImgBB avatar upload helper + image file validation
    search-params.ts    Query-param helpers for page searchParams (getFirstParam, toSearchString)
    wishlist.ts         Patient wishlist fetch/add/remove helpers + saved specialists loader
    server/session.ts   Server-only get-session fetch helper for the route handler
    utils.ts            cn() class-name helper
```

Add more shadcn/ui components with:

```bash
npx shadcn@latest add <component>
```

## Theming

`ThemeProvider` wraps the app in `src/app/layout.tsx` with `attribute="class"`, `defaultTheme="system"`, and the storage key `caresync-theme`. The selected theme (`light`, `dark`, or `system`) is persisted in `localStorage` by `next-themes`, restored before first paint, and reflected in the `dark` class on `<html>`. Tailwind's `dark:` variant is wired to that class in `globals.css`.

## API client

`src/lib/api-client.ts` wraps `fetch` for the Express API. Every request sends `credentials: "include"` so the Better Auth session cookie is included, defaults to `cache: "no-store"`, serializes plain-object bodies as JSON, and throws an `ApiError` with `status` and parsed `data` on non-2xx responses.

```ts
import { apiClient, ApiError } from "@/lib/api-client";

type Doctor = { id: string; name: string; specialty: string };

try {
  const doctors = await apiClient.get<Doctor[]>("/api/doctors", {
    query: { specialty: "cardiology", page: 1 },
  });

  const appointment = await apiClient.post<{ id: string }>("/api/appointments", {
    doctorId: doctors[0].id,
    slotId: "slot_123",
  });
} catch (error) {
  if (error instanceof ApiError) {
    console.error(error.status, error.message, error.data);
  }
}
```

Available helpers: `apiClient.get`, `post`, `put`, `patch`, `delete`, and `request` (the low-level `apiFetch`). Pass `FormData` or `Blob` as the body to upload files; the `Content-Type` header is left to the browser.

## Navbar, footer, and auth state

`Navbar` and `Footer` render on every route from the root layout.

- **Logged out:** the navbar shows Login and Register buttons alongside the theme toggle.
- **Logged in:** the session comes from `SessionProvider` (hydrated from the same-origin `/api/auth/session` endpoint and wrapped by `useAuth()`). The navbar shows the user's avatar (or initials), name, role badge (`admin` → Admin, `operator` → Operator, `user` → Patient), and a dropdown with Dashboard, Appointments, Profile, and Logout.
- **Dashboard link:** resolved by role — `/dashboard/admin`, `/dashboard/operator`, or `/dashboard/patient`.
- **Logout:** calls `authClient.signOut()`, then returns to `/` and clears the client session there (on `/` it clears immediately; from another page it clears once the navigation to `/` commits, so `AuthGuard` can't race a sign-out into a `/login?next=...` redirect). Shows a "Signed out" Sonner toast and refreshes the router. Failures also surface as Sonner error toasts — no browser dialogs.
- **Mobile:** below the `xl` breakpoint, the links and account actions move into a right-side shadcn Sheet.
- **Footer:** Explore links, session-aware Account links, an X profile link, and the medical disclaimer.

Session state is hydrated in the browser by `SessionProvider` from `GET /api/auth/session` on this app (see [Session hydration and route guards](#session-hydration-and-route-guards)). The route handler forwards the visitor's cookie to the Express API's `GET /api/auth/get-session`; the API is never called directly for read-only session hydration. If the API is unreachable, the session enters an `error` state and guards offer a retry instead of treating the visitor as logged out. The `role` value is read from the Better Auth user object, so make sure the server exposes it as an additional user field. Primary nav destinations (`/`, `/specialists`, `/clinics`, `/how-it-works`, `/ai-assistant`) come from `NAV_LINKS` in `src/lib/navigation.ts` and are shared by the desktop navbar, mobile sheet, and footer. The **Appointments** account link is resolved by `getAppointmentsHref(role)` in `src/lib/auth-shared.ts`: patients go to `/dashboard/patient/appointments`, operators to the patient queue at `/dashboard/operator/patients`, and admins to `/dashboard/admin`. Patient payment history (with PDF invoices) and saved specialists live on the patient dashboard at `/dashboard/patient`. `/login`, `/register`, `/auth/callback`, `/dashboard`, `/dashboard/*`, `/ai-assistant`, `/profile`, `/clinics`, `/how-it-works`, and the specialist/payment flows are implemented.

## Home hero

`src/app/page.tsx` is a server component that renders `<HomeHero />` (a client component in `src/components/home/home-hero.tsx`) followed by a short "Why CareSync" highlights section. The hero uses **Framer Motion** for a staggered entrance (fade + rise), gently looping decorative background blobs and floating pills, and a static preview card whose CTA links to `/specialists?q=Cardiology&city=Dhaka`.

- **Search bar:** `SpecialtySearchForm` renders a labeled specialty input (`name="q"`), city input (`name="city"`), and Search button, with `<datalist>` suggestions from `src/lib/specialists.ts` (10 specialties, 8 Bangladeshi cities). Submitting pushes `buildSpecialistsHref({ specialty, city })` through the Next router. The URL always includes both params, trimmed and URL-encoded — an empty submit goes to `/specialists?q=&city=`. The `<form>` keeps `action="/specialists" method="get"`, so it still works without JavaScript.
- **Popular searches:** three chips route to `/specialists?q=…&city=…` using the same helper.
- **Reduced motion:** `useReducedMotion()` + `<MotionConfig reducedMotion="user">` skip looping animations and shorten the entrance transition to zero. The initial (hidden) state is identical on the server and client so hydration stays clean; only the transition timing changes.
- `/specialists` is implemented in `src/app/specialists/page.tsx`. It reads the `q` and `city` query params from home search links and shows matching doctors.

## Specialist directory (`/specialists`)

`SpecialistsDirectory` (in `src/components/specialists/`) fetches `GET /api/doctors` with server-side filtering, sorting, and pagination:

- **Filters:** search text (`q`), department (`department`), city/location (`location`), min/max consultation fee (`minFee`, `maxFee`), and verified-only (`verified`). Changes are debounced, reset to page 1, and mirrored in the URL query string.
- **Sorting:** newest, most experienced, fee low-to-high, fee high-to-low, and name A–Z.
- **Pagination:** 4 doctors per page using the API's `page`/`limit` and `meta` (`total`, `totalPages`, `hasNextPage`, `hasPreviousPage`) with previous/next and numbered page controls.
- **Doctor cards:** realistic profile data from the API (avatar/initials, specialization, department, bio, qualifications, location, experience, fee, languages, verification and badge status).
- **Wishlist toggle:** signed-in users load `GET /api/wishlist` and toggle bookmarks with `POST /api/wishlist` / `DELETE /api/wishlist/:doctorId`, with Sonner toasts and pending states. Signed-out visitors are sent to `/login?next=...` preserving the current directory query.
- **States:** loading skeletons, error with retry, invalid fee range, empty results with clear-filters action, and out-of-range page recovery.

## Specialist profile (`/specialists/[id]`)

`DoctorProfile` (in `src/components/specialists/doctor-profile.tsx`) loads `GET /api/doctors/:id` and shows the doctor's credentials, fee, consultation mode, live slots, and booking controls:

- **Credentials and fee:** avatar/initials, verification and admin badge, specialization, department, location, experience, bio, qualifications, languages, verification date, and consultation fee in USD.
- **Consultation mode:** In-Person / Online selector in the booking panel. The backend doctor schema has no mode field, so the choice is a front-end preference that changes the slot and summary labels (clinic visit vs. secure video consultation).
- **Live available slots:** fetches `GET /api/slots?isBooked=false&fromDate=<today>&sort=date_time_asc&limit=100` through `src/lib/slots.ts`, matching the profile by its snapshotted `doctorName` because public doctor profiles do not expose the operator user id used by slots. Slots are grouped by date, selectable, and refreshable; loading, error, and empty states are handled.
- **Reserve flow:** requires a signed-in session (signed-out clicks redirect to `/login?next=/specialists/<id>`). It calls `POST /api/appointments` with `{ slotId, reason? }` to atomically claim the slot, then navigates to `/checkout/<appointmentId>` where the Stripe Checkout session is created and the browser is redirected to Stripe. Conflicts (`409 APPOINTMENT_CONFLICT`, `404 SLOT_NOT_FOUND`) refresh live availability; checkout errors are handled on the checkout page with retry and dashboard actions while the appointment stays reserved.
- **Wishlist:** signed-in patients can bookmark/unbookmark the specialist from the profile header using the same wishlist API and Sonner toasts as the directory.
- **Linking:** directory doctor cards link to `/specialists/[id]` from both the doctor name and the "View profile" action.

## Checkout and payment results

Payment is a two-step flow: the appointment is reserved on the specialist profile, then `/checkout/[appointmentId]` starts Stripe Checkout and Stripe redirects back to the result pages.

### `/checkout/[appointmentId]`

`CheckoutRedirect` (in `src/components/payments/checkout-redirect.tsx`) is wrapped in `AuthGuard` and validates the 24-character appointment id. It calls `POST /api/payments/checkout` with `{ appointmentId }` (cached across React Strict Mode effect re-runs so only one request is sent), shows a "Preparing secure checkout…" state, then sends the browser to the returned `checkoutUrl` with `window.location.replace()` and a manual "Continue to Stripe checkout" fallback link.

Failures map to friendly cards with next steps instead of losing the reserved appointment:

- `503 STRIPE_NOT_CONFIGURED` — appointment reserved but online payment isn't configured.
- `502 STRIPE_ERROR` / network errors — retry button; appointment stays reserved.
- `ALREADY_PAID`, `APPOINTMENT_NOT_PAYABLE`, `FEE_NOT_CONFIGURED` — explain why checkout isn't needed/possible.
- `CHECKOUT_IN_PROGRESS` — retry after a moment.
- `404` / `APPOINTMENT_NOT_FOUND` / `DOCTOR_NOT_FOUND`, `403 FORBIDDEN`, `400` / `INVALID_ID` — explain the link/appointment problem.
- `401` — Sonner toast and redirect to `/login?next=/checkout/<appointmentId>`.

Every error card links to the patient dashboard and back to `/specialists`.

### `/payment/success`, `/payment/fail`, `/payment/cancel`

All three are `AuthGuard`-protected and render the shared `PaymentResult` component (`src/components/payments/payment-result.tsx`). They read `session_id` (or `sessionId`) and/or `bookingRef` from the query string via `getFirstParam()`; a missing reference shows an incomplete-link card.

- **`/payment/success`** calls `GET /api/payments/success?session_id=...` (or `bookingRef=...`) to reconcile the payment with Stripe.
- **`/payment/fail`** and **`/payment/cancel`** call `POST /api/payments/fail|cancel` with `{ session_id?, bookingRef? }` to record the reported outcome. The backend re-checks Stripe first, so a session that was actually paid is never downgraded, and the UI shows the paid confirmation instead.
- **Status polling:** after the initial request, the page polls `GET /api/payments/status/:bookingRef` every 3 seconds for up to 20 attempts until the persisted status is no longer `pending` (or a timeout/error occurs). Pending timeouts and transient poll errors offer **Check status again**.
- **Result states:** the card shows the specialist, clinic, date/time, amount (formatted from cents), booking reference, transaction id when present, and a status badge for `paid`, `pending`, `failed`, `cancelled`, or `expired`. Actions depend on status: dashboard and browse specialists for `paid`; **Try payment again** / **Resume payment** / **Start a new checkout** (all route to `/checkout/[appointmentId]`) plus dashboard for failed, cancelled, and expired sessions; retry buttons for initial request errors.
- **Auth:** a `401` shows a Sonner toast and redirects to login with the current `/payment/*` URL preserved in `next`.

`src/lib/payments.ts` holds the `PublicPayment` / `PaymentStatus` types and `createCheckoutSession()`, `syncPaymentSuccess()`, `recordPaymentOutcome()`, `syncPaymentStatus()`, and `fetchPayments()` helpers (plus `PaymentListParams` / `PaymentsListMeta` for `GET /api/payments`). `src/lib/search-params.ts` holds the shared `getFirstParam()` / `toSearchString()` helpers.

### `/payments/*` aliases

The backend's default Stripe redirect URLs are plural (`<CLIENT_URL>/payments/success?session_id={CHECKOUT_SESSION_ID}` and `<CLIENT_URL>/payments/cancel?session_id={CHECKOUT_SESSION_ID}`). `src/app/payments/success/page.tsx`, `src/app/payments/cancel/page.tsx`, and `src/app/payments/fail/page.tsx` are server components that `redirect()` to the canonical singular `/payment/*` routes while preserving the query string.

## Patient dashboard (`/dashboard/patient`)

`src/app/dashboard/patient/page.tsx` wraps `PatientDashboard` (`src/components/dashboard/patient-dashboard.tsx`) in `AuthGuard` + `RoleGuard` for the patient role (`user`). The dashboard greets the signed-in patient with their avatar, name, and email, plus quick links to **My appointments**, **Find a specialist**, **Edit profile**, and **CareSync home**.

- **Tabs:** an accessible tablist (arrow keys, Home/End, roving `tabIndex`) switches between **Payment history** and **Saved specialists**. Each tab panel is lazy-mounted the first time it is opened and then kept mounted (`hidden`) so filters, pagination, and loaded data persist when switching back.
- **Payment history tab (`PaymentHistory`):** lists the patient's payments from `GET /api/payments` (role-scoped server-side) in a responsive table with date, specialist/clinic, visit schedule, booking reference, transaction id, amount, status badge, and invoice action. Status filter pills (All, Paid, Pending, Failed, Cancelled, Expired), a newest/oldest sort toggle, and a refresh button send the API's `status`/`sort` params; results are paginated server-side (`page`/`limit`, 8 per page) with Previous/Next and numbered controls. Only `paid` rows show **Download PDF**, which calls `downloadPaymentInvoice()` from `src/lib/invoice.ts` (lazy-loaded `jspdf`) and shows a per-row spinner while generating, with Sonner success/error toasts. Loading skeleton, error retry card, status-specific empty states, and 401 session-expiry handling (clears the session and redirects to `/login?next=/dashboard/patient`) are included.
- **Saved specialists tab (`SavedSpecialists`):** loads `GET /api/wishlist` and joins each bookmark with its public doctor profile via `GET /api/doctors/:id` (`fetchSavedSpecialists()` in `src/lib/wishlist.ts`). Stale bookmarks for deleted or suspended doctors (400/404) are skipped instead of failing the tab. Cards show avatar/initials, name, verified badge, specialization, department, bio excerpt, location, experience, consultation fee, languages, and saved date, plus **View profile** and a **Remove** action calling `DELETE /api/wishlist/:doctorId`. Removed bookmarks drop from the list immediately; a 404 (`WISHLIST_ITEM_NOT_FOUND`) is treated as already removed, while 401 clears the session and redirects to login. Loading skeleton, error retry card, and an empty state linking to `/specialists` are included.

## Patient appointments (`/dashboard/patient/appointments`)

`src/app/dashboard/patient/appointments/page.tsx` wraps `PatientAppointments` (`src/components/appointments/patient-appointments.tsx`) in `AuthGuard` + `RoleGuard` for the patient role (`user`). It lists the signed-in patient's own bookings via `GET /api/appointments` and exposes status badges and pending-booking cancellation.

- **Status badges:** each appointment shows a color-coded badge with an icon — Pending, Confirmed, In progress, Completed, or Cancelled — plus a short explanation of the current state and completed/cancelled timestamps when available.
- **Appointment details:** doctor name, clinic, appointment reference, date, time range, reason for visit, and any consultation notes or prescription returned by the API. Completed and cancelled bookings offer a **Book again** link to `/specialists?q=<doctor name>`.
- **Filters and pagination:** status filter pills (All, Pending, Confirmed, In progress, Completed, Cancelled) send the API's `status` filter; results are paginated server-side (`page`/`limit`, 8 per page) with Previous/Next and numbered page controls. A refresh button reloads the current view.
- **Cancel pending bookings:** a **Cancel appointment** button appears only for `pending` bookings. Clicking it opens an inline confirmation panel (focus moves to **Keep appointment**; Escape dismisses it; no browser `confirm()` dialog) describing the doctor, date, and time that will be released. Confirming calls `PATCH /api/appointments/:id/status` with `{ status: "cancelled" }`. On success the card updates in place (or leaves the Pending filter and adjusts pagination), the slot is released by the backend, and a Sonner toast confirms. Conflict/not-found errors toast and refresh the list; network errors keep the panel open for retry.
- **States and errors:** loading skeletons, an error card with retry/support actions, status-specific empty states (with a reset-to-All action when filtered), and 401 handling that clears the client session and redirects to `/login?next=/dashboard/patient/appointments`.
- **Navigation:** the Appointments link in the user menu, mobile nav, and footer calls `getAppointmentsHref(role)` in `src/lib/auth-shared.ts` — patients go to `/dashboard/patient/appointments`, operators to `/dashboard/operator/patients`, and admins to `/dashboard/admin`. The patient dashboard quick link also points to `/dashboard/patient/appointments`.

## Operator consultation slots (`/dashboard/operator/slots`)

`src/app/dashboard/operator/slots/page.tsx` wraps `OperatorSlots` (`src/components/operator/operator-slots.tsx`) in `AuthGuard` + `RoleGuard` for the operator role. Operators manage their own consultation schedule through `src/lib/slots.ts`:

- **Slot list and filters:** fetches `GET /api/slots?doctorId=<operator user id>` so each operator sees only their own slots. Status pills filter All / Available / Booked (`isBooked`), a sort selector switches `date_time_asc`, `date_time_desc`, and `newest`, and results paginate server-side (`page`/`limit`, 6 per page). A refresh button reloads the current view.
- **Create and edit:** the form collects date (`YYYY-MM-DD`), start and end time (`HH:mm`), consultation fee in whole USD (0–10,000), and mode (`in-person` or `online`). Editing loads the selected slot into the form and submits the full schedule through `POST /api/slots` or `PATCH /api/slots/:id`. Client validation mirrors server rules (valid calendar date, `endTime > startTime`, whole-number fee). Booked slots are locked and cannot be edited.
- **Overlap and conflict handling:** `409 SLOT_OVERLAP` shows a Sonner toast with the server's conflict detail (conflicting time range and date), keeps the form open for adjustment, and refreshes the list. `409 SLOT_BOOKED`, `404 SLOT_NOT_FOUND`, `400 CLINIC_REQUIRED` (with a profile link), `403 FORBIDDEN`, validation errors, network failures, and `401` session expiry (clears the session and redirects to login with `next` preserved) are handled consistently.
- **Delete with inline confirmation:** unbooked slots can be deleted via an inline confirmation panel (focus moves to **Keep slot**, Escape dismisses it; no browser `confirm()` dialog) calling `DELETE /api/slots/:id`. Booked slots show a locked note instead of edit/delete actions.
- **States:** loading skeletons, error retry card, empty states for no slots and filtered results, per-row busy states, and a clinic context line from the operator profile. Operator accounts can set their clinic name on `/profile`; new slots require it.
- **Backend contract:** the Express API stores optional `fee` and `mode` fields on slots (`SlotDocument`, `SlotPublic`, create/update schemas, and seed data) while remaining compatible with older slot documents lacking them. `POST /api/slots` and `PATCH /api/slots/:id` accept any subset of `date`, `startTime`, `endTime`, `fee`, and `mode`.
- **Navigation:** the operator dashboard's **Consultation slots** highlight card links to `/dashboard/operator/slots`.

## Operator patient queue (`/dashboard/operator/patients`)

`src/app/dashboard/operator/patients/page.tsx` wraps `OperatorPatients` (`src/components/operator/operator-patients.tsx`) in `AuthGuard` + `RoleGuard` for the operator role. It lists the signed-in operator's appointments from `GET /api/appointments?doctorId=<operator user id>` with status filter pills (All, Pending, Confirmed, In progress, Completed, Cancelled), a sort selector (`date_time_asc`, `date_time_desc`, `newest`), refresh, and server-side pagination (`page`/`limit`, 8 per page).

- **Queue cards:** each card shows the patient's avatar initials, reference, clinic, doctor, status badge, date/time, symptoms/reason preview, and whether notes and a prescription are recorded. Action hints adapt to the visit status.
- **Patient chart sheet (`PatientChartSheet`):** selecting a card opens a right-side sheet with the patient's symptoms/reason, patient ref, booking and visit details, a four-step status progression (Pending → Confirmed → In progress → Completed), and a "Patient history" list fetched with `fetchAppointments({ patientId })` (other visits, reasoned notes, and prescriptions).
- **Status progression & cancellation:** actions call `PATCH /api/appointments/:id/status` (`confirm booking`, `start consultation`, `complete consultation`, `cancel appointment`). Cancelling uses an inline confirmation panel (no browser `confirm()`), and completing a visit saves the current notes and prescription with the status change. 401 clears the session and redirects to `/login?next=/dashboard/operator/patients`; 404/409 conflicts refresh the queue.
- **Digital prescription & notes:** the form validates length against the 2,000-character limit, saves clinical fields without changing status (`PATCH` with `notes`/`prescription` only), and disables editing for cancelled visits while allowing corrections on completed ones.
- **Navigation:** the operator dashboard's **Patient queue** highlight card links to `/dashboard/operator/patients`.

## Operator analytics (`/dashboard/operator/analytics`)

`src/app/dashboard/operator/analytics/page.tsx` wraps `OperatorAnalyticsView` (`src/components/operator/operator-analytics.tsx`) in `AuthGuard` + `RoleGuard` for the operator role. It fetches `GET /api/analytics/operator` through `src/lib/analytics.ts`.

- **KPI cards:** total paid revenue (with paid invoice count), current-month appointment volume, average rating (with star display and rating count, or an empty "No ratings yet" state), and completed visits with completion rate.
- **Charts (Recharts):** an appointment volume bar chart comparing this month (UTC `month`) with all-time visits, a radial patient-rating gauge scaled 0–5, and a visit outcomes donut comparing completed vs. not completed appointments.
- **Revenue summary:** highlights all-time paid revenue, paid invoices, average revenue per paid invoice, and completion rate, with currency and reporting month from the API.
- **States:** loading skeletons, error retry card with contact support, refresh action, and 401 handling (clears the session and redirects to `/login?next=/dashboard/operator/analytics`).
- **Navigation:** the operator dashboard's **Practice analytics** highlight card links to `/dashboard/operator/analytics`.

## Admin overview and transaction audit (`/dashboard/admin`)

`src/app/dashboard/admin/page.tsx` wraps `AdminOverview` (`src/components/admin/admin-overview.tsx`) in `AuthGuard` + `RoleGuard` for the admin role. It combines platform analytics from `GET /api/analytics/admin` (via `fetchAdminAnalytics()` in `src/lib/analytics.ts`) with a platform-wide transaction audit table from `GET /api/admin/transactions` (via `fetchAdminTransactions()` in `src/lib/payments.ts`).

- **Platform metrics:** four KPI cards show all-time paid revenue with the paid invoice count, revenue for the current UTC month, total users with a patients/operators/admins breakdown, and active bookings with a completed-appointments progress bar and completion rate.
- **Charts (Recharts):** a horizontal bar chart of the most-booked departments comparing total appointments with completed visits, and a booking-outcomes donut splitting completed, active, and other appointments with the completion rate in the center. Empty states appear when there is no booking data.
- **Transaction audit table (`AdminTransactionsTable`):** admin-wide, server-paginated listing (`page`/`limit`, 10 per page) with columns for date/paid or created status, booking reference and transaction id, patient, specialist/clinic and visit schedule, amount, status badge, and a **Download PDF** action for paid rows powered by `downloadPaymentInvoice()`. Status pills (All, Paid, Pending, Failed, Cancelled, Expired), booking-reference search validated against `CS-XXXXXXXXXX`, visit-date range inputs (`fromDate`/`toDate` with client-side order validation), newest/oldest sorting, refresh, and clear-filters controls all query the server.
- **States and errors:** loading skeletons, error retry cards addressing 400/403/500/network failures, filter-aware empty states, out-of-range page recovery, per-row PDF busy spinners, Sonner toasts, and 401 handling that clears the session and redirects to `/login?next=/dashboard/admin`.
- **Navigation:** the admin overview header links to **Doctor moderation** (`/dashboard/admin/doctors`) and **CareSync home** (`/`). The overview page metadata sets `robots: { index: false, follow: false }`.

## Admin doctor management (`/dashboard/admin/doctors`)

`src/app/dashboard/admin/doctors/page.tsx` wraps `AdminDoctors` (`src/components/admin/admin-doctors.tsx`) in `AuthGuard` + `RoleGuard` for the admin role. All requests go through `src/lib/admin-doctors.ts`.

- **Directory:** `GET /api/admin/doctors` with status filter pills (All, Pending review, Approved, Rejected), a **Suspended only** toggle, debounced `q` search, sort selector (`newest`, `experience_desc`, `fee_asc`, `fee_desc`, `name_asc`), refresh, and server-side pagination (`page`/`limit`, 8 per page). Loading skeletons, error retry card, filter-aware empty states, and 401 handling (clears the session and redirects to `/login?next=/dashboard/admin/doctors`) are included.
- **Doctor cards:** show real profile fields only — avatar/initials, name, specialization/department, location, verification/verified/badge/suspended chips (`DoctorStatusBadges`), a qualifications preview, consultation fee, experience, languages, rejection/suspension reasons when present, and a **Review profile** button that opens the moderation sheet.
- **Credential inspection:** the review sheet lists the doctor's `qualifications` (or an empty state when none are listed), bio, department, specialization, experience, fee, location, languages, and verification metadata (`verifiedAt`, `verifiedBy`, submission/update timestamps, rejection and suspension reasons).
- **Approve / reject:** **Approve & verify** calls `PATCH /api/admin/doctors/:id/verify`. Rejecting uses an inline reason form (3–300 characters) calling `PATCH /api/admin/doctors/:id/reject`, and shows the existing rejection reason when a profile is already rejected.
- **Verified badge:** the badge selector calls `PATCH /api/admin/doctors/:id/badge` with `featured`, `top-rated`, `rising-star`, or `null`. It is disabled until the doctor is verified; a `409 DOCTOR_NOT_VERIFIED` response refreshes the stale profile.
- **Suspend / reactivate:** suspending requires an inline 3–300 character reason and calls `PATCH /api/admin/doctors/:id/suspend` with `{ suspended: true, reason }`; suspended profiles show their reason/timestamp and a **Reactivate doctor** action (`{ suspended: false }`).
- **Role management:** the review sheet shows the linked account `userId` and a **Set account role** selector (Patient, Operator, Admin) that calls `PATCH /api/admin/users/:userId/role`. Because the doctor profile does not include the account's current role, the form requires an explicit role choice; changing the signed-in admin's own account is disabled and `409 CANNOT_MODIFY_OWN_ROLE` is surfaced inline.
- **State handling:** all mutations show Sonner toasts, lock the sheet closed while pending, handle 404/`DOCTOR_NOT_FOUND` by closing the sheet and refreshing the list, and keep filtered lists consistent when a moderation change removes a doctor from the active filter.
- **Navigation:** the admin overview header links to **Doctor moderation** (`/dashboard/admin/doctors`), and the doctor management header links back to the overview at `/dashboard/admin`.

## Profile (`/profile`)

`src/app/profile/page.tsx` wraps `ProfileEditor` (`src/components/profile/profile-editor.tsx`) in `AuthGuard`. The editor loads the full user profile from `GET /api/auth/me` and saves changes with `PATCH /api/auth/profile` (`{ name, bio, phone, avatarUrl }`) through `src/lib/profile.ts`.

- **Fields:** full name (required, 2–80 characters), optional phone (7–20 digits with optional `+` and separators, matching the server rule; empty clears it), optional bio (up to 500 characters with a live counter), an optional clinic name field for operator/admin accounts (shown on published slots and required before creating slots), and a read-only email field. Client-side validation mirrors the server rules and runs on blur and submit; server validation errors are surfaced inline and via Sonner.
- **Avatar upload:** selecting a file validates JPG/PNG/WebP/GIF up to 5 MB, previews it locally, uploads it immediately to ImgBB (`POST https://api.imgbb.com/1/upload?key=...` with the base64 image) using `src/lib/imgbb.ts`, and stores the returned hosted URL in the form. **Save changes** then persists the `avatarUrl` through the profile PATCH; **Remove** clears it. If `NEXT_PUBLIC_IMGBB_API_KEY` is missing, the upload shows a clear configuration error.
- **Session sync:** after a save, `updateUser()` updates the shared session so the navbar and account menu reflect the new name and avatar without a refresh. `normalizeSessionUser()` prefers a non-empty `avatarUrl` over `image`, and `updateUser()` aborts any stale in-flight session hydration.
- **States:** loading skeleton, load-error card with retry and support link, save/upload busy states, Reset changes, and inline success confirmation. An account summary aside shows name, email, role badge, and phone.

## Contact & support (`/contact`)

`src/app/contact/page.tsx` is a public page with anchor navigation and four main sections:

- **Hotlines:** three phone support cards (appointments, billing & payments, clinic/operator desk) with `tel:` links, hours, descriptions, plus an email support strip.
- **Emergency information:** a prominent red panel explaining CareSync is not an emergency service, with `999` and `16263` call links and guidance for callers outside Bangladesh.
- **Contact form:** `ContactForm` (`src/components/contact/contact-form.tsx`) collects name, email, subject, and message with inline validation (required fields, email format, length limits), a character counter, loading state, and Sonner success/error toasts. The API has no public contact endpoint, so submission shows a client-side acknowledgement and resets the form.
- **Location & map:** office address, hours, and contact details beside an embedded OpenStreetMap iframe with a larger-map link.

## About (`/about`)

`src/app/about/page.tsx` is a public server-rendered page covering:

- **Vision & mission:** two highlighted statements with concrete pillars and commitments around connected care, informed choices, verified profiles, transparent fees, and secure records.
- **Advisory board:** six advisor cards with specialty, credentials, focus area, and contribution, plus a note that advisors guide platform quality and do not give individual medical advice.
- **Partner centers:** six partner hospitals/clinics across Bangladeshi cities (shared with `/clinics` via `src/lib/care-directory.ts`) with focus areas, descriptions, and links to filtered specialist searches for that city.
- **Clinical standards:** six numbered standards covering verified profiles, evidence-informed AI triage, emergency escalation, transparent fees and secure payments, privacy/access, and continuous quality review, plus an emergency-care notice and CTA to `/specialists` and `/ai-assistant`.

## Clinics and departments (`/clinics`)

`src/app/clinics/page.tsx` is a public server-rendered directory backed by shared data in `src/lib/care-directory.ts`:

- **Departments:** all 12 departments from `DEPARTMENTS` in `src/lib/doctors.ts` — Cardiology, Dermatology, Endocrinology, Gastroenterology, General Medicine, Neurology, Obstetrics & Gynecology, Ophthalmology, Orthopedics, Pediatrics, Psychiatry, and Pulmonology — each with an icon, description, and link to a filtered specialist search via `buildSpecialistsHref()`.
- **Partner centers:** the six partner hospitals, clinics, and diagnostic centers shared with `/about`, with focus areas and links to specialist searches for each city.
- **Hero and CTA:** counts derived from the directory data (departments, partner centers, partner cities), anchor links to departments and partner centers, and CTAs to `/specialists` and `/ai-assistant`.

## How it works (`/how-it-works`)

`src/app/how-it-works/page.tsx` is a public server-rendered page that reuses existing components and links to existing care routes:

- **Four steps:** the shared `CareWorkflow` section (Find Doctor → Pick Slot → Instant Payment → Get Consultation), also shown on the home page.
- **Care tools:** four cards linking to `/specialists` (search and compare verified specialists), `/dashboard/patient/appointments` (appointments and pending cancellations), `/dashboard/patient` (payment history and PDF invoices), and `/ai-assistant` (AI symptom guidance). Dashboard links ask the visitor to sign in first.
- **CTA:** links to `/specialists` and `/register`.

## AI Health Assistant (`/ai-assistant`)

`src/app/ai-assistant/page.tsx` wraps `AiAssistantChat` (`src/components/ai/ai-assistant-chat.tsx`) in `AuthGuard` because `POST /api/ai/triage` requires a signed-in session. `src/lib/triage.ts` sends `{ symptoms, history? }` and normalizes the `{ triage, doctors, disclaimer, meta }` response.

- **Safety disclaimer:** a prominent amber notice at the top of the page always explains that the assistant is not a medical diagnosis or substitute for professional care and tells patients to call emergency services for emergencies. The server-returned disclaimer is shown in each result, and `emergency` urgency adds a red immediate-help alert.
- **Chat flow:** patients describe symptoms in a textarea (Enter sends, Shift+Enter adds a new line), can reuse example prompts, and see their messages plus assistant triage cards. Follow-up messages send earlier descriptions as `history` (capped at 2,000 characters). A **New conversation** action resets the chat.
- **Triage result:** urgency badge, recommended department with a filtered directory link, plain-language summary, warning signs, numbered next steps, and recommended doctor cards (avatar, specialization, verified badge, location, fee, experience, languages) with **Book appointment** and profile links to `/specialists/[id]`.
- **Errors:** inline cards with a friendly explanation and retry/sign-in/specialist actions for network failures, `400` validation, `401` session expiry, `403`, `429`, `502 GEMINI_ERROR`, and `503 GEMINI_NOT_CONFIGURED`. Loading shows an "Analyzing…" state with the composer disabled while pending.

## Departments and featured doctors

Below the hero, `DepartmentGrid` renders six highlighted department cards from `src/lib/care-directory.ts` — Cardiology, Neurology, Pediatrics, Dermatology, Orthopedics, and General Medicine — each linking to `/specialists?q=<department>&city=`. The full set of 12 departments (with descriptions and icons) is available on `/clinics`.

`FeaturedDoctors` is a client component that calls `fetchFeaturedVerifiedDoctors()` in `src/lib/doctors.ts`. It requests `GET /api/doctors?verified=true&sort=experience_desc&limit=50` through `apiClient` and keeps doctors whose `verified` is `true` and `badge` is `"featured"`. The section shows skeleton cards while loading, a retry state when the API is unavailable, an empty state when no doctor is featured, and doctor cards with avatar, specialization, department, location, experience, fee, and links to matching specialist search results.

## Workflow, metrics, and testimonials

- `CareWorkflow` renders the four-step journey: **Find Doctor → Pick Slot → Instant Payment → Get Consultation**.
- `MetricsBanner` highlights key platform numbers (care departments, cities covered, patient rating, online booking availability) on a dark emerald band.
- `TestimonialSlider` is an accessible patient testimonial carousel with previous/next buttons, dot navigation, slide counter, 6.5 s autoplay, pause on hover/focus, reduced-motion support, and realistic patient stories across cardiology, dermatology, pediatrics, and neurology.

## Authentication

Better Auth is used through `authClient` in `src/lib/auth-client.ts` for auth actions (`signIn`, `signUp`, `signOut`) with `baseURL` = `NEXT_PUBLIC_API_URL` and `credentials: "include"`. `useAuth()` wraps `SessionProvider` and returns `{ user, session, status, isPending, error, refresh, refetch, seedUser, updateUser, clearSession }`, with `role` normalized to `admin | operator | user` (anything unknown falls back to `user`). Pure types and helpers (`sanitizeNextPath`, `resolvePostAuthRedirect`, `getDashboardHref`, `buildLoginHref`, …) live in `src/lib/auth-shared.ts` and are re-exported from `auth-client.ts`.

### Pages and flows

| Route             | What it does                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/login`          | Email + password, **Continue with Google**, link to `/register`. Empty-field and email-format errors are shown inline and focus moves to the first invalid field. The password field only requires a value (not the registration composition rule), so the seeded `admin@gmail.com` / `12345678` account can sign in. A safe `?next=` path is preserved through the login ↔ register link and Google OAuth, and successful login goes there when it is allowed for the user's role. Landing on `/login` with `?error=...` shows a mapped Sonner toast plus inline alert and strips the params from the address bar. |
| `/register`       | Full name, email, password, role picker, optional avatar URL, **Sign up with Google**, link to `/login`. Password rules (at least 6 characters, one uppercase, one lowercase) are enforced client-side and shown as a live checklist. Role is limited to **Patient** (`user`, default) and **Operator** (`operator`) — the UI never sends `admin`. The avatar URL is sent as Better Auth's built-in `image` field and omitted when blank; a preview falls back to name initials. A safe `?next=` is preserved across the link to `/login`, Google sign-up, and successful registration. If the server doesn't return a session token (email verification required), the visitor is sent to `/login` with `next` preserved. |
| `/auth/callback`  | Landing point after Google OAuth (`callbackURL`). Waits for the hydrated session, then redirects to the role dashboard — or to a safe `?next=` path when it is allowed for `user.role` (a `next` pointing at another role's dashboard falls back to the user's own dashboard). If no session appears, the callback is unauthenticated, or a 10 s timeout elapses, a friendly card links back to `/login` with `next` preserved. When the session endpoint is unavailable, a retry card is shown instead. |

Both `/login` and `/register` are wrapped in `AuthPageGate` inside a `<Suspense>` boundary (the gate reads `?next=` with `useSearchParams()`): while the session check is pending a small status card is shown instead of the form; visitors who are already signed in are sent to `resolvePostAuthRedirect(user.role, next)` — their own dashboard, or a safe `?next=` path allowed for their role. If the session endpoint is unavailable, the form still renders so nobody is locked out. Successful login and registration call `seedUser()` so the guarded destination renders immediately, show a Sonner toast, and `router.replace()` to the resolved destination. `src/lib/auth-validation.ts` holds the validators; emails are trimmed and lowercased before they are sent. `src/lib/auth-errors.ts` maps Better Auth error codes, 429/5xx responses, network failures, and OAuth callback error codes to fixed, human-readable copy — raw server messages and `error_description` query text are never rendered.

### What the server (`caresync-server`) must provide

The client only sends requests; these pieces belong in the Express API repository:

- **Better Auth with the MongoDB adapter** mounted at `/api/auth/*`, plus CORS for the deployed client origin with `credentials: true`. In production the session cookie must be `SameSite=None; Secure` so it travels on cross-site requests.
- **User `role` field:** add `role` as an additional user field (`type: "string"`, `required: false`, `defaultValue: "user"`, `input: true`). On `POST /api/auth/sign-up/email`, accept only `role: "user" | "operator"` and reject anything else (including `admin`) so nobody can self-register as an administrator. Seed the admin as `admin@gmail.com` / `12345678` with role `admin`.
- **Password rule:** enforce at least 6 characters with one uppercase and one lowercase letter on sign-up (the client checks this first, but the server is the source of truth).
- **Google OAuth:** configure `socialProviders.google` with `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` from the server's environment (never in `NEXT_PUBLIC_*` variables). Add the API's Google callback URL (`{API}/api/auth/callback/google`) in Google Cloud Console, and include `NEXT_PUBLIC_APP_URL` (and any preview origins) in Better Auth's `trustedOrigins`. The client sends `callbackURL: {app}/auth/callback` (or `{app}/auth/callback?next=<encoded path>` when a safe `next` is present) and `errorCallbackURL: {app}/login` (or `{app}/login?next=<encoded path>`); `requestSignUp: true` is sent only from `/register`.
- **Google sign-ups** get whatever default `role` the server assigns (`user` unless the server decides otherwise).

## Session hydration and route guards

`SessionProvider` (mounted in the root layout) hydrates the session once per page load from the same-origin `GET /api/auth/session` route and shares it through `useAuth()`. On a full page refresh of `/dashboard/*`, the guard shows a loading card until the session is restored, then renders the dashboard if the visitor is signed in — logged-in users are not bounced to `/login`.

### `GET /api/auth/session`

Implemented in `src/app/api/auth/session/route.ts` using `requestSession()` from `src/lib/server/session.ts`.

- Forwards the incoming `Cookie` header to `GET ${API_URL}/api/auth/get-session` (8 s timeout). `API_URL` defaults to `NEXT_PUBLIC_API_URL`, then `http://localhost:5000`.
- Always responds with `Cache-Control: no-store` and `Vary: Cookie` (`dynamic = "force-dynamic"`, `revalidate = 0`); sessions are never cached.
- `200 { "status": "authenticated", "user": { id, name, email, image, role }, "session": { "expiresAt": "..." } }` — the payload is rebuilt from an allow-list; the raw session token and other upstream session fields are stripped.
- `200 { "status": "unauthenticated" }` — upstream returned an empty / `null` session.
- `503 { "status": "unavailable", "message": "We couldn't verify your session right now. Please try again." }` — upstream errored, timed out, or returned unusable data. Raw upstream errors are never exposed.

The client state machine has four states: `loading`, `authenticated`, `unauthenticated`, and `error`. In-flight requests are aborted and stale responses ignored (Strict Mode safe). `seedUser()` marks a user as signed in immediately after email login/registration; `clearSession()` clears the session on sign-out.

### `AuthGuard`

`AuthGuard` in `src/components/auth/auth-guard.tsx` protects `/dashboard/*` and any route wrapped in it:

- **loading** — shows a "Checking your session…" card; protected children are not rendered.
- **unauthenticated** — redirects to `/login?next=<encoded current path + query + hash>` and shows a "Taking you to login…" card; protected children are never rendered.
- **error** (session endpoint unavailable) — shows a retry card with **Try again** and **Go to login** (the login link keeps the current path in `next`). It does not bounce to `/login`, because the session could not be verified rather than being absent.
- **authenticated** — renders the protected content.

### `RoleGuard`

`RoleGuard` in `src/components/auth/role-guard.tsx` takes `allowedRoles` (`admin | operator | user`), wraps itself in `AuthGuard`, and is also nested inside `AuthGuard` on the dashboard pages:

- allowed role — renders the children.
- wrong role — shows a warning status card, displays the Sonner toast "You don't have access to that page" / "Taking you to your <Role> dashboard." (deduplicated by toast id), and `router.replace()`s to `getDashboardHref(user.role)`.
- already on the user's own dashboard while still not allowed (loop guard) — shows a static "This page isn't available for your role" card with a link back to `/` instead of redirecting to the same URL.

### Dashboard routes and `?next=`

`/dashboard/patient` is the tabbed patient workspace described above (payment history + saved specialists, with quick links to appointments, specialists, and profile). `/dashboard/operator` is the operator welcome panel (`DashboardHome`) linking to the slot manager at `/dashboard/operator/slots`, the patient queue at `/dashboard/operator/patients`, and practice analytics at `/dashboard/operator/analytics`; `/dashboard/admin` is the admin overview (`AdminOverview`) with platform analytics and the transaction audit table, linking to doctor moderation at `/dashboard/admin/doctors`. Role labels: `admin` → Admin, `operator` → Operator, `user` → Patient.

- `/dashboard` has no content of its own; authenticated visitors are redirected to their role dashboard, and signed-out visitors are sent to `/login?next=/dashboard`.
- `sanitizeNextPath()` only accepts same-origin relative paths starting with a single `/` (no `//`, backslashes, whitespace/control characters, or `/login`, `/register`, `/auth/*`, `/api/*`), and returns `pathname + search + hash`.
- `resolvePostAuthRedirect(role, next)` uses a safe `next` unless it targets another role's dashboard, in which case it falls back to the user's own dashboard. This applies to login, registration, `AuthPageGate`, and the Google callback.

> **Deployment note:** `/api/auth/session` forwards the browser's `Cookie` header to the API. Locally this works because browsers share cookies across ports on `localhost`. In production, if the client and API are on different sites, a cookie set for the API's domain is not sent to the client's `/api/auth/session` request. Either put both apps on sibling subdomains of one parent domain and scope the session cookie to that parent domain, or otherwise make sure the cookie reaches the client origin.

## Deployment

The client is deployed to Vercel as its own project (`caresync-client`) at <https://caresync-client.vercel.app>; the Express API is a separate Vercel project. `vercel.json` declares the Next.js framework preset. Set `NEXT_PUBLIC_API_URL`, `API_URL`, `NEXT_PUBLIC_APP_URL`, and `NEXT_PUBLIC_IMGBB_API_KEY` in the Vercel project's environment variables before deploying.

## Notes for contributors

- Use Sonner (`toast.success`, `toast.error`, `toast.info`) instead of `alert()`, `confirm()`, or `prompt()`.
- Use realistic medical data in seed/demo content — no placeholder lorem ipsum.
