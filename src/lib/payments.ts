/**
 * Stripe Checkout + payment status helpers.
 *
 * The checkout flow is:
 * 1. `POST /api/payments/checkout` creates (or reuses) a Checkout Session for
 *    an appointment and returns the Stripe `checkoutUrl`.
 * 2. Stripe redirects back to `/payment/success`, `/payment/fail`, or
 *    `/payment/cancel` with `?session_id=...`.
 * 3. Those pages reconcile/report the outcome through the payment API and poll
 *    `GET /api/payments/status/:bookingRef` until the DB status settles.
 */

import { apiClient } from "@/lib/api-client";

export const PAYMENT_STATUSES = [
  "pending",
  "paid",
  "failed",
  "cancelled",
  "expired",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export type PaymentOutcome = "success" | "fail" | "cancel";

/** `PaymentPublic` DTO returned by the CareSync payments API. */
export type PublicPayment = {
  id: string;
  appointmentId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  clinic: string;
  date: string;
  startTime: string;
  endTime: string;
  /** Amount in minor units (cents). */
  amount: number;
  currency: string;
  status: PaymentStatus;
  bookingRef: string;
  description: string;
  sessionId: string | null;
  checkoutUrl: string | null;
  checkoutExpiresAt: string | null;
  txId: string | null;
  paidAt: string | null;
  failedAt: string | null;
  cancelledAt: string | null;
  expiredAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CheckoutResponse = {
  payment: PublicPayment;
  checkoutUrl: string;
  sessionId: string | null;
  reused: boolean;
};

/** Stripe appends `session_id` to the redirect URL; `bookingRef` is also accepted. */
export type PaymentRef = {
  sessionId?: string | null;
  bookingRef?: string | null;
};

function isPaymentStatus(value: unknown): value is PaymentStatus {
  return (
    typeof value === "string" &&
    (PAYMENT_STATUSES as readonly string[]).includes(value)
  );
}

function parsePayment(value: unknown, label: string): PublicPayment {
  if (!value || typeof value !== "object") {
    throw new Error(`Unexpected ${label} response`);
  }

  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.appointmentId !== "string" ||
    typeof record.bookingRef !== "string" ||
    !isPaymentStatus(record.status)
  ) {
    throw new Error(`Unexpected ${label} response`);
  }

  return value as PublicPayment;
}

function refQuery(ref: PaymentRef): Record<string, string> {
  const query: Record<string, string> = {};
  if (ref.bookingRef) query.bookingRef = ref.bookingRef;
  if (ref.sessionId) query.session_id = ref.sessionId;
  return query;
}

function refBody(ref: PaymentRef): Record<string, string> {
  const body: Record<string, string> = {};
  if (ref.bookingRef) body.bookingRef = ref.bookingRef;
  if (ref.sessionId) body.session_id = ref.sessionId;
  return body;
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

/**
 * `GET /api/payments/success` reconciles the payment with Stripe (marking it
 * paid only when Stripe confirms the charge) and returns its current status.
 */
export async function syncPaymentSuccess(
  ref: PaymentRef,
): Promise<{ payment: PublicPayment; paid: boolean }> {
  const response = await apiClient.get<{ payment?: unknown; paid?: unknown }>(
    "/api/payments/success",
    { query: refQuery(ref) },
  );
  const payment = parsePayment(response?.payment, "payment status");
  return { payment, paid: response?.paid === true || payment.status === "paid" };
}

/**
 * `POST /api/payments/fail|cancel` records the outcome reported by the
 * redirect. The backend re-checks Stripe first, so a session that was actually
 * paid is never downgraded.
 */
export async function recordPaymentOutcome(
  outcome: Extract<PaymentOutcome, "fail" | "cancel">,
  ref: PaymentRef,
): Promise<{ payment: PublicPayment; paid: boolean }> {
  const response = await apiClient.post<{
    payment?: unknown;
    paid?: unknown;
    status?: unknown;
  }>(`/api/payments/${outcome}`, refBody(ref));
  const payment = parsePayment(response?.payment, "payment outcome");
  return { payment, paid: response?.paid === true || payment.status === "paid" };
}

/**
 * `GET /api/payments/status/:bookingRef` syncs the payment from Stripe and
 * returns the persisted status. Used for polling after the redirect.
 */
export async function syncPaymentStatus(
  bookingRef: string,
): Promise<PublicPayment> {
  const response = await apiClient.get<{ payment?: unknown }>(
    `/api/payments/status/${encodeURIComponent(bookingRef)}`,
  );
  return parsePayment(response?.payment, "payment status");
}
