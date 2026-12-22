/**
 * Patient wishlist (bookmarked doctors) API helpers.
 *
 * Every endpoint requires an authenticated session; `apiClient` includes the
 * session cookie with each request.
 */

import { apiClient } from "@/lib/api-client";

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

export function addDoctorToWishlist(doctorId: string) {
  return apiClient.post<WishlistAddResponse>("/api/wishlist", { doctorId });
}

export function removeDoctorFromWishlist(doctorId: string) {
  return apiClient.delete<WishlistRemoveResponse>(
    `/api/wishlist/${encodeURIComponent(doctorId)}`,
  );
}
