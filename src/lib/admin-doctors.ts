/**
 * Admin doctor moderation helpers.
 *
 * Backed by the admin-only Express routes:
 * - `GET   /api/admin/doctors` — full directory with moderation state
 * - `PATCH /api/admin/doctors/:id/verify` — approve/verify a profile
 * - `PATCH /api/admin/doctors/:id/reject` — reject with a reason
 * - `PATCH /api/admin/doctors/:id/badge` — assign/clear a profile badge
 * - `PATCH /api/admin/doctors/:id/suspend` — suspend or reactivate
 * - `PATCH /api/admin/users/:userId/role` — change a linked account's role
 */

import { apiClient } from "@/lib/api-client";
import {
  DOCTOR_SORT_OPTIONS,
  type DoctorBadge,
  type DoctorSort,
  type DoctorsListMeta,
  type PublicDoctor,
} from "@/lib/doctors";

export { DOCTOR_SORT_OPTIONS };
export type { DoctorSort };

export const VERIFICATION_STATUSES = [
  "pending",
  "approved",
  "rejected",
] as const;

export type DoctorVerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const VERIFICATION_STATUS_LABELS: Record<
  DoctorVerificationStatus,
  string
> = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
};

export const DOCTOR_BADGES = [
  "featured",
  "top-rated",
  "rising-star",
] as const;

export type DoctorBadgeValue = (typeof DOCTOR_BADGES)[number];

export const DOCTOR_BADGE_LABELS: Record<DoctorBadgeValue, string> = {
  featured: "Featured",
  "top-rated": "Top rated",
  "rising-star": "Rising star",
};

export const DOCTOR_BADGE_OPTIONS: {
  value: DoctorBadgeValue | "none";
  label: string;
  hint: string;
}[] = [
  { value: "none", label: "No badge", hint: "Show the verified check only" },
  {
    value: "featured",
    label: DOCTOR_BADGE_LABELS.featured,
    hint: "Highlight on the home page and directory",
  },
  {
    value: "top-rated",
    label: DOCTOR_BADGE_LABELS["top-rated"],
    hint: "Mark as a top-rated specialist",
  },
  {
    value: "rising-star",
    label: DOCTOR_BADGE_LABELS["rising-star"],
    hint: "Highlight newer specialists gaining traction",
  },
];

export const ADMIN_USER_ROLES = ["user", "operator", "admin"] as const;

export type AdminUserRole = (typeof ADMIN_USER_ROLES)[number];

export const ADMIN_USER_ROLE_OPTIONS: {
  value: AdminUserRole;
  label: string;
  hint: string;
}[] = [
  { value: "user", label: "Patient", hint: "Can book and manage own visits" },
  {
    value: "operator",
    label: "Operator",
    hint: "Manages slots, patient queue, and doctor profile",
  },
  { value: "admin", label: "Admin", hint: "Full platform moderation access" },
];

/** Admin-facing doctor shape (`DoctorProfile` + public profile fields). */
export type AdminDoctor = PublicDoctor & {
  userId: string;
  verificationStatus: DoctorVerificationStatus;
  rejectionReason: string | null;
  suspended: boolean;
  suspensionReason: string | null;
  suspendedAt: string | null;
  verifiedBy: string | null;
};

export type AdminDoctorListMeta = DoctorsListMeta;

export type AdminDoctorListResponse = {
  data: AdminDoctor[];
  meta: AdminDoctorListMeta;
};

export type AdminDoctorListParams = {
  status?: DoctorVerificationStatus;
  suspended?: boolean;
  q?: string;
  sort?: DoctorSort;
  page?: number;
  limit?: number;
};

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: AdminUserRole;
};

const OBJECT_ID_PATTERN = /^[a-f0-9]{24}$/i;

export function isValidDoctorId(value: string): boolean {
  return OBJECT_ID_PATTERN.test(value.trim());
}

export function isDoctorVerificationStatus(
  value: unknown,
): value is DoctorVerificationStatus {
  return (
    typeof value === "string" &&
    (VERIFICATION_STATUSES as readonly string[]).includes(value)
  );
}

export function isDoctorBadgeValue(value: unknown): value is DoctorBadgeValue {
  return (
    typeof value === "string" &&
    (DOCTOR_BADGES as readonly string[]).includes(value)
  );
}

export function isAdminUserRole(value: unknown): value is AdminUserRole {
  return (
    typeof value === "string" &&
    (ADMIN_USER_ROLES as readonly string[]).includes(value)
  );
}

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asTrimmedString(item))
    .filter((item) => item.length > 0);
}

function asNullableString(value: unknown): string | null {
  const trimmed = asTrimmedString(value);
  return trimmed ? trimmed : null;
}

function asFiniteNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function parseBadge(value: unknown): DoctorBadge {
  if (value === null || value === undefined) return null;
  return isDoctorBadgeValue(value) ? value : null;
}

function parseAdminDoctor(value: unknown, label: string): AdminDoctor {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Unexpected ${label} response`);
  }

  const record = value as Record<string, unknown>;
  const id = asTrimmedString(record.id);
  const fullName = asTrimmedString(record.fullName);
  const userId = asTrimmedString(record.userId);
  const verificationStatus = record.verificationStatus;

  if (
    !id ||
    !fullName ||
    !userId ||
    !isDoctorVerificationStatus(verificationStatus)
  ) {
    throw new Error(`Unexpected ${label} response`);
  }

  return {
    id,
    fullName,
    department: asTrimmedString(record.department),
    specialization: asTrimmedString(record.specialization),
    qualifications: asStringArray(record.qualifications),
    bio: asTrimmedString(record.bio),
    fee: asFiniteNumber(record.fee),
    location: asTrimmedString(record.location),
    experienceYears: asFiniteNumber(record.experienceYears),
    languages: asStringArray(record.languages),
    avatarUrl: asTrimmedString(record.avatarUrl),
    verified: record.verified === true,
    badge: parseBadge(record.badge),
    verifiedAt: asNullableString(record.verifiedAt),
    createdAt: asNullableString(record.createdAt) ?? "",
    updatedAt: asNullableString(record.updatedAt) ?? "",
    userId,
    verificationStatus,
    rejectionReason: asNullableString(record.rejectionReason),
    suspended: record.suspended === true,
    suspensionReason: asNullableString(record.suspensionReason),
    suspendedAt: asNullableString(record.suspendedAt),
    verifiedBy: asNullableString(record.verifiedBy),
  };
}

function parseAdminDoctorsMeta(value: unknown): AdminDoctorListMeta {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Unexpected admin doctors response");
  }

  const record = value as Record<string, unknown>;
  const total = record.total;
  const page = record.page;
  const limit = record.limit;

  if (
    typeof total !== "number" ||
    typeof page !== "number" ||
    typeof limit !== "number" ||
    !Number.isFinite(total) ||
    !Number.isFinite(page) ||
    !Number.isFinite(limit) ||
    page < 1 ||
    limit < 1
  ) {
    throw new Error("Unexpected admin doctors response");
  }

  const totalPages =
    typeof record.totalPages === "number" && Number.isFinite(record.totalPages)
      ? record.totalPages
      : Math.ceil(total / limit);

  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage:
      typeof record.hasNextPage === "boolean"
        ? record.hasNextPage
        : page * limit < total,
    hasPreviousPage:
      typeof record.hasPreviousPage === "boolean"
        ? record.hasPreviousPage
        : page > 1,
  };
}

/** Fetches one server-paginated page of the admin doctor directory. */
export async function fetchAdminDoctors(
  params: AdminDoctorListParams = {},
  signal?: AbortSignal,
): Promise<AdminDoctorListResponse> {
  const response = await apiClient.get<{ data?: unknown; meta?: unknown }>(
    "/api/admin/doctors",
    {
      query: {
        status: params.status,
        suspended:
          params.suspended === undefined ? undefined : String(params.suspended),
        q: params.q,
        sort: params.sort,
        page: params.page,
        limit: params.limit,
      },
      signal,
    },
  );

  if (!response || !Array.isArray(response.data)) {
    throw new Error("Unexpected admin doctors response");
  }

  const rawData = response.data;
  return {
    data: rawData.map((item) => parseAdminDoctor(item, "admin doctors")),
    meta: parseAdminDoctorsMeta(response.meta),
  };
}

function requireDoctorId(id: string): string {
  const trimmed = id.trim();
  if (!isValidDoctorId(trimmed)) {
    throw new Error("Invalid doctor id");
  }
  return trimmed;
}

async function parseDoctorMutationResponse(
  response: { doctor?: unknown } | undefined,
): Promise<AdminDoctor> {
  return parseAdminDoctor(response?.doctor, "doctor");
}

/** Approves and verifies a doctor profile (`PATCH /:id/verify`). */
export async function approveAdminDoctor(
  id: string,
  signal?: AbortSignal,
): Promise<AdminDoctor> {
  const response = await apiClient.patch<{ doctor?: unknown }>(
    `/api/admin/doctors/${encodeURIComponent(requireDoctorId(id))}/verify`,
    undefined,
    { signal },
  );
  return parseDoctorMutationResponse(response);
}

/** Rejects a doctor profile with a 3–300 character reason. */
export async function rejectAdminDoctor(
  id: string,
  reason: string,
  signal?: AbortSignal,
): Promise<AdminDoctor> {
  const response = await apiClient.patch<{ doctor?: unknown }>(
    `/api/admin/doctors/${encodeURIComponent(requireDoctorId(id))}/reject`,
    { reason: reason.trim() },
    { signal },
  );
  return parseDoctorMutationResponse(response);
}

/** Assigns or clears an approved doctor's profile badge. */
export async function setAdminDoctorBadge(
  id: string,
  badge: DoctorBadgeValue | null,
  signal?: AbortSignal,
): Promise<AdminDoctor> {
  const response = await apiClient.patch<{ doctor?: unknown }>(
    `/api/admin/doctors/${encodeURIComponent(requireDoctorId(id))}/badge`,
    { badge },
    { signal },
  );
  return parseDoctorMutationResponse(response);
}

/** Suspends or reactivates a doctor profile. */
export async function setAdminDoctorSuspended(
  id: string,
  suspended: boolean,
  reason?: string,
  signal?: AbortSignal,
): Promise<AdminDoctor> {
  const body: { suspended: boolean; reason?: string } = { suspended };
  if (suspended && reason && reason.trim()) {
    body.reason = reason.trim();
  }

  const response = await apiClient.patch<{ doctor?: unknown }>(
    `/api/admin/doctors/${encodeURIComponent(requireDoctorId(id))}/suspend`,
    body,
    { signal },
  );
  return parseDoctorMutationResponse(response);
}

function parseAdminUser(value: unknown): AdminUser {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Unexpected user response");
  }

  const record = value as Record<string, unknown>;
  const id = asTrimmedString(record.id);
  const role = record.role;
  if (!id || !isAdminUserRole(role)) {
    throw new Error("Unexpected user response");
  }

  return {
    id,
    name: asTrimmedString(record.name),
    email: asTrimmedString(record.email),
    role,
  };
}

/** Changes a linked user account's role (`PATCH /api/admin/users/:id/role`). */
export async function updateUserRole(
  userId: string,
  role: AdminUserRole,
  signal?: AbortSignal,
): Promise<AdminUser> {
  const trimmed = userId.trim();
  if (!OBJECT_ID_PATTERN.test(trimmed)) {
    throw new Error("Invalid user id");
  }

  const response = await apiClient.patch<{ user?: unknown }>(
    `/api/admin/users/${encodeURIComponent(trimmed)}/role`,
    { role },
    { signal },
  );

  return parseAdminUser(response?.user);
}
