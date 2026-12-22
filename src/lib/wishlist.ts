/**
 * Patient wishlist (bookmarked doctors) API helpers.
 *
 * Every endpoint requires an authenticated session; `apiClient` includes the
 * session cookie with each request.
 */

import { ApiError, apiClient } from "@/lib/api-client";
import { fetchDoctor, type PublicDoctor } from "@/lib/doctors";

export type WishlistItem = {
  id: string;
  doctorId: string;
  createdAt: string;
};

export type WishlistListResponse = {
  data: WishlistItem[];
  meta: { total: number };
};

export type WishlistAddResponse = {
  wishlistItem: WishlistItem;
  created: boolean;
};

export type WishlistRemoveResponse = {
  deleted: boolean;
  doctorId: string;
};

/** A bookmarked doctor joined with their public profile for dashboard cards. */
export type SavedSpecialist = {
  wishlistItemId: string;
  doctorId: string;
  savedAt: string;
  doctor: PublicDoctor;
};

export async function fetchWishlist(
  signal?: AbortSignal,
): Promise<WishlistItem[]> {
  const response = await apiClient.get<WishlistListResponse>("/api/wishlist", {
    signal,
  });

  if (!response || !Array.isArray(response.data)) {
    throw new Error("Unexpected wishlist response");
  }

  return response.data;
}

/**
 * Loads bookmarked doctors with their public profiles.
 *
 * The wishlist API only returns `{ id, doctorId, createdAt }`, so each entry is
 * joined with `GET /api/doctors/:id`. Stale bookmarks that point at deleted or
 * suspended doctors (400/404) are skipped instead of failing the whole list.
 */
export async function fetchSavedSpecialists(
  signal?: AbortSignal,
): Promise<SavedSpecialist[]> {
  const items = await fetchWishlist(signal);
  if (items.length === 0) return [];

  const results = await Promise.all(
    items.map(async (item): Promise<SavedSpecialist | null> => {
      try {
        const doctor = await fetchDoctor(item.doctorId, signal);
        return {
          wishlistItemId: item.id,
          doctorId: item.doctorId,
          savedAt: item.createdAt,
          doctor,
        };
      } catch (error: unknown) {
        if (error instanceof DOMException && error.name === "AbortError") {
          throw error;
        }
        if (signal?.aborted) {
          throw error;
        }
        if (
          error instanceof ApiError &&
          (error.status === 404 || error.status === 400)
        ) {
          return null;
        }
        throw error;
      }
    }),
  );

  return results.filter(
    (result): result is SavedSpecialist => result !== null,
  );
}

export function addDoctorToWishlist(doctorId: string) {
  return apiClient.post<WishlistAddResponse>("/api/wishlist", { doctorId });
}

export function removeDoctorFromWishlist(doctorId: string) {
  return apiClient.delete<WishlistRemoveResponse>(
    `/api/wishlist/${encodeURIComponent(doctorId)}`,
  );
}
