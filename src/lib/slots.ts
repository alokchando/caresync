/**
 * Consultation slot helpers.
 *
 * Slots are keyed by the doctor's operator user id (`SlotPublic.doctorId`),
 * while public doctor profiles expose their profile id (`PublicDoctor.id`).
 * Because the public doctor DTO does not include the operator user id, live
 * availability for a profile is matched by the snapshotted `doctorName`.
 */

import { apiClient } from "@/lib/api-client";

export const SLOT_MODES = ["in-person", "online"] as const;
export type SlotMode = (typeof SLOT_MODES)[number];

export const SLOT_MODE_LABELS: Record<SlotMode, string> = {
  "in-person": "In-person",
  online: "Online",
};

export const SLOT_SORTS = [
  "date_time_asc",
  "date_time_desc",
  "newest",
] as const;
export type SlotSort = (typeof SLOT_SORTS)[number];

export const SLOT_LIMITS = {
  feeMin: 0,
  feeMax: 10_000,
} as const;

export type SlotPublic = {
  id: string;
  doctorId: string;
  doctorName: string;
  clinic: string;
  date: string;
  startTime: string;
  endTime: string;
  fee: number;
  mode: SlotMode;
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

export type SlotListParams = {
  doctorId?: string;
  date?: string;
  fromDate?: string;
  toDate?: string;
  clinic?: string;
  isBooked?: boolean;
  sort?: SlotSort;
  page?: number;
  limit?: number;
};

export type SlotInput = {
  date: string;
  startTime: string;
  endTime: string;
  fee: number;
  mode: SlotMode;
};

export type SlotUpdateInput = Partial<SlotInput>;

const SLOTS_PAGE_LIMIT = 100;
const MAX_SLOTS_PAGES = 5;

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Today's UTC calendar date (`YYYY-MM-DD`), matching the API's date filters. */
export function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

/** True for real calendar dates in `YYYY-MM-DD` (mirrors the API rule). */
export function isValidSlotDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** True for 24-hour `HH:mm` times (mirrors the API rule). */
export function isValidSlotTime(value: string): boolean {
  return TIME_PATTERN.test(value.trim());
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function normalizeMode(value: unknown): SlotMode {
  return value === "online" ? "online" : "in-person";
}

function normalizeFee(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : 0;
}

function parseSlot(value: unknown): SlotPublic {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Unexpected slot response");
  }
  const record = value as Record<string, unknown>;
  const id = asString(record.id);
  const date = asString(record.date);
  const startTime = asString(record.startTime);
  const endTime = asString(record.endTime);
  if (!id || !date || !startTime || !endTime) {
    throw new Error("Unexpected slot response");
  }

  return {
    id,
    doctorId: asString(record.doctorId),
    doctorName: asString(record.doctorName),
    clinic: asString(record.clinic),
    date,
    startTime,
    endTime,
    fee: normalizeFee(record.fee),
    mode: normalizeMode(record.mode),
    isBooked: record.isBooked === true,
    createdAt: asString(record.createdAt),
    updatedAt: asString(record.updatedAt),
  };
}

function parseMeta(value: unknown): SlotsListMeta {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Unexpected slots response");
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.total !== "number" ||
    typeof record.page !== "number" ||
    typeof record.limit !== "number" ||
    typeof record.totalPages !== "number" ||
    typeof record.hasNextPage !== "boolean" ||
    typeof record.hasPreviousPage !== "boolean"
  ) {
    throw new Error("Unexpected slots response");
  }

  return {
    total: record.total,
    page: record.page,
    limit: record.limit,
    totalPages: record.totalPages,
    hasNextPage: record.hasNextPage,
    hasPreviousPage: record.hasPreviousPage,
  };
}

/** Fetches a page of consultation slots (`GET /api/slots`). */
export async function fetchSlots(
  params: SlotListParams = {},
  signal?: AbortSignal,
): Promise<SlotsListResponse> {
  const response = await apiClient.get<unknown>("/api/slots", {
    query: {
      doctorId: params.doctorId,
      date: params.date,
      fromDate: params.fromDate,
      toDate: params.toDate,
      clinic: params.clinic,
      isBooked: params.isBooked,
      sort: params.sort,
      page: params.page,
      limit: params.limit,
    },
    signal,
  });

  if (
    !response ||
    typeof response !== "object" ||
    Array.isArray(response) ||
    !Array.isArray((response as Record<string, unknown>).data)
  ) {
    throw new Error("Unexpected slots response");
  }

  const record = response as Record<string, unknown>;
  const data = (record.data as unknown[]).map(parseSlot);
  const meta = parseMeta(record.meta);
  return { data, meta };
}

/** Creates a slot for the signed-in operator (`POST /api/slots`). */
export async function createSlot(input: SlotInput): Promise<SlotPublic> {
  const response = await apiClient.post<{ slot?: unknown }>(
    "/api/slots",
    input,
  );
  if (!response || typeof response !== "object" || !response.slot) {
    throw new Error("Unexpected slot response");
  }
  return parseSlot(response.slot);
}

/** Updates one of the operator's slots (`PATCH /api/slots/:id`). */
export async function updateSlot(
  id: string,
  input: SlotUpdateInput,
): Promise<SlotPublic> {
  const response = await apiClient.patch<{ slot?: unknown }>(
    `/api/slots/${encodeURIComponent(id)}`,
    input,
  );
  if (!response || typeof response !== "object" || !response.slot) {
    throw new Error("Unexpected slot response");
  }
  return parseSlot(response.slot);
}

/** Deletes one of the operator's unbooked slots (`DELETE /api/slots/:id`). */
export async function deleteSlot(id: string): Promise<string> {
  const response = await apiClient.delete<{
    deleted?: unknown;
    id?: unknown;
  }>(`/api/slots/${encodeURIComponent(id)}`);
  if (
    !response ||
    typeof response !== "object" ||
    response.deleted !== true
  ) {
    throw new Error("Unexpected slot response");
  }
  return typeof response.id === "string" ? response.id : id;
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
    const response = await fetchSlots(
      {
        isBooked: false,
        fromDate,
        sort: "date_time_asc",
        page,
        limit: SLOTS_PAGE_LIMIT,
      },
      signal,
    );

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
