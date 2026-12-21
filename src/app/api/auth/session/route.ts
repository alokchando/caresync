import { SESSION_UNAVAILABLE_MESSAGE, type SessionResponseBody } from "@/lib/auth-shared";
import { requestSession } from "@/lib/server/session";

// Session state is per-visitor and must never be cached or prerendered.
export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
  Vary: "Cookie",
} as const;

/**
 * Same-origin session hydration endpoint.
 *
 * Forwards the incoming cookie header to the Express API
 * (`GET {API_URL}/api/auth/get-session`) and returns normalized session data
 * without the raw session token. Always responds with `Cache-Control: no-store`.
 *
 * - `200 { status: "authenticated", user, session }`
 * - `200 { status: "unauthenticated" }`
 * - `503 { status: "unavailable", message }` when the session can't be verified
 */
export async function GET(request: Request) {
  const result = await requestSession(request.headers.get("cookie"));

  if (result.status === "unavailable") {
    const body: SessionResponseBody = {
      status: "unavailable",
      message: SESSION_UNAVAILABLE_MESSAGE,
    };
    return Response.json(body, { status: 503, headers: NO_STORE_HEADERS });
  }

  if (result.status === "unauthenticated") {
    const body: SessionResponseBody = { status: "unauthenticated" };
    return Response.json(body, { status: 200, headers: NO_STORE_HEADERS });
  }

  const body: SessionResponseBody = {
    status: "authenticated",
    user: result.session.user,
    session: result.session.session,
  };
  return Response.json(body, { status: 200, headers: NO_STORE_HEADERS });
}
