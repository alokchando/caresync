/**
 * Public doctor directory helpers.
 *
 * The Express API exposes `GET /api/doctors` with `department`, `minFee`,
 * `maxFee`, `location`, `verified`, `q`, `sort`, `page` and `limit` filters.
 * There is no server-side `badge` filter yet, so featured doctors are selected
 * from the verified directory response by their admin-assigned
 * `badge: "featured"`.
 */

import { apiClient } from "@/lib/api-client";

export const DEPARTMENTS = [
  "Cardiology",
  "Dermatology",
  "Endocrinology",
  "Gastroenterology",
  "General Medicine",
  "Neurology",
  "Obstetrics & Gynecology",
  "Ophthalmology",
  "Orthopedics",
  "Pediatrics",
  "Psychiatry",
  "Pulmonology",
] as const;

export type Department = (typeof DEPARTMENTS)[number];

export const DOCTOR_SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "experience_desc", label: "Most experienced" },
  { value: "fee_asc", label: "Fee: low to high" },
  { value: "fee_desc", label: "Fee: high to low" },
  { value: "name_asc", label: "Name: A to Z" },
] as const;

export type DoctorSort = (typeof DOCTOR_SORT_OPTIONS)[number]["value"];

export const DOCTOR_SORT_VALUES = DOCTOR_SORT_OPTIONS.map(
  (option) => option.value,
) as readonly DoctorSort[];

export type DoctorBadge = "featured" | "top-rated" | "rising-star" | null;

/** Public doctor shape returned by `GET /api/doctors` (`DoctorPublic`). */
export type PublicDoctor = {
  id: string;
  fullName: string;
  department: string;
  specialization: string;
  qualifications: string[];
  bio: string;
  fee: number;
  location: string;
  experienceYears: number;
  languages: string[];
  avatarUrl: string;
  verified: boolean;
  badge: DoctorBadge;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type DoctorsListMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type DoctorsListResponse = {
  data: PublicDoctor[];
  meta: DoctorsListMeta;
};

export type DoctorListParams = {
  department?: string;
  minFee?: number;
  maxFee?: number;
  location?: string;
  verified?: boolean;
  q?: string;
  sort?: DoctorSort;
  page?: number;
  limit?: number;
};

export type DoctorResponse = {
  doctor: PublicDoctor;
};

const FEATURED_DOCTORS_LIMIT = 50;

/** Fetches one public, non-suspended doctor profile by its profile id. */
export async function fetchDoctor(
  id: string,
  signal?: AbortSignal,
): Promise<PublicDoctor> {
  const response = await apiClient.get<DoctorResponse>(
    `/api/doctors/${encodeURIComponent(id)}`,
    { signal },
  );

  if (
    !response ||
    !response.doctor ||
    typeof response.doctor.id !== "string" ||
    typeof response.doctor.fullName !== "string"
  ) {
    throw new Error("Unexpected doctor response");
  }

  return response.doctor;
}

/** Fetches one server-paginated page of the public doctor directory. */
export async function fetchDoctors(
  params: DoctorListParams = {},
  signal?: AbortSignal,
): Promise<DoctorsListResponse> {
  const response = await apiClient.get<DoctorsListResponse>("/api/doctors", {
    query: {
      department: params.department,
      minFee: params.minFee,
      maxFee: params.maxFee,
      location: params.location,
      verified: params.verified,
      q: params.q,
      sort: params.sort,
      page: params.page,
      limit: params.limit,
    },
    signal,
  });

  if (
    !response ||
    !Array.isArray(response.data) ||
    !response.meta ||
    typeof response.meta.total !== "number"
  ) {
    throw new Error("Unexpected doctors response");
  }

  return response;
}

/**
 * Fetches verified doctors from the backend and keeps only those marked with
 * the `featured` badge. Suspended profiles are already excluded by the API.
 */
export async function fetchFeaturedVerifiedDoctors(
  signal?: AbortSignal,
): Promise<PublicDoctor[]> {
  const response = await fetchDoctors(
    {
      verified: true,
      sort: "experience_desc",
      page: 1,
      limit: FEATURED_DOCTORS_LIMIT,
    },
    signal,
  );

  return response.data.filter(
    (doctor) => doctor.verified === true && doctor.badge === "featured",
  );
}
