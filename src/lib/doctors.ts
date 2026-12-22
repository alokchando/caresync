/**
 * Public doctor directory helpers.
 *
 * The Express API exposes `GET /api/doctors` with `verified`, `department`,
 * `location`, `sort`, `page` and `limit` filters. There is no server-side
 * `badge` filter yet, so featured doctors are selected from the verified
 * directory response by their admin-assigned `badge: "featured"`.
 */

import { apiClient } from "@/lib/api-client";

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

const FEATURED_DOCTORS_LIMIT = 50;

/**
 * Fetches verified doctors from the backend and keeps only those marked with
 * the `featured` badge. Suspended profiles are already excluded by the API.
 */
export async function fetchFeaturedVerifiedDoctors(
  signal?: AbortSignal,
): Promise<PublicDoctor[]> {
  const response = await apiClient.get<DoctorsListResponse>("/api/doctors", {
    query: {
      verified: true,
      sort: "experience_desc",
      page: 1,
      limit: FEATURED_DOCTORS_LIMIT,
    },
    signal,
  });

  if (!response || !Array.isArray(response.data)) {
    throw new Error("Unexpected doctors response");
  }

  return response.data.filter(
    (doctor) => doctor.verified === true && doctor.badge === "featured",
  );
}
