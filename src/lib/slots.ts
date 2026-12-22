/**
 * Public consultation slot helpers.
 *
 * Slots are keyed by the doctor's operator user id (`SlotPublic.doctorId`),
 * while public doctor profiles expose their profile id (`PublicDoctor.id`).
 * Because the public doctor DTO does not include the operator user id, live
 * availability for a profile is matched by the snapshotted `doctorName`.
 */

import { apiClient } from "@/lib/api-client";

export type SlotPublic = {
  id: string;
  doctorId: string;
  doctorName: string;
  clinic: string;
  date: string;
  startTime: string;
  endTime: string;
  isBooked: boolean;
  createdAt: string;
  updatedAt: string;
};

export type SlotsListMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type SlotsListResponse = {
  data: SlotPublic[];
  meta: SlotsListMeta;
};

const SLOTS_PAGE_LIMIT = 100;
const MAX_SLOTS_PAGES = 5;

/** Today's UTC calendar date (`YYYY-MM-DD`), matching the API's date filters. */
export function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Fetches unbooked slots from today onward and keeps the ones belonging to
 * the given doctor name. Paginates through the public slot list until every
 * page is scanned (capped to avoid unbounded requests on huge datasets).
 */
export async function fetchDoctorAvailableSlots(
  doctorName: string,
  signal?: AbortSignal,
): Promise<SlotPublic[]> {
  const normalizedName = doctorName.trim().toLowerCase();
  if (!normalizedName) return [];

  const matches: SlotPublic[] = [];
  const seenIds = new Set<string>();
  const fromDate = getTodayDateString();

  for (let page = 1; page <= MAX_SLOTS_PAGES; page += 1) {
    const response = await apiClient.get<SlotsListResponse>("/api/slots", {
      query: {
        isBooked: false,
        fromDate,
        sort: "date_time_asc",
        page,
        limit: SLOTS_PAGE_LIMIT,
      },
      signal,
    });

    if (
      !response ||
      !Array.isArray(response.data) ||
      !response.meta ||
      typeof response.meta.hasNextPage !== "boolean"
    ) {
      throw new Error("Unexpected slots response");
    }

    for (const slot of response.data) {
      if (
        slot.isBooked === false &&
        slot.doctorName.trim().toLowerCase() === normalizedName &&
        !seenIds.has(slot.id)
      ) {
        seenIds.add(slot.id);
        matches.push(slot);
      }
    }

    if (!response.meta.hasNextPage || response.data.length === 0) break;
  }

  return matches.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.startTime.localeCompare(b.startTime);
  });
}
