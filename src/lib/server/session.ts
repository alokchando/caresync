import { cache } from "react";
import { headers } from "next/headers";

import {
  normalizeSessionUser,
  type SessionInfo,
  type SessionPayload,
} from "@/lib/auth-shared";

/**
 * Server-side session verification helpers.
 *
 * This module is only imported from server code (route handlers / server
 * components). It forwards the incoming request's cookie header to the
 * Express API's Better Auth `get-session` endpoint and returns a small,
 * normalized result that never includes the raw session token.
 */

const SESSION_TIMEOUT_MS = 8_000;

function getApiBaseUrl(): string {
  return (
    process.env.API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "http://localhost:5000"
  ).replace(/\/+$/, "");
}

export type ServerSessionResult =
  | { status: "authenticated"; session: SessionPayload }
  | { status: "unauthenticated" }
  | { status: "unavailable" };

function readExpiresAt(rawSession: unknown): string | null {
  if (!rawSession || typeof rawSession !== "object") return null;
  const value = (rawSession as Record<string, unknown>).expiresAt;
  if (typeof value === "string" && value.trim()) return value;
  return null;
}

/**
 * Calls `GET {API_URL}/api/auth/get-session` with the caller's cookies.
 *
 * - `authenticated`: upstream returned a valid `{ user, session }` payload
 * - `unauthenticated`: upstream returned `200` with an empty / `null` body
 * - `unavailable`: upstream errored, timed out, or returned unusable data
 */
export async function requestSession(
  cookieHeader: string | null,
): Promise<ServerSessionResult> {
  const url = `${getApiBaseUrl()}/api/auth/get-session`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(SESSION_TIMEOUT_MS),
    });
  } catch {
    return { status: "unavailable" };
  }

  if (!response.ok) {
    return { status: "unavailable" };
  }

  let data: unknown;
  try {
    const text = await response.text();
    if (!text.trim()) {
      return { status: "unauthenticated" };
    }
    data = JSON.parse(text);
  } catch {
    return { status: "unavailable" };
  }

  if (data === null) {
    return { status: "unauthenticated" };
  }
  if (typeof data !== "object") {
    return { status: "unavailable" };
  }

  const record = data as Record<string, unknown>;
  const user = normalizeSessionUser(record.user);
  if (!user) {
    return { status: "unavailable" };
  }

  // Only expose safe session metadata. The raw session token (and any other
  // upstream session fields) never leaves the server.
  const session: SessionInfo = {
    expiresAt: readExpiresAt(record.session),
  };

  return { status: "authenticated", session: { user, session } };
}

/**
 * Reads the session for the current server request. Cached per request with
 * React `cache` so multiple server components share one upstream call.
 */
export const getServerSession = cache(async (): Promise<ServerSessionResult> => {
  const requestHeaders = await headers();
  return requestSession(requestHeaders.get("cookie"));
});
