# CareSync — Client

Web client for CareSync, built with Next.js (App Router), TypeScript, Tailwind CSS v4, and shadcn/ui. The Express API and MongoDB database live in a separate `caresync-server` repository.

## Getting started

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable               | Description                                              | Example                 |
| ---------------------- | -------------------------------------------------------- | ----------------------- |
| `NEXT_PUBLIC_API_URL`  | Base URL of the CareSync Express API (no trailing slash) | `http://localhost:5000` |
| `NEXT_PUBLIC_APP_URL`  | Public URL of this client app                            | `http://localhost:3000` |

Copy `.env.local.example` to `.env.local` and update the values. `.env.local` is git-ignored; only `NEXT_PUBLIC_*` values are exposed to the browser, so never put secrets in them.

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
    layout.tsx          Root layout: fonts, ThemeProvider, Navbar, Footer, Toaster
    page.tsx            Starter page verifying the stack
    globals.css         Tailwind v4 import + shadcn/ui theme tokens
    icon.svg            Favicon
  components/
    layout/
      navbar.tsx        Sticky navbar: nav links, auth actions, theme toggle
      mobile-nav.tsx    Right-side sheet menu for smaller screens
      user-menu.tsx     Avatar + role badge + account dropdown (logged in)
      role-badge.tsx    Role-styled badge (Admin / Operator / Patient)
      footer.tsx        Footer: links, X icon, medical disclaimer
      footer-account-links.tsx  Session-aware account links
    theme-provider.tsx  next-themes wrapper (class strategy)
    theme-toggle.tsx    Light / Dark / System dropdown
    ui/                 shadcn/ui components (button, card, sheet, sonner, …)
  lib/
    api-client.ts       Fetch wrapper with credentials + typed helpers
    auth-client.ts      Better Auth browser client + useAuth() hook
    navigation.ts       Shared nav links + active-route helper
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
- **Logged in:** the session comes from Better Auth (`authClient.useSession()`, wrapped by `useAuth()`). The navbar shows the user's avatar (or initials), name, role badge (`admin` → Admin, `operator` → Operator, `user` → Patient), and a dropdown with Dashboard, Appointments, Profile, and Logout.
- **Dashboard link:** resolved by role — `/dashboard/admin`, `/dashboard/operator`, or `/dashboard/patient`.
- **Logout:** calls `authClient.signOut()`, shows a Sonner toast, and returns to `/`. Failures also surface as Sonner error toasts — no browser dialogs.
- **Mobile:** below the `xl` breakpoint, the links and account actions move into a right-side shadcn Sheet.
- **Footer:** Explore links, session-aware Account links, an X profile link, and the medical disclaimer.

Session detection calls `GET {NEXT_PUBLIC_API_URL}/api/auth/get-session` with credentials. If the API is unreachable, visitors are treated as logged out. The `role` value is read from the Better Auth user object, so make sure the server exposes it as an additional user field. Nav destinations (`/specialists`, `/clinics`, `/how-it-works`, `/ai-assistant`, `/login`, `/register`, `/dashboard/*`, `/appointments`, `/profile`) are defined in `src/lib/navigation.ts` and the layout components; the pages themselves are built separately.

## Deployment

The client is deployed to Vercel as its own project (`caresync-client`). `vercel.json` declares the Next.js framework preset. Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_APP_URL` in the Vercel project's environment variables before deploying.

## Notes for contributors

- Use Sonner (`toast.success`, `toast.error`, `toast.info`) instead of `alert()`, `confirm()`, or `prompt()`.
- Use realistic medical data in seed/demo content — no placeholder lorem ipsum.
