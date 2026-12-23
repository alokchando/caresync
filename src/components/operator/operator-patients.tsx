"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  CalendarCheckIcon,
  CalendarDaysIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  ClipboardListIcon,
  ClockIcon,
  FileTextIcon,
  HospitalIcon,
  NotebookPenIcon,
  PillIcon,
  RefreshCwIcon,
  StethoscopeIcon,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  APPOINTMENT_STATUS_LABELS,
  AppointmentStatusBadge,
} from "@/components/appointments/appointment-status-badge";
import { PatientChartSheet } from "@/components/operator/patient-chart-sheet";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import {
  fetchAppointments,
  type AppointmentSort,
  type AppointmentStatus,
  type AppointmentsListMeta,
  type PublicAppointment,
} from "@/lib/appointments";
import { buildLoginHref, getInitials, useAuth } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 8;
const QUEUE_PATH = "/dashboard/operator/patients";

type LoadStatus = "loading" | "success" | "error";
type StatusFilter = AppointmentStatus | "all";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: APPOINTMENT_STATUS_LABELS.pending },
  { value: "confirmed", label: APPOINTMENT_STATUS_LABELS.confirmed },
  { value: "in-progress", label: APPOINTMENT_STATUS_LABELS["in-progress"] },
  { value: "completed", label: APPOINTMENT_STATUS_LABELS.completed },
  { value: "cancelled", label: APPOINTMENT_STATUS_LABELS.cancelled },
];

const SORT_OPTIONS: { value: AppointmentSort; label: string }[] = [
  { value: "date_time_asc", label: "Date: soonest first" },
  { value: "date_time_desc", label: "Date: latest first" },
  { value: "newest", label: "Recently booked" },
];

const STATUS_HINTS: Record<
  AppointmentStatus,
  { text: string; action: string; icon: LucideIcon }
> = {
  pending: {
    text: "New booking waiting for confirmation. Open the chart to confirm or start the visit.",
    action: "Open chart",
    icon: CalendarCheckIcon,
  },
  confirmed: {
    text: "Booking confirmed. Start the consultation when the patient arrives.",
    action: "Open chart",
    icon: ClockIcon,
  },
  "in-progress": {
    text: "Consultation underway. Record notes, issue a prescription, and complete the visit.",
    action: "Continue visit",
    icon: StethoscopeIcon,
  },
  completed: {
    text: "Consultation complete. Review or update the clinical record any time.",
    action: "View record",
    icon: FileTextIcon,
  },
  cancelled: {
    text: "This appointment was cancelled and its slot was released.",
    action: "View details",
    icon: CircleAlertIcon,
  },
};

function formatDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return date;
  const value = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  if (Number.isNaN(value.getTime())) return date;
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(value);
}

function formatTime(time: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return time;
  const hours = Number(match[1]);
  const minutes = match[2];
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}

function formatDateTime(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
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
      return "Your account can't manage the patient queue. Sign in with an operator account to continue.";
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "The appointments service is temporarily unavailable. Please try again in a moment.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't load your patient queue right now. Please try again.";
}

type QueueCardProps = {
  appointment: PublicAppointment;
  onOpen: (appointment: PublicAppointment) => void;
};

function QueueCard({ appointment, onOpen }: QueueCardProps) {
  const hint = STATUS_HINTS[appointment.status];
  const ActionIcon = hint.icon;
  const patientLabel = appointment.patientName || "CareSync patient";
  const completedAt = formatDateTime(appointment.completedAt);
  const cancelledAt = formatDateTime(appointment.cancelledAt);
  const hasNotes = Boolean(appointment.notes);
  const hasPrescription = Boolean(appointment.prescription);

  return (
    <article className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs transition-colors hover:border-emerald-500/35 dark:hover:border-emerald-400/25 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <Avatar size="lg">
            <AvatarFallback className="bg-emerald-500/10 text-sm font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
              {getInitials(patientLabel)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="text-base font-semibold tracking-tight break-words">
                {patientLabel}
              </h3>
              <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                Ref #{appointment.id.slice(-6).toUpperCase()}
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <HospitalIcon aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="break-words">
                {appointment.clinic || "CareSync clinic"}
              </span>
            </p>
            {appointment.doctorName ? (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <StethoscopeIcon
                  aria-hidden="true"
                  className="size-3.5 shrink-0"
                />
                <span className="break-words">{appointment.doctorName}</span>
              </p>
            ) : null}
          </div>
        </div>

        <AppointmentStatusBadge status={appointment.status} className="w-fit" />
      </div>

      <dl className="mt-5 grid gap-3 rounded-xl border border-border/60 bg-muted/30 p-4 sm:grid-cols-2">
        <div className="flex items-start gap-2.5">
          <CalendarDaysIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
          />
          <div>
            <dt className="text-xs text-muted-foreground">Date</dt>
            <dd className="mt-0.5 text-sm font-medium">
              {formatDate(appointment.date)}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <ClockIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
          />
          <div>
            <dt className="text-xs text-muted-foreground">Time</dt>
            <dd className="mt-0.5 text-sm font-medium">
              {formatTime(appointment.startTime)} –{" "}
              {formatTime(appointment.endTime)}
            </dd>
          </div>
        </div>
      </dl>

      <div className="mt-4">
        <h4 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <NotebookPenIcon aria-hidden="true" className="size-3.5" />
          Symptoms & reason for visit
        </h4>
        {appointment.reason ? (
          <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed break-words whitespace-pre-line">
            {appointment.reason}
          </p>
        ) : (
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            No symptoms or reason were provided at booking.
          </p>
        )}
      </div>

      {appointment.status !== "cancelled" ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium",
              hasNotes
                ? "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                : "bg-muted/60 text-muted-foreground",
            )}
          >
            <ClipboardListIcon aria-hidden="true" className="size-3" />
            {hasNotes ? "Notes recorded" : "Notes pending"}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium",
              hasPrescription
                ? "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                : "bg-muted/60 text-muted-foreground",
            )}
          >
            <PillIcon aria-hidden="true" className="size-3" />
            {hasPrescription ? "Prescription issued" : "Prescription pending"}
          </span>
        </div>
      ) : null}

      {completedAt ? (
        <p className="mt-3 text-xs text-muted-foreground">
          Completed on {completedAt}.
        </p>
      ) : null}
      {cancelledAt ? (
        <p className="mt-3 text-xs text-muted-foreground">
          Cancelled on {cancelledAt}. The slot was released back to availability.
        </p>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted-foreground">
          {hint.text}
        </p>
        <Button
          type="button"
          variant={
            appointment.status === "completed" ||
            appointment.status === "cancelled"
              ? "outline"
              : "default"
          }
          size="sm"
          className="h-9 w-full shrink-0 sm:w-auto"
          onClick={() => onOpen(appointment)}
        >
          <ActionIcon aria-hidden="true" />
          {hint.action}
        </Button>
      </div>
    </article>
  );
}

function ListSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading patient queue" className="space-y-4">
      <span role="status" className="sr-only">
        Loading patient queue…
      </span>
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          aria-hidden="true"
          className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="size-10 animate-pulse rounded-full bg-muted" />
              <div className="space-y-2">
                <div className="h-4 w-40 animate-pulse rounded bg-muted" />
                <div className="h-3 w-32 animate-pulse rounded bg-muted" />
              </div>
            </div>
            <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
          </div>
          <div className="mt-5 grid gap-3 rounded-xl border border-border/60 bg-muted/30 p-4 sm:grid-cols-2">
            <div className="h-9 w-36 animate-pulse rounded bg-muted" />
            <div className="h-9 w-36 animate-pulse rounded bg-muted" />
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-3 w-24 animate-pulse rounded bg-muted" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-muted" />
          </div>
          <div className="mt-5 h-9 w-32 animate-pulse rounded-lg bg-muted" />
        </div>
      ))}
    </div>
  );
}

/**
 * Operator patient queue backed by `GET /api/appointments`. Lists the
 * signed-in operator's appointments with status filters, sorting, and
 * server-side pagination. Selecting a patient opens `PatientChartSheet` with
 * symptoms, visit history, status progression, and the digital prescription
 * & notes form.
 */
export function OperatorPatients() {
  const router = useRouter();
  const { user, clearSession } = useAuth();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<AppointmentSort>("date_time_asc");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [appointments, setAppointments] = useState<PublicAppointment[]>([]);
  const [meta, setMeta] = useState<AppointmentsListMeta | null>(null);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedAppointment, setSelectedAppointment] =
    useState<PublicAppointment | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    const controller = new AbortController();
    let active = true;

    fetchAppointments(
      {
        doctorId: user.id,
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

        setAppointments(response.data);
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
            description: "Please sign in again to manage the patient queue.",
          });
          clearSession();
          router.replace(buildLoginHref(QUEUE_PATH));
          return;
        }

        setLoadError(describeLoadError(error));
        setLoadStatus("error");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [user?.id, statusFilter, sort, page, reloadKey, clearSession, router]);

  function resetForReload() {
    setLoadStatus("loading");
    setLoadError(null);
    setAppointments([]);
    setMeta(null);
  }

  function refreshList(nextPage?: number) {
    if (typeof nextPage === "number") setPage(nextPage);
    resetForReload();
    setReloadKey((key) => key + 1);
  }

  function handleFilterChange(next: StatusFilter) {
    if (next === statusFilter) return;
    setStatusFilter(next);
    setPage(1);
    resetForReload();
  }

  function handleSortChange(next: AppointmentSort) {
    if (next === sort) return;
    setSort(next);
    setPage(1);
    resetForReload();
  }

  function handlePageChange(nextPage: number) {
    if (!meta) return;
    if (nextPage < 1 || nextPage > meta.totalPages || nextPage === page) return;
    refreshList(nextPage);
  }

  function handleRefresh() {
    refreshList();
  }

  function handleUpdated(updated: PublicAppointment) {
    setSelectedAppointment(updated);

    if (statusFilter !== "all" && updated.status !== statusFilter) {
      // The visit no longer matches the active filter; reload the queue
      // behind the sheet so pagination and totals stay accurate.
      refreshList();
      return;
    }

    setAppointments((previous) =>
      previous.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  function handleStale() {
    setSelectedAppointment(null);
    refreshList();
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

  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-emerald-50/60 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:bg-emerald-400/10 dark:text-emerald-300">
              <ClipboardListIcon aria-hidden="true" className="size-3.5" />
              Operator queue
            </span>
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Patient queue
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Work through your clinic&apos;s visits in one place. Open a patient
              to review symptoms and history, progress the consultation status,
              and record notes with a digital prescription.
            </p>
          </div>

          <Button asChild variant="outline" className="h-9 w-fit shrink-0">
            <Link href="/dashboard/operator">
              <ArrowLeftIcon aria-hidden="true" />
              Dashboard
            </Link>
          </Button>
        </header>

        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter patient queue by status"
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

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="queue-sort" className="sr-only">
              Sort patient queue
            </label>
            <select
              id="queue-sort"
              value={sort}
              onChange={(event) =>
                handleSortChange(event.target.value as AppointmentSort)
              }
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {loadStatus === "success" && meta ? (
              <p aria-live="polite" className="text-xs text-muted-foreground">
                {meta.total === 0
                  ? "No appointments"
                  : `${meta.total} appointment${meta.total === 1 ? "" : "s"}`}
              </p>
            ) : null}

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={handleRefresh}
              disabled={loadStatus === "loading"}
              aria-label="Refresh patient queue"
              title="Refresh patient queue"
            >
              <RefreshCwIcon
                aria-hidden="true"
                className={cn(loadStatus === "loading" && "animate-spin")}
              />
            </Button>
          </div>
        </div>

        <div className="mt-6">
          {loadStatus === "loading" ? <ListSkeleton /> : null}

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
              <h2 className="mt-4 text-lg font-semibold tracking-tight">
                We couldn&apos;t load the patient queue
              </h2>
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
          appointments.length === 0 &&
          meta ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center shadow-xs sm:p-12">
              <span
                aria-hidden="true"
                className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
              >
                <ClipboardListIcon className="size-5" />
              </span>
              <h2 className="mt-4 text-lg font-semibold tracking-tight">
                {statusFilter === "all"
                  ? "Your patient queue is empty"
                  : `No ${activeFilterLabel.toLowerCase()} appointments`}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                {statusFilter === "all"
                  ? "When a patient books one of your consultation slots, their visit will appear here with symptoms, history, and clinical tools."
                  : `You don't have any ${activeFilterLabel.toLowerCase()} appointments right now.`}
              </p>
              <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
                {statusFilter !== "all" ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9"
                    onClick={() => handleFilterChange("all")}
                  >
                    View all appointments
                  </Button>
                ) : null}
                <Button asChild variant="outline" className="h-9">
                  <Link href="/dashboard/operator/slots">
                    <CalendarDaysIcon aria-hidden="true" />
                    Manage slots
                  </Link>
                </Button>
              </div>
            </div>
          ) : null}

          {loadStatus === "success" && appointments.length > 0 ? (
            <>
              <div className="space-y-4">
                {appointments.map((appointment) => (
                  <QueueCard
                    key={appointment.id}
                    appointment={appointment}
                    onOpen={setSelectedAppointment}
                  />
                ))}
              </div>

              {meta ? (
                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    Showing {firstOnPage}–{lastOnPage} of {meta.total}{" "}
                    appointment{meta.total === 1 ? "" : "s"}
                  </p>

                  {meta.totalPages > 1 ? (
                    <nav
                      aria-label="Patient queue pagination"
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
                            aria-current={
                              item === meta.page ? "page" : undefined
                            }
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

      {selectedAppointment ? (
        <PatientChartSheet
          key={selectedAppointment.id}
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          onUpdated={handleUpdated}
          onStale={handleStale}
        />
      ) : null}
    </div>
  );
}
