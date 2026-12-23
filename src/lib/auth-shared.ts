/**
 * Shared auth types and pure helpers used by both server and client code.
 *
 * Keep this module free of directives and environment-specific imports so it
 * can be imported from route handlers, server helpers, and client components.
 */

export type UserRole = "admin" | "operator" | "user";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: UserRole;
};

/** Safe, non-sensitive session metadata exposed to the browser. */
export type SessionInfo = {
  expiresAt: string | null;
};

export type SessionPayload = {
  user: SessionUser;
  session: SessionInfo;
};

/** Response body of `GET /api/auth/session`. */
export type SessionResponseBody =
  | { status: "authenticated"; user: SessionUser; session: SessionInfo }
  | { status: "unauthenticated" }
  | { status: "unavailable"; message: string };

export const SESSION_UNAVAILABLE_MESSAGE =
  "We couldn't verify your session right now. Please try again.";

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  operator: "Operator",
  user: "Patient",
};

export const DASHBOARD_HREFS: Record<UserRole, string> = {
  admin: "/dashboard/admin",
  operator: "/dashboard/operator",
  user: "/dashboard/patient",
};

export const USER_ROLES: readonly UserRole[] = ["admin", "operator", "user"];

export function normalizeRole(role: unknown): UserRole {
  return role === "admin" || role === "operator" ? role : "user";
}

export function getRoleLabel(role: UserRole): string {
  return ROLE_LABELS[role];
}

export function getDashboardHref(role: UserRole): string {
  return DASHBOARD_HREFS[role];
}

export const PATIENT_APPOINTMENTS_HREF = "/dashboard/patient/appointments";

/**
 * Appointments menu destination for each role:
 * - patients manage bookings at `/dashboard/patient/appointments`
 * - operators work the patient queue at `/dashboard/operator/patients`
 * - admins have no separate appointments list; they land on the admin overview
 */
export function getAppointmentsHref(role: UserRole): string {
  if (role === "operator") return "/dashboard/operator/patients";
  if (role === "admin") return "/dashboard/admin";
  return PATIENT_APPOINTMENTS_HREF;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Normalizes an untrusted raw user object (from Better Auth or an API
 * response) into the minimal `SessionUser` shape. Returns `null` when the
 * value does not look like a user.
 */
export function normalizeSessionUser(rawUser: unknown): SessionUser | null {
  if (!rawUser || typeof rawUser !== "object") return null;

  const record = rawUser as Record<string, unknown>;
  const id = typeof record.id === "string" ? record.id.trim() : "";
  const email = typeof record.email === "string" ? record.email.trim() : "";
  if (!id && !email) return null;

  const name = typeof record.name === "string" ? record.name.trim() : "";
  const avatarUrl =
    typeof record.avatarUrl === "string" && record.avatarUrl.trim()
      ? record.avatarUrl.trim()
      : null;
  const image =
    avatarUrl ??
    (typeof record.image === "string" && record.image.trim()
      ? record.image.trim()
      : null);

  return {
    id,
    name: name || "CareSync member",
    email,
    image,
    role: normalizeRole(record.role),
  };
}

const MAX_REDIRECT_PATH_LENGTH = 2048;
const REDIRECT_SENTINEL_ORIGIN = "http://caresync.invalid";

function isAuthEntryPath(pathname: string): boolean {
  return (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/auth" ||
    pathname.startsWith("/auth/")
  );
}

function isApiPath(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

/**
 * Sanitizes a `?next=` redirect target so it can only point to a path on this
 * origin. Returns `null` for absolute URLs, protocol-relative URLs, paths with
 * backslashes or control characters, and auth/API entry points.
 */
export function sanitizeNextPath(next: unknown): string | null {
  if (typeof next !== "string") return null;

  const value = next.trim();
  if (!value || value.length > MAX_REDIRECT_PATH_LENGTH) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\")) return null;
  // Browsers strip tabs/newlines when parsing URLs, which could turn a path
  // like "/\t/evil.example" into "//evil.example". Reject all whitespace and
  // control characters outright; encoded spaces (%20) remain valid.
  if (/[\s\u0000-\u001F\u007F]/.test(value)) return null;

  let parsed: URL;
  try {
    parsed = new URL(value, REDIRECT_SENTINEL_ORIGIN);
  } catch {
    return null;
  }

  if (parsed.origin !== REDIRECT_SENTINEL_ORIGIN) return null;
  if (!parsed.pathname.startsWith("/") || parsed.pathname.startsWith("//")) {
    return null;
  }
  if (isAuthEntryPath(parsed.pathname) || isApiPath(parsed.pathname)) {
    return null;
  }

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

/**
 * Returns which role owns a `/dashboard/*` path, or `null` when the path is
 * not a role-specific dashboard.
 */
export function getDashboardRoleForPath(pathname: string): UserRole | null {
  const normalized = pathname.replace(/\/+$/, "") || "/";

  for (const role of USER_ROLES) {
    const href = DASHBOARD_HREFS[role];
    if (normalized === href || normalized.startsWith(`${href}/`)) {
      return role;
    }
  }

  return null;
}

/**
 * Picks where to send a user after a successful sign-in:
 * - a safe same-origin `next` path when present and allowed for their role
 * - their own role dashboard otherwise (including when `next` points at
 *   another role's dashboard)
 */
export function resolvePostAuthRedirect(
  role: UserRole,
  next?: string | null,
): string {
  const fallback = getDashboardHref(role);
  const safeNext = sanitizeNextPath(next);
  if (!safeNext) return fallback;

  const pathname = safeNext.split(/[?#]/, 1)[0] ?? "";
  const requiredRole = getDashboardRoleForPath(pathname);
  if (requiredRole && requiredRole !== role) return fallback;

  return safeNext;
}

function buildAuthEntryHref(
  path: "/login" | "/register",
  next?: string | null,
): string {
  const safeNext = sanitizeNextPath(next);
  if (!safeNext) return path;
  return `${path}?next=${encodeURIComponent(safeNext)}`;
}

export function buildLoginHref(next?: string | null): string {
  return buildAuthEntryHref("/login", next);
}

export function buildRegisterHref(next?: string | null): string {
  return buildAuthEntryHref("/register", next);
}
