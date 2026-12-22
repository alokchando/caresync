/**
 * Appointment booking + Stripe Checkout helpers.
 *
 * Booking is a two-step flow: `POST /api/appointments` atomically claims the
 * selected slot for the signed-in patient, then `POST /api/payments/checkout`
 * creates (or reuses) a Stripe Checkout Session for that appointment.
 */

import { apiClient } from "@/lib/api-client";

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "in-progress"
  | "completed"
  | "cancelled";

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

export type CreateAppointmentInput = {
  slotId: string;
  reason?: string;
};

export type CreateAppointmentResponse = {
  appointment: PublicAppointment;
};

export type CheckoutResponse = {
  payment: {
    id: string;
    bookingRef: string;
    status: string;
    amount: number;
    currency: string;
  };
  checkoutUrl: string;
  sessionId: string | null;
  reused: boolean;
};

export async function createAppointment(
  input: CreateAppointmentInput,
): Promise<PublicAppointment> {
  const response = await apiClient.post<CreateAppointmentResponse>(
    "/api/appointments",
    input,
  );

  if (
    !response ||
    !response.appointment ||
    typeof response.appointment.id !== "string"
  ) {
    throw new Error("Unexpected appointment response");
  }

  return response.appointment;
}

export async function createCheckoutSession(
  appointmentId: string,
): Promise<CheckoutResponse> {
  const response = await apiClient.post<CheckoutResponse>(
    "/api/payments/checkout",
    { appointmentId },
  );

  if (
    !response ||
    typeof response.checkoutUrl !== "string" ||
    !response.checkoutUrl
  ) {
    throw new Error("Unexpected checkout response");
  }

  return response;
}

/** Extracts the backend error code (`data.error.code`) from an API error. */
export function getApiErrorCode(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const data = (error as { data?: unknown }).data;
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  const nested = record.error;
  if (nested && typeof nested === "object") {
    const code = (nested as Record<string, unknown>).code;
    return typeof code === "string" ? code : null;
  }
  return typeof record.code === "string" ? record.code : null;
}
