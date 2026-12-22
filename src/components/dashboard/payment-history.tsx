"use client";

import { useEffect, useState } from "react";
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
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  fetchPayments,
  type PaymentSort,
  type PaymentStatus,
  type PaymentsListMeta,
  type PublicPayment,
} from "@/lib/payments";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 8;

type StatusFilter = PaymentStatus | "all";
type LoadStatus = "loading" | "success" | "error";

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

function describeLoadError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "Your account can't view patient payments. Sign in with a patient account to continue.";
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "The payments service is temporarily unavailable. Please try again in a moment.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't load your payment history right now. Please try again.";
}

function TableSkeleton() {
  return (
    <div
      aria-busy="true"
      className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xs"
    >
      <span role="status" className="sr-only">
        Loading your payment history…
      </span>
      <div aria-hidden="true" className="h-10 bg-muted/30" />
      {[0, 1, 2, 3, 4].map((row) => (
        <div
          key={row}
          aria-hidden="true"
          className="flex items-center gap-4 border-t border-border/60 px-4 py-4"
        >
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
          <div className="h-4 flex-1 animate-pulse rounded bg-muted" />
          <div className="hidden h-4 w-24 animate-pulse rounded bg-muted sm:block" />
          <div className="h-4 w-20 animate-pulse rounded bg-muted" />
          <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
          <div className="hidden h-8 w-28 animate-pulse rounded-lg bg-muted lg:block" />
        </div>
      ))}
    </div>
  );
}

/**
 * Patient payment history table backed by `GET /api/payments`.
 *
 * Supports server-side status filtering, newest/oldest sorting, and
 * pagination. Paid rows offer a PDF invoice download through
 * `downloadPaymentInvoice()`; unpaid rows never expose a download.
 */
export function PaymentHistory() {
  const router = useRouter();
  const { clearSession } = useAuth();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<PaymentSort>("newest");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [payments, setPayments] = useState<PublicPayment[]>([]);
  const [meta, setMeta] = useState<PaymentsListMeta | null>(null);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchPayments(
      {
        status: statusFilter === "all" ? undefined : statusFilter,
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

        setPayments(response.data);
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
            description:
              "Please sign in again to view your payment history.",
          });
          clearSession();
          router.replace(buildLoginHref("/dashboard/patient"));
          return;
        }

        setLoadError(describeLoadError(error));
        setLoadStatus("error");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [statusFilter, sort, page, reloadKey, clearSession, router]);

  function resetForReload() {
    setLoadStatus("loading");
    setLoadError(null);
    setPayments([]);
    setMeta(null);
  }

  function handleFilterChange(next: StatusFilter) {
    if (next === statusFilter) return;
    setStatusFilter(next);
    setPage(1);
    resetForReload();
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
    <div>
      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold tracking-tight">
          Payment history
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Review consultation payments, filter by status, and download a PDF
          invoice for paid bookings.
        </p>
      </div>

      <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter payments by status"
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
                  "rounded-full px-3 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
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
                ? "No payments"
                : `${meta.total} payment${meta.total === 1 ? "" : "s"}`}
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
            aria-label="Refresh payment history"
            title="Refresh payment history"
          >
            <RefreshCwIcon
              aria-hidden="true"
              className={cn(loadStatus === "loading" && "animate-spin")}
            />
          </Button>
        </div>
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
              We couldn&apos;t load your payments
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
        payments.length === 0 &&
        meta ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center shadow-xs sm:p-12">
            <span
              aria-hidden="true"
              className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
            >
              <ReceiptTextIcon className="size-5" />
            </span>
            <h3 className="mt-4 text-lg font-semibold tracking-tight">
              {statusFilter === "all"
                ? "No payments yet"
                : `No ${activeFilterLabel.toLowerCase()} payments`}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
              {statusFilter === "all"
                ? "When you pay for a consultation, the payment and its invoice will appear here."
                : `You don't have any ${activeFilterLabel.toLowerCase()} payments right now.`}
            </p>
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              {statusFilter !== "all" ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-9"
                  onClick={() => handleFilterChange("all")}
                >
                  View all payments
                </Button>
              ) : null}
              <Button asChild className="h-9">
                <Link href="/specialists">
                  <SearchIcon aria-hidden="true" />
                  Find a specialist
                </Link>
              </Button>
            </div>
          </div>
        ) : null}

        {loadStatus === "success" && payments.length > 0 ? (
          <>
            <div className="overflow-hidden rounded-2xl border border-border/70 bg-card text-card-foreground shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                  <caption className="sr-only">
                    Payment history for your CareSync consultations
                  </caption>
                  <thead>
                    <tr className="border-b border-border/70 bg-muted/30 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                      <th scope="col" className="px-4 py-3">
                        Date
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Specialist / clinic
                      </th>
                      <th scope="col" className="px-4 py-3">
                        Booking ref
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
                    {payments.map((payment) => (
                      <tr
                        key={payment.id}
                        className="align-top transition-colors hover:bg-muted/20"
                      >
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <p className="font-medium">
                            {formatInvoiceDate(
                              payment.paidAt ?? payment.createdAt,
                            )}
                          </p>
                          <p
                            className="mt-0.5 text-xs text-muted-foreground"
                            title={
                              payment.paidAt
                                ? formatInvoiceDateTime(payment.paidAt)
                                : formatInvoiceDateTime(payment.createdAt)
                            }
                          >
                            {payment.paidAt ? "Paid" : "Created"}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium">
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
                        <td className="px-4 py-3.5">
                          <p className="font-mono text-xs font-medium">
                            {payment.bookingRef ||
                              payment.id.slice(-8).toUpperCase()}
                          </p>
                          {payment.txId ? (
                            <p
                              className="mt-0.5 max-w-40 truncate font-mono text-[11px] text-muted-foreground"
                              title={payment.txId}
                            >
                              {payment.txId}
                            </p>
                          ) : null}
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
                              className="mt-0.5 max-w-44 truncate text-xs text-muted-foreground"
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
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {meta ? (
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  Showing {firstOnPage}–{lastOnPage} of {meta.total} payment
                  {meta.total === 1 ? "" : "s"}
                </p>

                {meta.totalPages > 1 ? (
                  <nav
                    aria-label="Payment history pagination"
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
    </div>
  );
}
