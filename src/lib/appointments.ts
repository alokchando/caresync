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
  doctorId?: string;
  patientId?: string;
  slotId?: string;
  date?: string;
  fromDate?: string;
  toDate?: string;
  sort?: AppointmentSort;
  page?: number;
  limit?: number;
};

export type UpdateAppointmentInput = {
  /** Omit to save notes/prescription without changing status. */
  status?: AppointmentStatus;
  notes?: string;
  prescription?: string;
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

/** Fetches one server-paginated page of role-scoped appointments. */
export async function fetchAppointments(
  params: AppointmentListParams = {},
  signal?: AbortSignal,
): Promise<AppointmentsListResponse> {
  const response = await apiClient.get<{ data?: unknown; meta?: unknown }>(
    "/api/appointments",
    {
      query: {
        status: params.status,
        doctorId: params.doctorId,
        patientId: params.patientId,
        slotId: params.slotId,
        date: params.date,
        fromDate: params.fromDate,
        toDate: params.toDate,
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
 * Updates an appointment's status and/or clinical fields
 * (`PATCH /api/appointments/:id/status`). Omit `status` to save notes and
 * prescription without transitioning; attends doctor or admin only.
 */
export async function updateAppointmentStatus(
  id: string,
  input: UpdateAppointmentInput,
  signal?: AbortSignal,
): Promise<PublicAppointment> {
  const trimmed = id.trim();
  if (!APPOINTMENT_ID_PATTERN.test(trimmed)) {
    throw new Error("Invalid appointment id");
  }

  const body: { status?: AppointmentStatus; notes?: string; prescription?: string } =
    {};
  if (input.status !== undefined) body.status = input.status;
  if (input.notes !== undefined) body.notes = input.notes.trim();
  if (input.prescription !== undefined) body.prescription = input.prescription.trim();

  if (
    body.status === undefined &&
    body.notes === undefined &&
    body.prescription === undefined
  ) {
    throw new Error("Nothing to update");
  }

  const response = await apiClient.patch<{ appointment?: unknown }>(
    `/api/appointments/${encodeURIComponent(trimmed)}/status`,
    body,
    { signal },
  );

  return parseAppointment(response?.appointment, "appointment");
}

/**
 * Cancels a pending appointment for the signed-in patient. The backend
 * releases the appointment's slot so it can be booked again.
 */
export async function cancelAppointment(
  id: string,
  signal?: AbortSignal,
): Promise<PublicAppointment> {
  return updateAppointmentStatus(id, { status: "cancelled" }, signal);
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
