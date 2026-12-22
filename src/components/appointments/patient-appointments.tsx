"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  CalendarDaysIcon,
  CalendarX2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  ClipboardListIcon,
  ClockIcon,
  HospitalIcon,
  Loader2Icon,
  NotebookPenIcon,
  PillIcon,
  RefreshCwIcon,
  SearchIcon,
  StethoscopeIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  APPOINTMENT_STATUS_LABELS,
  AppointmentStatusBadge,
} from "@/components/appointments/appointment-status-badge";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import {
  cancelAppointment,
  fetchAppointments,
  type AppointmentStatus,
  type AppointmentsListMeta,
  type PublicAppointment,
} from "@/lib/appointments";
import { buildLoginHref, useAuth } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 8;

type StatusFilter = AppointmentStatus | "all";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: APPOINTMENT_STATUS_LABELS.pending },
  { value: "confirmed", label: APPOINTMENT_STATUS_LABELS.confirmed },
  { value: "in-progress", label: APPOINTMENT_STATUS_LABELS["in-progress"] },
  { value: "completed", label: APPOINTMENT_STATUS_LABELS.completed },
  { value: "cancelled", label: APPOINTMENT_STATUS_LABELS.cancelled },
];

type LoadStatus = "loading" | "success" | "error";

function formatTime(time: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return time;
  const hours = Number(match[1]);
  const minutes = match[2];
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}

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
      return "Your account can't view patient appointments. Sign in with a patient account to continue.";
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "The appointments service is temporarily unavailable. Please try again in a moment.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't load your appointments right now. Please try again.";
}

function describeCancelError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status === 404) {
      return "This appointment no longer exists. Refreshing your list.";
    }
    if (error.status === 409) {
      return "This appointment's status changed and it can no longer be cancelled. Refreshing your list.";
    }
    if (error.status === 403) {
      return "You don't have permission to cancel this appointment.";
    }
    if (error.status >= 500) {
      return "The appointments service had a problem cancelling this booking. Please try again.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't cancel that appointment right now. Please try again.";
}

function describeStatus(appointment: PublicAppointment): string {
  switch (appointment.status) {
    case "pending":
      return "Waiting for the clinic to confirm. You can cancel this booking while it's pending.";
    case "confirmed":
      return "Your appointment is confirmed. Please arrive a few minutes before your slot.";
    case "in-progress":
      return "Your consultation is currently in progress.";
    case "completed": {
      const completedAt = formatDateTime(appointment.completedAt);
      return completedAt
        ? `Completed on ${completedAt}.`
        : "This consultation has been completed.";
    }
    case "cancelled": {
      const cancelledAt = formatDateTime(appointment.cancelledAt);
      return cancelledAt
        ? `Cancelled on ${cancelledAt}. The slot was released.`
        : "This appointment was cancelled and the slot was released.";
    }
  }
}

type AppointmentCardProps = {
  appointment: PublicAppointment;
  isConfirming: boolean;
  isCancelling: boolean;
  cancelDisabled: boolean;
  onRequestCancel: (id: string) => void;
  onDismissCancel: () => void;
  onConfirmCancel: (appointment: PublicAppointment) => void;
};

function AppointmentCard({
  appointment,
  isConfirming,
  isCancelling,
  cancelDisabled,
  onRequestCancel,
  onDismissCancel,
  onConfirmCancel,
}: AppointmentCardProps) {
  const keepButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (isConfirming) keepButtonRef.current?.focus();
  }, [isConfirming]);

  const showBookAgain =
    appointment.status === "completed" || appointment.status === "cancelled";
  const specialistSearchHref = `/specialists?q=${encodeURIComponent(appointment.doctorName)}`;

  return (
    <article className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
          >
            <StethoscopeIcon className="size-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="text-base font-semibold tracking-tight break-words">
                {appointment.doctorName || "CareSync specialist"}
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

      {appointment.reason ? (
        <div className="mt-4">
          <h4 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <NotebookPenIcon aria-hidden="true" className="size-3.5" />
            Reason for visit
          </h4>
          <p className="mt-1.5 text-sm leading-relaxed break-words whitespace-pre-line">
            {appointment.reason}
          </p>
        </div>
      ) : null}

      {appointment.notes || appointment.prescription ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {appointment.notes ? (
            <div className="rounded-xl border border-border/70 bg-background/60 p-3.5">
              <h4 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <ClipboardListIcon aria-hidden="true" className="size-3.5" />
                Consultation notes
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed break-words whitespace-pre-line">
                {appointment.notes}
              </p>
            </div>
          ) : null}
          {appointment.prescription ? (
            <div className="rounded-xl border border-border/70 bg-background/60 p-3.5">
              <h4 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <PillIcon aria-hidden="true" className="size-3.5" />
                Prescription
              </h4>
              <p className="mt-1.5 text-sm leading-relaxed break-words whitespace-pre-line">
                {appointment.prescription}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted-foreground">
          {describeStatus(appointment)}
        </p>

        {appointment.status === "pending" && !isConfirming ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="h-9 w-full shrink-0 sm:w-auto"
            disabled={cancelDisabled}
            onClick={() => onRequestCancel(appointment.id)}
          >
            <CalendarX2Icon aria-hidden="true" />
            Cancel appointment
          </Button>
        ) : showBookAgain ? (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-9 w-full shrink-0 sm:w-auto"
          >
            <Link href={specialistSearchHref}>
              <SearchIcon aria-hidden="true" />
              Book again
            </Link>
          </Button>
        ) : null}
      </div>

      {isConfirming ? (
        <div
          role="alertdialog"
          aria-labelledby={`cancel-title-${appointment.id}`}
          aria-describedby={`cancel-description-${appointment.id}`}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !isCancelling) {
              event.stopPropagation();
              onDismissCancel();
            }
          }}
          className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 p-4"
        >
          <div className="flex items-start gap-2.5">
            <CircleAlertIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-destructive"
            />
            <div className="space-y-1">
              <p
                id={`cancel-title-${appointment.id}`}
                className="text-sm font-semibold"
              >
                Cancel this appointment?
              </p>
              <p
                id={`cancel-description-${appointment.id}`}
                className="text-xs leading-relaxed text-muted-foreground"
              >
                This will release your slot with{" "}
                {appointment.doctorName || "this specialist"} on{" "}
                {formatDate(appointment.date)} at{" "}
                {formatTime(appointment.startTime)}. This can&apos;t be undone.
              </p>
            </div>
          </div>

          <div className="mt-3.5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              ref={keepButtonRef}
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              onClick={onDismissCancel}
              disabled={isCancelling}
            >
              Keep appointment
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-9"
              onClick={() => onConfirmCancel(appointment)}
              disabled={isCancelling}
            >
              {isCancelling ? (
                <Loader2Icon aria-hidden="true" className="animate-spin" />
              ) : (
                <CalendarX2Icon aria-hidden="true" />
              )}
              {isCancelling ? "Cancelling…" : "Yes, cancel appointment"}
            </Button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

function ListSkeleton() {
  return (
    <div aria-busy="true" className="space-y-4">
      <span role="status" className="sr-only">
        Loading your appointments…
      </span>
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          aria-hidden="true"
          className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="size-11 animate-pulse rounded-xl bg-muted" />
              <div className="space-y-2">
                <div className="h-4 w-40 animate-pulse rounded bg-muted" />
                <div className="h-3 w-28 animate-pulse rounded bg-muted" />
              </div>
            </div>
            <div className="h-6 w-20 animate-pulse rounded-full bg-muted" />
          </div>
          <div className="mt-5 grid gap-3 rounded-xl border border-border/60 bg-muted/30 p-4 sm:grid-cols-2">
            <div className="h-9 w-36 animate-pulse rounded bg-muted" />
            <div className="h-9 w-36 animate-pulse rounded bg-muted" />
          </div>
          <div className="mt-5 h-3 w-2/3 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

/**
 * Patient appointments list backed by `GET /api/appointments`. Supports
 * server-side status filtering and pagination, status badges, and cancelling
 * pending bookings with an inline confirmation (no browser dialogs).
 */
export function PatientAppointments() {
  const router = useRouter();
  const { clearSession } = useAuth();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [appointments, setAppointments] = useState<PublicAppointment[]>([]);
  const [meta, setMeta] = useState<AppointmentsListMeta | null>(null);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);

  const [confirmingCancelId, setConfirmingCancelId] = useState<string | null>(
    null,
  );
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchAppointments(
      {
        status: statusFilter === "all" ? undefined : statusFilter,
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
        setConfirmingCancelId((current) =>
          current && response.data.some((item) => item.id === current)
            ? current
            : null,
        );
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          toast.error("Session expired", {
            description: "Please sign in again to view your appointments.",
          });
          clearSession();
          router.replace(buildLoginHref("/dashboard/patient/appointments"));
          return;
        }

        setLoadError(describeLoadError(error));
        setLoadStatus("error");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [statusFilter, page, reloadKey, clearSession, router]);

  const isCancelling = cancellingId !== null;

  function resetForReload() {
    setLoadStatus("loading");
    setLoadError(null);
    setAppointments([]);
    setMeta(null);
    setConfirmingCancelId(null);
  }

  function handleFilterChange(next: StatusFilter) {
    if (next === statusFilter || isCancelling) return;
    setStatusFilter(next);
    setPage(1);
    resetForReload();
  }

  function handlePageChange(nextPage: number) {
    if (!meta || isCancelling) return;
    if (nextPage < 1 || nextPage > meta.totalPages || nextPage === page) return;
    setPage(nextPage);
    resetForReload();
  }

  function handleRefresh() {
    if (isCancelling) return;
    resetForReload();
    setReloadKey((key) => key + 1);
  }

  function handleRequestCancel(id: string) {
    if (isCancelling) return;
    setConfirmingCancelId(id);
  }

  function handleDismissCancel() {
    if (isCancelling) return;
    setConfirmingCancelId(null);
  }

  function applyCancelledAppointment(updated: PublicAppointment) {
    if (statusFilter === "all" || statusFilter === "cancelled") {
      setAppointments((previous) =>
        previous.map((item) => (item.id === updated.id ? updated : item)),
      );
      return;
    }

    if (statusFilter === "pending") {
      const remaining = appointments.filter((item) => item.id !== updated.id);
      setAppointments(remaining);
      setMeta((previous) => {
        if (!previous) return previous;
        const total = Math.max(0, previous.total - 1);
        const totalPages = Math.max(1, Math.ceil(total / previous.limit));
        return {
          ...previous,
          total,
          totalPages,
          hasNextPage: previous.page < totalPages,
          hasPreviousPage: previous.page > 1,
        };
      });

      if (remaining.length === 0 && page > 1) {
        setPage(page - 1);
        setLoadStatus("loading");
        setLoadError(null);
      }
      return;
    }

    // Status/query mismatch fallback: refresh from the server.
    resetForReload();
    setReloadKey((key) => key + 1);
  }

  async function handleConfirmCancel(appointment: PublicAppointment) {
    if (cancellingId) return;
    setCancellingId(appointment.id);

    try {
      const updated = await cancelAppointment(appointment.id);
      setConfirmingCancelId(null);
      applyCancelledAppointment(updated);
      toast.success("Appointment cancelled", {
        description: `Your pending booking with ${updated.doctorName || "the specialist"} was cancelled and the slot has been released.`,
      });
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Session expired", {
          description: "Please sign in again to manage your appointments.",
        });
        clearSession();
        router.replace(buildLoginHref("/dashboard/patient/appointments"));
        return;
      }

      const message = describeCancelError(error);
      toast.error("Couldn't cancel appointment", { description: message });

      if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
        resetForReload();
        setReloadKey((key) => key + 1);
      }
    } finally {
      setCancellingId(null);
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
  const lastOnPage = meta
    ? Math.min(meta.total, meta.page * meta.limit)
    : 0;

  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-emerald-50/60 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:bg-emerald-400/10 dark:text-emerald-300">
              <CalendarDaysIcon aria-hidden="true" className="size-3.5" />
              Patient appointments
            </span>
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              My appointments
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Track pending bookings, confirmed visits, completed consultations,
              and cancellations in one place. Pending appointments can be
              cancelled here.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Button asChild variant="outline" className="h-9">
              <Link href="/dashboard/patient">
                <ArrowLeftIcon aria-hidden="true" />
                Dashboard
              </Link>
            </Button>
            <Button asChild className="h-9">
              <Link href="/specialists">
                <SearchIcon aria-hidden="true" />
                Find a specialist
              </Link>
            </Button>
          </div>
        </header>

        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter appointments by status"
            className="flex flex-wrap items-center gap-1.5"
          >
            {STATUS_FILTERS.map((filter) => {
              const active = filter.value === statusFilter;
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={active}
                  disabled={isCancelling}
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

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            {loadStatus === "success" && meta ? (
              <p
                aria-live="polite"
                className="text-xs text-muted-foreground"
              >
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
              disabled={loadStatus === "loading" || isCancelling}
              aria-label="Refresh appointments"
              title="Refresh appointments"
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
                We couldn&apos;t load your appointments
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
                <CalendarDaysIcon className="size-5" />
              </span>
              <h2 className="mt-4 text-lg font-semibold tracking-tight">
                {statusFilter === "all"
                  ? "No appointments yet"
                  : `No ${activeFilterLabel.toLowerCase()} appointments`}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                {statusFilter === "all"
                  ? "When you book a consultation, it will appear here with its current status."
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
                <Button asChild className="h-9">
                  <Link href="/specialists">
                    <SearchIcon aria-hidden="true" />
                    Find a specialist
                  </Link>
                </Button>
              </div>
            </div>
          ) : null}

          {loadStatus === "success" && appointments.length > 0 ? (
            <>
              <div className="space-y-4">
                {appointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    isConfirming={confirmingCancelId === appointment.id}
                    isCancelling={cancellingId === appointment.id}
                    cancelDisabled={isCancelling}
                    onRequestCancel={handleRequestCancel}
                    onDismissCancel={handleDismissCancel}
                    onConfirmCancel={(item) => void handleConfirmCancel(item)}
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
                      aria-label="Appointments pagination"
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8"
                        onClick={() => handlePageChange(meta.page - 1)}
                        disabled={!meta.hasPreviousPage || isCancelling}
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
                            disabled={isCancelling}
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
                        disabled={!meta.hasNextPage || isCancelling}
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
    </div>
  );
}
