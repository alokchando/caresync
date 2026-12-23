"use client";

import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import { useSession } from "@/components/auth/session-provider";

/**
 * Better Auth browser client. Auth actions (`signIn`, `signUp`, `signOut`)
 * go to same-origin relative `/api/auth/*`, proxied by the Next.js rewrite to
 * the Express API, with `credentials: "include"` so the session cookie is
 * first-party. Read-only session hydration for the UI goes through the
 * same-origin `/api/auth/session` route via `SessionProvider` / `useAuth()`.
 *
 * `inferAdditionalFields` mirrors the server's custom `role` user field so
 * `signUp.email` and related helpers are typed.
 */
export const authClient = createAuthClient({
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    inferAdditionalFields({
      user: {
        role: {
          type: "string",
          required: false,
          defaultValue: "user",
          input: true,
        },
      },
    }),
  ],
});

export {
  buildLoginHref,
  buildRegisterHref,
  DASHBOARD_HREFS,
  getAppointmentsHref,
  getDashboardHref,
  getDashboardRoleForPath,
  getInitials,
  getRoleLabel,
  normalizeRole,
  normalizeSessionUser,
  resolvePostAuthRedirect,
  ROLE_LABELS,
  sanitizeNextPath,
  SESSION_UNAVAILABLE_MESSAGE,
  USER_ROLES,
  type SessionInfo,
  type SessionPayload,
  type SessionResponseBody,
  type SessionUser,
  type UserRole,
} from "@/lib/auth-shared";

/**
 * Reads the hydrated session from `SessionProvider`.
 *
 * Keeps the original `{ user, isPending, error, refetch }` shape and adds
 * `status`, `session`, `refresh`, `seedUser`, `updateUser`, and `clearSession`.
 */
export function useAuth() {
  const session = useSession();

  return {
    user: session.user,
    session: session.session,
    status: session.status,
    isPending: session.isPending,
    error: session.error,
    refresh: session.refresh,
    refetch: session.refresh,
    seedUser: session.seedUser,
    updateUser: session.updateUser,
    clearSession: session.clearSession,
  };
}
