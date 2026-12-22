/**
 * Appointment booking and listing helpers.
 *
 * Booking is a two-step flow: `POST /api/appointments` atomically claims the
 * selected slot for the signed-in patient, then the patient is sent to
 * `/checkout/[appointmentId]` (see `src/lib/payments.ts`) to create or reuse a
 * Stripe Checkout Session and redirect to Stripe.
 *
 * Patients can list their own appointments with `GET /api/appointments` and
 * cancel a pending booking with `PATCH /api/appointments/:id/status`.
 */

import { apiClient } from "@/lib/api-client";

export const APPOINTMENT_STATUSES = [
  "pending",
  "confirmed",
  "in-progress",
  "completed",
  "cancelled",
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_SORTS = [
  "newest",
  "date_time_asc",
  "date_time_desc",
] as const;

export type AppointmentSort = (typeof APPOINTMENT_SORTS)[number];

export type PublicAppointment = {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  clinic: string;
  slotId: string;
  date: string;
  startTime: string;
  endTime: string;
  status: AppointmentStatus;
  reason: string;
  notes: string;
  prescription: string;
  completedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AppointmentsListMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type AppointmentsListResponse = {
  data: PublicAppointment[];
  meta: AppointmentsListMeta;
};

export type AppointmentListParams = {
  status?: AppointmentStatus;
  sort?: AppointmentSort;
  page?: number;
  limit?: number;
};

export type CreateAppointmentInput = {
  slotId: string;
  reason?: string;
};

export type CreateAppointmentResponse = {
  appointment: PublicAppointment;
};

const APPOINTMENT_ID_PATTERN = /^[a-f0-9]{24}$/i;

export function isAppointmentStatus(value: unknown): value is AppointmentStatus {
  return (
    typeof value === "string" &&
    (APPOINTMENT_STATUSES as readonly string[]).includes(value)
  );
}

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asNullableString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function parseAppointment(value: unknown, label: string): PublicAppointment {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Unexpected ${label} response`);
  }

  const record = value as Record<string, unknown>;
  const id = asTrimmedString(record.id);
  const status = record.status;

  if (!id || !isAppointmentStatus(status)) {
    throw new Error(`Unexpected ${label} response`);
  }

  return {
    id,
    patientId: asTrimmedString(record.patientId),
    patientName: asTrimmedString(record.patientName),
    doctorId: asTrimmedString(record.doctorId),
    doctorName: asTrimmedString(record.doctorName),
    clinic: asTrimmedString(record.clinic),
    slotId: asTrimmedString(record.slotId),
    date: asTrimmedString(record.date),
    startTime: asTrimmedString(record.startTime),
    endTime: asTrimmedString(record.endTime),
    status,
    reason: asTrimmedString(record.reason),
    notes: asTrimmedString(record.notes),
    prescription: asTrimmedString(record.prescription),
    completedAt: asNullableString(record.completedAt),
    cancelledAt: asNullableString(record.cancelledAt),
    createdAt: asTrimmedString(record.createdAt),
    updatedAt: asTrimmedString(record.updatedAt),
  };
}

function parseAppointmentsMeta(value: unknown): AppointmentsListMeta {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Unexpected appointments response");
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
    throw new Error("Unexpected appointments response");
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

/** Fetches one server-paginated page of the signed-in patient's appointments. */
export async function fetchAppointments(
  params: AppointmentListParams = {},
  signal?: AbortSignal,
): Promise<AppointmentsListResponse> {
  const response = await apiClient.get<{ data?: unknown; meta?: unknown }>(
    "/api/appointments",
    {
      query: {
        status: params.status,
        sort: params.sort,
        page: params.page,
        limit: params.limit,
      },
      signal,
    },
  );

  if (!response || !Array.isArray(response.data)) {
    throw new Error("Unexpected appointments response");
  }

  const rawData: unknown[] = response.data;
  const data = rawData.map((item) => parseAppointment(item, "appointments"));
  const meta = parseAppointmentsMeta(response.meta);

  return { data, meta };
}

/**
 * Cancels a pending appointment for the signed-in patient. The backend
 * releases the appointment's slot so it can be booked again.
 */
export async function cancelAppointment(
  id: string,
  signal?: AbortSignal,
): Promise<PublicAppointment> {
  const trimmed = id.trim();
  if (!APPOINTMENT_ID_PATTERN.test(trimmed)) {
    throw new Error("Invalid appointment id");
  }

  const response = await apiClient.patch<{ appointment?: unknown }>(
    `/api/appointments/${encodeURIComponent(trimmed)}/status`,
    { status: "cancelled" },
    { signal },
  );

  return parseAppointment(response?.appointment, "appointment");
}

export async function createAppointment(
  input: CreateAppointmentInput,
): Promise<PublicAppointment> {
  const response = await apiClient.post<CreateAppointmentResponse>(
    "/api/appointments",
    input,
  );

  return parseAppointment(response?.appointment, "appointment");
}
