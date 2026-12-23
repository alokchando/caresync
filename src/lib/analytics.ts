/**
 * Operator analytics helpers.
 *
 * `GET /api/analytics/operator` returns aggregate metrics for the signed-in
 * operator (`doctorId = operator user id`):
 * `{ totalRevenue, monthlyAppointments, avgRating, completedCount,
 * totalAppointments, paidCount, ratingCount, currency, month }`.
 */

import { apiClient } from "@/lib/api-client";

export type OperatorAnalytics = {
  /** Paid revenue in major currency units (e.g. USD), rounded to 2 decimals. */
  totalRevenue: number;
  /** Appointments scheduled in the current UTC month (`YYYY-MM`). */
  monthlyAppointments: number;
  /** Average rating in [1, 5], or `null` when the operator has no ratings. */
  avgRating: number | null;
  /** Appointments with status `completed`. */
  completedCount: number;
  /** All appointments where the operator is the treating doctor. */
  totalAppointments: number;
  /** Number of paid payments counted in `totalRevenue`. */
  paidCount: number;
  /** Number of ratings counted in `avgRating`. */
  ratingCount: number;
  /** Lowercase ISO currency code, e.g. `usd`. */
  currency: string;
  /** UTC month used for `monthlyAppointments` (`YYYY-MM`). */
  month: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function readNonNegativeNumber(
  record: Record<string, unknown>,
  key: string,
): number {
  const value = record[key];
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error("Unexpected analytics response");
  }
  return Math.max(0, value);
}

function parseOperatorAnalytics(value: unknown): OperatorAnalytics {
  if (!isRecord(value)) {
    throw new Error("Unexpected analytics response");
  }

  let avgRating: number | null = null;
  if (typeof value.avgRating === "number" && Number.isFinite(value.avgRating)) {
    avgRating = Math.min(5, Math.max(1, value.avgRating));
  } else if (value.avgRating === null || value.avgRating === undefined) {
    avgRating = null;
  } else {
    throw new Error("Unexpected analytics response");
  }

  return {
    totalRevenue: readNonNegativeNumber(value, "totalRevenue"),
    monthlyAppointments: readNonNegativeNumber(value, "monthlyAppointments"),
    avgRating,
    completedCount: readNonNegativeNumber(value, "completedCount"),
    totalAppointments: readNonNegativeNumber(value, "totalAppointments"),
    paidCount: readNonNegativeNumber(value, "paidCount"),
    ratingCount: readNonNegativeNumber(value, "ratingCount"),
    currency: asTrimmedString(value.currency).toLowerCase() || "usd",
    month: asTrimmedString(value.month),
  };
}

/** Calls `GET /api/analytics/operator` and normalizes the response shape. */
export async function fetchOperatorAnalytics(
  signal?: AbortSignal,
): Promise<OperatorAnalytics> {
  const response = await apiClient.get<unknown>("/api/analytics/operator", {
    signal,
  });
  return parseOperatorAnalytics(response);
}
