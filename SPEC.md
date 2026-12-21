# CareSync SPEC

## Stack
- Client: Next.js (App Router), TS, Tailwind v4, shadcn/ui, Lucide, Sonner, Recharts, jsPDF
- Server: Express, TS, Native MongoDB driver, Zod
- Auth: Better Auth (MongoDB adapter) + Google OAuth, roles: `admin | operator | user`
- Payments: Stripe Checkout + Webhook
- AI: Gemini API SDK (triage + non-medical-advice disclaimer)
- Hosting: Two separate Vercel repos (`caresync-client`, `caresync-server`)

## Rules
- Seeded admin: `admin@gmail.com` / `12345678` (role: `admin`)
- Password: min 6 chars, 1 uppercase, 1 lowercase
- Zero `alert()` / `confirm()` / `prompt()` (use Sonner toasts)
- Zero Lorem Ipsum (use realistic medical data)
- Env secrets in `.env` / `.env.local` only

## Key Routes
- API: `/api/health`, `/api/auth/*`, `/api/doctors`, `/api/slots`, `/api/appointments`, `/api/payments/*`, `/api/ai/triage`, `/api/analytics/operator`, `/api/analytics/admin`, `/api/wishlist`
- Dashboards: `/dashboard/patient`, `/dashboard/operator`, `/dashboard/admin`