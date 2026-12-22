/**
 * Appointment booking helpers.
 *
 * Booking is a two-step flow: `POST /api/appointments` atomically claims the
 * selected slot for the signed-in patient, then the patient is sent to
 * `/checkout/[appointmentId]` (see `src/lib/payments.ts`) to create or reuse a
 * Stripe Checkout Session and redirect to Stripe.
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


