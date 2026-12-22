/**
 * Profile API + validation helpers for `GET /api/auth/me` and
 * `PATCH /api/auth/profile`.
 */

import { apiClient } from "@/lib/api-client";
import { normalizeRole, type UserRole } from "@/lib/auth-shared";

export type ProfileUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  role: UserRole;
  bio: string;
  phone: string;
  avatarUrl: string;
  clinic: string;
};

export type ProfileUpdateInput = {
  name: string;
  bio: string;
  phone: string;
  avatarUrl: string;
  /** Operator clinic name; omitted for patient accounts. */
  clinic?: string;
};

export type ProfileField = keyof ProfileUpdateInput;
export type ProfileFieldErrors = Partial<Record<ProfileField, string>>;

export const PROFILE_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  bioMax: 500,
  phoneMaxLength: 21,
  avatarUrlMax: 2048,
  clinicMax: 120,
} as const;

/** Matches the server's optional phone validation rule. */
export const PHONE_PATTERN = /^\+?[0-9][0-9\s\-()]{6,19}$/;

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function parseProfileUser(value: unknown): ProfileUser {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Unexpected profile response");
  }

  const record = value as Record<string, unknown>;
  const id = asTrimmedString(record.id);
  const email = asTrimmedString(record.email);
  if (!id && !email) {
    throw new Error("Unexpected profile response");
  }

  const image = asTrimmedString(record.image) || null;
  const avatarUrl = asTrimmedString(record.avatarUrl) || image || "";

  return {
    id,
    name: asTrimmedString(record.name),
    email,
    emailVerified: record.emailVerified === true,
    image,
    role: normalizeRole(record.role),
    bio: typeof record.bio === "string" ? record.bio : "",
    phone: typeof record.phone === "string" ? record.phone : "",
    avatarUrl,
    clinic: typeof record.clinic === "string" ? record.clinic : "",
  };
}

export function validateProfileName(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your full name.";
  if (trimmed.length < PROFILE_LIMITS.nameMin) {
    return `Name must be at least ${PROFILE_LIMITS.nameMin} characters.`;
  }
  if (trimmed.length > PROFILE_LIMITS.nameMax) {
    return `Name must be ${PROFILE_LIMITS.nameMax} characters or fewer.`;
  }
  return undefined;
}

export function validateProfileBio(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed.length > PROFILE_LIMITS.bioMax) {
    return `Bio must be ${PROFILE_LIMITS.bioMax} characters or fewer.`;
  }
  return undefined;
}

export function validateProfilePhone(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > PROFILE_LIMITS.phoneMaxLength) {
    return "Phone number is too long.";
  }
  if (!PHONE_PATTERN.test(trimmed)) {
    return "Enter a valid phone number (7–20 digits, optional + and separators).";
  }
  return undefined;
}

export function validateProfileAvatarUrl(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > PROFILE_LIMITS.avatarUrlMax) {
    return "Avatar URL is too long.";
  }

  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "Avatar URL must start with http:// or https://.";
    }
    if (!url.hostname) return "Enter a valid avatar image URL.";
  } catch {
    return "Enter a valid avatar image URL starting with http:// or https://.";
  }

  return undefined;
}

export function validateProfileClinic(value: string): string | undefined {
  if (value.trim().length > PROFILE_LIMITS.clinicMax) {
    return `Clinic name must be ${PROFILE_LIMITS.clinicMax} characters or fewer.`;
  }
  return undefined;
}

export function validateProfile(values: ProfileUpdateInput): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {};

  const nameError = validateProfileName(values.name);
  if (nameError) errors.name = nameError;

  const bioError = validateProfileBio(values.bio);
  if (bioError) errors.bio = bioError;

  const phoneError = validateProfilePhone(values.phone);
  if (phoneError) errors.phone = phoneError;

  const avatarError = validateProfileAvatarUrl(values.avatarUrl);
  if (avatarError) errors.avatarUrl = avatarError;

  if (values.clinic !== undefined) {
    const clinicError = validateProfileClinic(values.clinic);
    if (clinicError) errors.clinic = clinicError;
  }

  return errors;
}

/** Fetches the signed-in user's full profile (including bio, phone, avatarUrl). */
export async function fetchProfile(signal?: AbortSignal): Promise<ProfileUser> {
  const response = await apiClient.get<{ user?: unknown }>("/api/auth/me", {
    signal,
  });
  return parseProfileUser(response?.user);
}

/** Persists profile fields with `PATCH /api/auth/profile`. */
export async function updateProfile(
  input: ProfileUpdateInput,
): Promise<ProfileUser> {
  const payload: Record<string, string> = {
    name: input.name.trim(),
    bio: input.bio.trim(),
    phone: input.phone.trim(),
    avatarUrl: input.avatarUrl.trim(),
  };
  if (input.clinic !== undefined) {
    payload.clinic = input.clinic.trim();
  }

  const response = await apiClient.patch<{ user?: unknown }>(
    "/api/auth/profile",
    payload,
  );
  return parseProfileUser(response?.user);
}
