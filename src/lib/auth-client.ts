"use client";

import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

import { API_BASE_URL } from "@/lib/api-client";

/**
 * Better Auth browser client. Session requests go to the Express API
 * (`/api/auth/*`) with the session cookie attached.
 *
 * `inferAdditionalFields` mirrors the server's custom `role` user field so
 * `signUp.email`, `setUser`-style helpers, and `useSession()` are typed.
 */
export const authClient = createAuthClient({
  baseURL: API_BASE_URL,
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

export type UserRole = "admin" | "operator" | "user";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
};

const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  operator: "Operator",
  user: "Patient",
};

const DASHBOARD_HREFS: Record<UserRole, string> = {
  admin: "/dashboard/admin",
  operator: "/dashboard/operator",
  user: "/dashboard/patient",
};

export function normalizeRole(role: unknown): UserRole {
  return role === "admin" || role === "operator" ? role : "user";
}

export function getRoleLabel(role: UserRole): string {
  return ROLE_LABELS[role];
}

export function getDashboardHref(role: UserRole): string {
  return DASHBOARD_HREFS[role];
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

type RawSessionUser = {
  id?: string;
  name?: string;
  email?: string;
  image?: string | null;
  role?: unknown;
};

/**
 * Reads the current Better Auth session and normalizes the user shape,
 * including the custom `role` field (`admin | operator | user`).
 */
export function useAuth() {
  const { data, isPending, error, refetch } = authClient.useSession();
  const rawUser = data?.user as RawSessionUser | undefined;

  const user: SessionUser | null = rawUser
    ? {
        id: rawUser.id ?? "",
        name: rawUser.name?.trim() || "CareSync member",
        email: rawUser.email ?? "",
        image: rawUser.image ?? null,
        role: normalizeRole(rawUser.role),
      }
    : null;

  return { user, isPending, error, refetch };
}
