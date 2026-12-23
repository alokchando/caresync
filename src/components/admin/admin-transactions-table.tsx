"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpDownIcon,
  BanIcon,
  CheckCircle2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  ClockIcon,
  DownloadIcon,
  Loader2Icon,
  ReceiptTextIcon,
  RefreshCwIcon,
  SearchIcon,
  XCircleIcon,
  XIcon,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api-client";
import { buildLoginHref, useAuth } from "@/lib/auth-client";
import {
  downloadPaymentInvoice,
  formatInvoiceDate,
  formatInvoiceDateTime,
  formatInvoiceMoney,
  formatInvoiceTime,
} from "@/lib/invoice";
import {
  BOOKING_REF_PATTERN,
  fetchAdminTransactions,
  type PaymentSort,
  type PaymentStatus,
  type PaymentsListMeta,
  type PublicPayment,
} from "@/lib/payments";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;
const ADMIN_OVERVIEW_PATH = "/dashboard/admin";

type StatusFilter = PaymentStatus | "all";
type LoadStatus = "loading" | "success" | "error";

type AppliedFilters = {
  bookingRef: string;
  fromDate: string;
  toDate: string;
};

const EMPTY_FILTERS: AppliedFilters = {
  bookingRef: "",
  fromDate: "",
  toDate: "",
};

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
];

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  paid: "Paid",
  pending: "Pending",
  failed: "Failed",
  cancelled: "Cancelled",
  expired: "Expired",
};

const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  paid: "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  pending:
    "bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
  failed: "bg-destructive/10 text-destructive dark:bg-destructive/20",
  cancelled: "bg-muted text-muted-foreground",
  expired: "bg-muted text-muted-foreground",
};

const PAYMENT_STATUS_ICONS: Record<PaymentStatus, LucideIcon> = {
  paid: CheckCircle2Icon,
  pending: ClockIcon,
  failed: XCircleIcon,
  cancelled: BanIcon,
  expired: ClockIcon,
};

function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const Icon = PAYMENT_STATUS_ICONS[status];

  return (
    <Badge
      variant="secondary"
      data-payment-status={status}
      className={cn(
        "h-6 gap-1.5 px-2.5 font-semibold",
        PAYMENT_STATUS_STYLES[status],
      )}
    >
      <Icon aria-hidden="true" />
      {PAYMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

function getPageNumbers(
  currentPage: number,
  totalPages: number,
): (number | "ellipsis")[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set<number>([
    1,
    totalPages,
    currentPage - 1,
    currentPage,
    currentPage + 1,
  ]);
  const sorted = [...pages]
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((a, b) => a - b);

  const result: (number | "ellipsis")[] = [];
  let previous = 0;
  for (const page of sorted) {
    if (previous && page - previous > 1) result.push("ellipsis");
    result.push(page);
    previous = page;
  }
  return result;
}

function describeTransactionsError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "Your account can't view platform transactions. Sign in with an admin account to continue.";
    }
    if (error.status === 400) {
      return (
        error.message ||
        "Some transaction filters are invalid. Check the booking reference and date range."
      );
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "The transactions service is temporarily unavailable. Please try again in a moment.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't load platform transactions right now. Please try again.";
}

function TableSkeleton() {
  return (
    <div
      aria-busy="true"
      className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xs"
    >
      <span role="status" className="sr-only">
        Loading platform transactions…
      </span>
      <div aria-hidden="true" className="h-10 bg-muted/30" />
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <div
          key={row}
          aria-hidden="true"
          className="flex items-center gap-4 border-t border-border/60 px-4 py-4"
        >
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
          <div className="h-4 flex-1 animate-pulse rounded bg-muted" />
          <div className="hidden h-4 w-28 animate-pulse rounded bg-muted sm:block" />
          <div className="h-4 w-20 animate-pulse rounded bg-muted" />
          <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
          <div className="hidden h-8 w-28 animate-pulse rounded-lg bg-muted lg:block" />
        </div>
      ))}
    </div>
  );
}

/**
 * Admin-wide transaction audit table backed by `GET /api/admin/transactions`.
 *
 * Every payment across CareSync is listed with server-side status filtering,
 * booking-reference search (`CS-XXXXXXXXXX`), visit-date range filters,
 * newest/oldest sorting, and pagination. Paid rows offer a PDF invoice.
 */
export function AdminTransactionsTable() {
  const router = useRouter();
  const { clearSession } = useAuth();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [bookingRefInput, setBookingRefInput] = useState("");
  const [fromDateInput, setFromDateInput] = useState("");
  const [toDateInput, setToDateInput] = useState("");
  const [filters, setFilters] = useState<AppliedFilters>(EMPTY_FILTERS);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [sort, setSort] = useState<PaymentSort>("newest");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [transactions, setTransactions] = useState<PublicPayment[]>([]);
  const [meta, setMeta] = useState<PaymentsListMeta | null>(null);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchAdminTransactions(
      {
        status: statusFilter === "all" ? undefined : statusFilter,
        bookingRef: filters.bookingRef || undefined,
        fromDate: filters.fromDate || undefined,
        toDate: filters.toDate || undefined,
        sort,
        page,
        limit: PAGE_SIZE,
      },
      controller.signal,
    )
      .then((response) => {
        if (!active) return;

        if (
          response.data.length === 0 &&
          response.meta.total > 0 &&
          response.meta.page > response.meta.totalPages
        ) {
          setPage(Math.max(1, response.meta.totalPages));
          return;
        }

        setTransactions(response.data);
        setMeta(response.meta);
        setLoadStatus("success");
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          toast.error("Session expired", {
            description: "Please sign in again to view platform transactions.",
          });
          clearSession();
          router.replace(buildLoginHref(ADMIN_OVERVIEW_PATH));
          return;
        }

        setLoadError(describeTransactionsError(error));
        setLoadStatus("error");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    statusFilter,
    filters,
    sort,
    page,
    reloadKey,
    clearSession,
    router,
  ]);

  function resetForReload() {
    setLoadStatus("loading");
    setLoadError(null);
    setTransactions([]);
    setMeta(null);
  }

  function handleFilterChange(next: StatusFilter) {
    if (next === statusFilter) return;
    setStatusFilter(next);
    setPage(1);
    resetForReload();
  }

  function handleApplyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedRef = bookingRefInput.trim().toUpperCase();
    if (normalizedRef && !BOOKING_REF_PATTERN.test(normalizedRef)) {
      setFilterError(
        "Booking reference must look like CS-XXXXXXXXXX (10 letters or numbers after CS-).",
      );
      return;
    }

    if (fromDateInput && toDateInput && fromDateInput > toDateInput) {
      setFilterError("The from date must be on or before the to date.");
      return;
    }

    setFilterError(null);
    setBookingRefInput(normalizedRef);
    setFilters({
      bookingRef: normalizedRef,
      fromDate: fromDateInput,
      toDate: toDateInput,
    });
    setPage(1);
    resetForReload();
    setReloadKey((key) => key + 1);
  }

  function handleSortToggle() {
    setSort((current) => (current === "newest" ? "oldest" : "newest"));
    setPage(1);
    resetForReload();
  }

  function handlePageChange(nextPage: number) {
    if (!meta) return;
    if (nextPage < 1 || nextPage > meta.totalPages || nextPage === page) return;
    setPage(nextPage);
    resetForReload();
  }

  function handleRefresh() {
    resetForReload();
    setReloadKey((key) => key + 1);
  }

  function handleClearFilters() {
    setStatusFilter("all");
    setBookingRefInput("");
    setFromDateInput("");
    setToDateInput("");
    setFilterError(null);
    setFilters(EMPTY_FILTERS);
    setPage(1);
    resetForReload();
    setReloadKey((key) => key + 1);
  }

  async function handleDownload(payment: PublicPayment) {
    if (payment.status !== "paid" || downloadingId !== null) return;
    setDownloadingId(payment.id);

    try {
      const fileName = await downloadPaymentInvoice(payment);
      toast.success("Invoice downloaded", { description: fileName });
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Couldn't generate the invoice PDF", {
        description:
          "Please try again. If the problem continues, refresh the page and retry.",
      });
    } finally {
      setDownloadingId(null);
    }
  }

  const hasActiveFilters =
    statusFilter !== "all" ||
    filters.bookingRef !== "" ||
    filters.fromDate !== "" ||
    filters.toDate !== "";
  const hasDraftFilters =
    bookingRefInput !== "" || fromDateInput !== "" || toDateInput !== "";
  const activeFilterLabel =
    STATUS_FILTERS.find((filter) => filter.value === statusFilter)?.label ??
    "matching";
  const pageNumbers =
    meta && meta.totalPages > 1
      ? getPageNumbers(meta.page, meta.totalPages)
      : [];
  const firstOnPage =
    meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const lastOnPage = meta ? Math.min(meta.total, meta.page * meta.limit) : 0;
  const isDownloading = downloadingId !== null;

  return (
    <section aria-labelledby="admin-transactions-title" className="mt-10">
      <div className="flex flex-col gap-2">
        <h2
          id="admin-transactions-title"
          className="text-lg font-semibold tracking-tight"
        >
          Transaction audit
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Review every payment across CareSync, filter by status, booking
          reference, or visit date range, and download a PDF invoice for paid
          bookings.
        </p>
      </div>

      <div className="mt-4 rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter transactions by status"
            className="flex flex-wrap items-center gap-1.5"
          >
            {STATUS_FILTERS.map((filter) => {
              const active = filter.value === statusFilter;
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleFilterChange(filter.value)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:justify-end">
            {loadStatus === "success" && meta ? (
              <p
                aria-live="polite"
                className="mr-auto text-xs text-muted-foreground lg:mr-1"
              >
                {meta.total === 0
                  ? "No transactions"
                  : `${meta.total} transaction${meta.total === 1 ? "" : "s"}`}
              </p>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8"
              onClick={handleSortToggle}
              aria-label={`Sort by ${sort === "newest" ? "oldest first" : "newest first"}`}
            >
              <ArrowUpDownIcon aria-hidden="true" />
              {sort === "newest" ? "Newest first" : "Oldest first"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={handleRefresh}
              disabled={loadStatus === "loading"}
              aria-label="Refresh transactions"
              title="Refresh transactions"
            >
              <RefreshCwIcon
                aria-hidden="true"
                className={cn(loadStatus === "loading" && "animate-spin")}
              />
            </Button>
          </div>
        </div>

        <form
          onSubmit={handleApplyFilters}
          className="mt-3 border-t border-border/60 pt-3"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
            <div className="space-y-1">
              <label
                htmlFor="transaction-booking-ref"
                className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase"
              >
                Booking reference
              </label>
              <div className="relative">
                <SearchIcon
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="transaction-booking-ref"
                  type="text"
                  value={bookingRefInput}
                  onChange={(event) => {
                    setBookingRefInput(event.target.value);
                    if (filterError) setFilterError(null);
                  }}
                  maxLength={20}
                  placeholder="CS-XXXXXXXXXX"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={Boolean(filterError)}
                  aria-describedby={
                    filterError ? "transaction-filter-error" : undefined
                  }
                  className="h-9 pl-8 font-mono text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="transaction-from-date"
                className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase"
              >
                Visit from
              </label>
              <Input
                id="transaction-from-date"
                type="date"
                value={fromDateInput}
                onChange={(event) => {
                  setFromDateInput(event.target.value);
                  if (filterError) setFilterError(null);
                }}
                className="h-9"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="transaction-to-date"
                className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase"
              >
                Visit to
              </label>
              <Input
                id="transaction-to-date"
                type="date"
                value={toDateInput}
                onChange={(event) => {
                  setToDateInput(event.target.value);
                  if (filterError) setFilterError(null);
                }}
                className="h-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" size="sm" className="h-9">
                <SearchIcon aria-hidden="true" />
                Apply filters
              </Button>
              {hasActiveFilters || hasDraftFilters || filterError ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9"
                  onClick={handleClearFilters}
                >
                  <XIcon aria-hidden="true" />
                  Clear
                </Button>
              ) : null}
            </div>
          </div>

          {filterError ? (
            <p
              id="transaction-filter-error"
              role="alert"
              className="mt-2 text-xs text-destructive"
            >
              {filterError}
            </p>
          ) : null}

          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            Booking references use the format CS-XXXXXXXXXX. Date filters match
            the scheduled visit date, and timestamp columns show payment
            activity recorded by the API.
          </p>
        </form>
      </div>

      <div className="mt-4">
        {loadStatus === "loading" ? <TableSkeleton /> : null}

        {loadStatus === "error" ? (
          <div
            role="alert"
            className="mx-auto max-w-xl rounded-2xl border border-destructive/30 bg-card p-6 text-center shadow-xs sm:p-8"
          >
            <span
              aria-hidden="true"
              className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive"
            >
              <CircleAlertIcon className="size-5" />
            </span>
            <h3 className="mt-4 text-lg font-semibold tracking-tight">
              We couldn&apos;t load platform transactions
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {loadError}
            </p>
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              <Button type="button" onClick={handleRefresh} className="h-10">
                <RefreshCwIcon aria-hidden="true" />
                Try again
              </Button>
              <Button asChild variant="outline" className="h-10">
                <Link href="/contact">Contact support</Link>
              </Button>
            </div>
          </div>
        ) : null}

        {loadStatus === "success" &&
        transactions.length === 0 &&
        meta ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center shadow-xs sm:p-12">
            <span
              aria-hidden="true"
              className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
            >
              <ReceiptTextIcon className="size-5" />
            </span>
            <h3 className="mt-4 text-lg font-semibold tracking-tight">
              {hasActiveFilters
                ? "No matching transactions"
                : statusFilter === "all"
                  ? "No transactions yet"
                  : `No ${activeFilterLabel.toLowerCase()} transactions`}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
              {hasActiveFilters
                ? "No payments match the current status, booking reference, or visit date filters. Try broadening your search."
                : "When patients pay for consultations, every transaction will appear here for auditing."}
            </p>
            {hasActiveFilters ? (
              <div className="mt-5 flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  className="h-9"
                  onClick={handleClearFilters}
                >
                  <XIcon aria-hidden="true" />
                  Clear filters
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {loadStatus === "success" && transactions.length > 0 ? (
          <>
            <div className="overflow-hidden rounded-2xl border border-border/70 bg-card text-card-foreground shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1040px] border-collapse text-left text-sm">
                  <caption className="sr-only">
                    Platform-wide CareSync transaction audit trail
                  </caption>
                  <thead>
                    <tr className="border-b border-border/70 bg-muted/30 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                      <th scope="col" className="px-4 py-3">
                        Date
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Booking ref
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Patient
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Specialist / clinic
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Amount
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        Invoice
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {transactions.map((payment) => {
                      const activityAt = payment.paidAt ?? payment.createdAt;
                      return (
                        <tr
                          key={payment.id}
                          className="align-top transition-colors hover:bg-muted/20"
                        >
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <p className="font-medium">
                              {formatInvoiceDate(activityAt)}
                            </p>
                            <p
                              className="mt-0.5 text-xs text-muted-foreground"
                              title={formatInvoiceDateTime(activityAt)}
                            >
                              {payment.paidAt ? "Paid" : "Created"}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-mono text-xs font-medium">
                              {payment.bookingRef ||
                                payment.id.slice(-8).toUpperCase()}
                            </p>
                            {payment.txId ? (
                              <p
                                className="mt-0.5 max-w-36 truncate font-mono text-[11px] text-muted-foreground"
                                title={payment.txId}
                              >
                                {payment.txId}
                              </p>
                            ) : (
                              <p className="mt-0.5 text-[11px] text-muted-foreground">
                                No transaction ID
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="max-w-40 font-medium break-words">
                              {payment.patientName || "CareSync patient"}
                            </p>
                            <p
                              className="mt-0.5 font-mono text-[11px] text-muted-foreground"
                              title={payment.patientId}
                            >
                              Patient #{payment.patientId.slice(-6).toUpperCase()}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="max-w-52 font-medium break-words">
                              {payment.doctorName || "CareSync specialist"}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {payment.clinic || "CareSync clinic"}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              Visit {formatInvoiceDate(payment.date)} ·{" "}
                              {formatInvoiceTime(payment.startTime)}–
                              {formatInvoiceTime(payment.endTime)}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap">
                            <p className="font-semibold">
                              {formatInvoiceMoney(
                                payment.amount,
                                payment.currency,
                              )}
                            </p>
                            {payment.description ? (
                              <p
                                className="mt-0.5 max-w-40 truncate text-xs text-muted-foreground"
                                title={payment.description}
                              >
                                {payment.description}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-4 py-3.5">
                            <PaymentStatusBadge status={payment.status} />
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {payment.status === "paid" ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8"
                                onClick={() => void handleDownload(payment)}
                                disabled={isDownloading}
                                aria-label={`Download PDF invoice for ${
                                  payment.doctorName || "consultation"
                                } (${payment.bookingRef || payment.id})`}
                              >
                                {downloadingId === payment.id ? (
                                  <Loader2Icon
                                    aria-hidden="true"
                                    className="animate-spin"
                                  />
                                ) : (
                                  <DownloadIcon aria-hidden="true" />
                                )}
                                {downloadingId === payment.id
                                  ? "Preparing…"
                                  : "Download PDF"}
                              </Button>
                            ) : (
                              <span
                                className="text-xs text-muted-foreground"
                                title="Invoices are available once the payment is paid."
                              >
                                —
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {meta ? (
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  Showing {firstOnPage}–{lastOnPage} of {meta.total} transaction
                  {meta.total === 1 ? "" : "s"}
                </p>

                {meta.totalPages > 1 ? (
                  <nav
                    aria-label="Transaction audit pagination"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8"
                      onClick={() => handlePageChange(meta.page - 1)}
                      disabled={!meta.hasPreviousPage}
                    >
                      <ChevronLeftIcon aria-hidden="true" />
                      Previous
                    </Button>

                    {pageNumbers.map((item, index) =>
                      item === "ellipsis" ? (
                        <span
                          key={`ellipsis-${index}`}
                          aria-hidden="true"
                          className="px-1 text-xs text-muted-foreground"
                        >
                          …
                        </span>
                      ) : (
                        <Button
                          key={item}
                          type="button"
                          variant={item === meta.page ? "default" : "outline"}
                          size="sm"
                          className="h-8 min-w-8 px-2.5"
                          aria-current={item === meta.page ? "page" : undefined}
                          onClick={() => handlePageChange(item)}
                        >
                          {item}
                        </Button>
                      ),
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8"
                      onClick={() => handlePageChange(meta.page + 1)}
                      disabled={!meta.hasNextPage}
                    >
                      Next
                      <ChevronRightIcon aria-hidden="true" />
                    </Button>
                  </nav>
                ) : null}
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </section>
  );
}
