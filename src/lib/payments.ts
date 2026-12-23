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

export const PAYMENT_SORTS = ["newest", "oldest"] as const;

export type PaymentSort = (typeof PAYMENT_SORTS)[number];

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

export type PaymentsListMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type PaymentsListResponse = {
  data: PublicPayment[];
  meta: PaymentsListMeta;
};

export type PaymentListParams = {
  status?: PaymentStatus;
  sort?: PaymentSort;
  page?: number;
  limit?: number;
};

/** Server-validated booking reference format (`CS-` + 10 hex characters). */
export const BOOKING_REF_PATTERN = /^CS-[A-F0-9]{10}$/i;

export type AdminTransactionListParams = {
  status?: PaymentStatus;
  appointmentId?: string;
  patientId?: string;
  doctorId?: string;
  bookingRef?: string;
  /** Inclusive visit-date lower bound (`YYYY-MM-DD`). */
  fromDate?: string;
  /** Inclusive visit-date upper bound (`YYYY-MM-DD`). */
  toDate?: string;
  sort?: PaymentSort;
  page?: number;
  limit?: number;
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
  if (!value || typeof value !== "object" || Array.isArray(value)) {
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

function parsePaymentsMeta(value: unknown): PaymentsListMeta {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Unexpected payments response");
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
    throw new Error("Unexpected payments response");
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

type PaymentQuery = Record<string, string | number | boolean | null | undefined>;

async function fetchPaymentPage(
  path: string,
  query: PaymentQuery,
  signal?: AbortSignal,
): Promise<PaymentsListResponse> {
  const response = await apiClient.get<{ data?: unknown; meta?: unknown }>(
    path,
    { query, signal },
  );

  if (!response || !Array.isArray(response.data)) {
    throw new Error("Unexpected payments response");
  }

  const rawData: unknown[] = response.data;
  const data = rawData.map((item) => parsePayment(item, "payments"));
  const meta = parsePaymentsMeta(response.meta);

  return { data, meta };
}

/** Fetches one server-paginated page of the signed-in patient's payments. */
export async function fetchPayments(
  params: PaymentListParams = {},
  signal?: AbortSignal,
): Promise<PaymentsListResponse> {
  return fetchPaymentPage(
    "/api/payments",
    {
      status: params.status,
      sort: params.sort,
      page: params.page,
      limit: params.limit,
    },
    signal,
  );
}

/**
 * Fetches one admin-wide, server-paginated page of every payment/transaction
 * through `GET /api/admin/transactions`.
 */
export async function fetchAdminTransactions(
  params: AdminTransactionListParams = {},
  signal?: AbortSignal,
): Promise<PaymentsListResponse> {
  return fetchPaymentPage(
    "/api/admin/transactions",
    {
      status: params.status,
      appointmentId: params.appointmentId,
      patientId: params.patientId,
      doctorId: params.doctorId,
      bookingRef: params.bookingRef,
      fromDate: params.fromDate,
      toDate: params.toDate,
      sort: params.sort,
      page: params.page,
      limit: params.limit,
    },
    signal,
  );
}
