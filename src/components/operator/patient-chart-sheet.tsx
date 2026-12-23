"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  CalendarCheckIcon,
  CalendarDaysIcon,
  CalendarX2Icon,
  CheckCircle2Icon,
  CircleAlertIcon,
  ClockIcon,
  FileTextIcon,
  HistoryIcon,
  HospitalIcon,
  Loader2Icon,
  NotebookPenIcon,
  PillIcon,
  RefreshCwIcon,
  SaveIcon,
  StethoscopeIcon,
  UserRoundIcon,
  XCircleIcon,
} from "lucide-react";
import { toast } from "sonner";

import { AppointmentStatusBadge } from "@/components/appointments/appointment-status-badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ApiError, getApiErrorCode } from "@/lib/api-client";
import {
  fetchAppointments,
  updateAppointmentStatus,
  type AppointmentStatus,
  type PublicAppointment,
  type UpdateAppointmentInput,
} from "@/lib/appointments";
import { buildLoginHref, getInitials, useAuth } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const QUEUE_PATH = "/dashboard/operator/patients";
const MAX_CLINICAL_LENGTH = 2000;

const PROGRESS_STEPS: {
  status: Exclude<AppointmentStatus, "cancelled">;
  label: string;
  hint: string;
}[] = [
  { status: "pending", label: "Pending", hint: "Booking received" },
  { status: "confirmed", label: "Confirmed", hint: "Ready for the visit" },
  { status: "in-progress", label: "In progress", hint: "Consultation underway" },
  { status: "completed", label: "Completed", hint: "Visit finished" },
];

const STATUS_STEP_INDEX: Record<AppointmentStatus, number> = {
  pending: 0,
  confirmed: 1,
  "in-progress": 2,
  completed: 3,
  cancelled: -1,
};

type ClinicalFieldErrors = {
  notes?: string;
  prescription?: string;
};

type StatusAction = {
  target: AppointmentStatus;
  label: string;
  pendingLabel: string;
  hint: string;
  variant: "default" | "outline" | "destructive";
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

function getStatusActions(status: AppointmentStatus): StatusAction[] {
  switch (status) {
    case "pending":
      return [
        {
          target: "confirmed",
          label: "Confirm booking",
          pendingLabel: "Confirming…",
          hint: "Let the patient know their appointment is approved.",
          variant: "default",
        },
        {
          target: "in-progress",
          label: "Start consultation",
          pendingLabel: "Starting…",
          hint: "Begin the consultation now.",
          variant: "outline",
        },
        {
          target: "cancelled",
          label: "Cancel appointment",
          pendingLabel: "Cancelling…",
          hint: "Release the slot for other patients.",
          variant: "destructive",
        },
      ];
    case "confirmed":
      return [
        {
          target: "in-progress",
          label: "Start consultation",
          pendingLabel: "Starting…",
          hint: "Move this visit into the active consultation.",
          variant: "default",
        },
        {
          target: "cancelled",
          label: "Cancel appointment",
          pendingLabel: "Cancelling…",
          hint: "Release the slot for other patients.",
          variant: "destructive",
        },
      ];
    case "in-progress":
      return [
        {
          target: "completed",
          label: "Complete consultation",
          pendingLabel: "Completing…",
          hint: "Finish the visit and save your notes and prescription.",
          variant: "default",
        },
        {
          target: "cancelled",
          label: "Cancel appointment",
          pendingLabel: "Cancelling…",
          hint: "Release the slot for other patients.",
          variant: "destructive",
        },
      ];
    default:
      return [];
  }
}

function validateClinical(
  notes: string,
  prescription: string,
): ClinicalFieldErrors {
  const errors: ClinicalFieldErrors = {};
  if (notes.length > MAX_CLINICAL_LENGTH) {
    errors.notes = `Notes must be ${MAX_CLINICAL_LENGTH} characters or fewer.`;
  }
  if (prescription.length > MAX_CLINICAL_LENGTH) {
    errors.prescription = `Prescription must be ${MAX_CLINICAL_LENGTH} characters or fewer.`;
  }
  return errors;
}

function describeHistoryError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "Patient history is temporarily unavailable. Please try again.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't load this patient's visit history right now. Please try again.";
}

function describeUpdateError(error: unknown): string {
  const code = getApiErrorCode(error);
  if (error instanceof ApiError) {
    if (code === "INVALID_STATUS_TRANSITION" || error.status === 409) {
      return (
        error.message ||
        "This appointment's status changed and this step is no longer available."
      );
    }
    if (code === "APPOINTMENT_NOT_FOUND" || error.status === 404) {
      return "This appointment no longer exists. Refresh the queue to see the latest schedule.";
    }
    if (code === "FORBIDDEN" || error.status === 403) {
      return "You don't have permission to update this appointment.";
    }
    if (code === "VALIDATION_ERROR" || error.status === 400) {
      return error.message || "Please check the clinical details and try again.";
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "The appointments service had a problem saving this update. Please try again.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't update this appointment right now. Please try again.";
}

type PatientChartSheetProps = {
  appointment: PublicAppointment;
  onClose: () => void;
  onUpdated: (appointment: PublicAppointment) => void;
  onStale: () => void;
};

/**
 * Side-sheet modal with the patient's symptoms/reason, visit history, status
 * progression, and the digital prescription & notes form. Mounted only while
 * a queue item is selected.
 */
export function PatientChartSheet({
  appointment,
  onClose,
  onUpdated,
  onStale,
}: PatientChartSheetProps) {
  const router = useRouter();
  const { clearSession } = useAuth();

  const [historyItems, setHistoryItems] = useState<PublicAppointment[]>([]);
  const [historyStatus, setHistoryStatus] = useState<
    "loading" | "success" | "error"
  >("loading");
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [historyReloadKey, setHistoryReloadKey] = useState(0);

  const [notes, setNotes] = useState(appointment.notes);
  const [prescription, setPrescription] = useState(appointment.prescription);
  const [fieldErrors, setFieldErrors] = useState<ClinicalFieldErrors>({});
  const [clinicalError, setClinicalError] = useState<string | null>(null);
  const [isSavingNotes, setIsSavingNotes] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<AppointmentStatus | null>(
    null,
  );
  const [confirmingCancel, setConfirmingCancel] = useState(false);

  const keepButtonRef = useRef<HTMLButtonElement | null>(null);

  const isBusy = isSavingNotes || pendingStatus !== null;
  const isCancelled = appointment.status === "cancelled";
  const isCompleted = appointment.status === "completed";
  const isInProgress = appointment.status === "in-progress";

  function handleUnauthorized() {
    toast.error("Session expired", {
      description: "Please sign in again to manage the patient queue.",
    });
    clearSession();
    router.replace(buildLoginHref(QUEUE_PATH));
  }

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchAppointments(
      {
        patientId: appointment.patientId,
        sort: "date_time_desc",
        limit: 50,
      },
      controller.signal,
    )
      .then((response) => {
        if (!active) return;
        setHistoryItems(
          response.data.filter((item) => item.id !== appointment.id),
        );
        setHistoryError(null);
        setHistoryStatus("success");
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
        setHistoryError(describeHistoryError(error));
        setHistoryStatus("error");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    appointment.id,
    appointment.patientId,
    historyReloadKey,
    clearSession,
    router,
  ]);

  useEffect(() => {
    if (confirmingCancel) keepButtonRef.current?.focus();
  }, [confirmingCancel]);

  function handleRetryHistory() {
    setHistoryStatus("loading");
    setHistoryError(null);
    setHistoryReloadKey((key) => key + 1);
  }

  function applyUpdated(updated: PublicAppointment) {
    setNotes(updated.notes);
    setPrescription(updated.prescription);
    setFieldErrors({});
    setClinicalError(null);
    setConfirmingCancel(false);
    onUpdated(updated);
  }

  function handleSaveClinical(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy || isCancelled) return;

    const errors = validateClinical(notes, prescription);
    setFieldErrors(errors);
    if (errors.notes || errors.prescription) {
      const message = "Please fix the highlighted fields and try again.";
      setClinicalError(message);
      toast.error("Check notes & prescription", { description: message });
      const targetId = errors.notes ? "visit-notes" : "visit-prescription";
      document.getElementById(targetId)?.focus();
      return;
    }

    setClinicalError(null);
    setIsSavingNotes(true);

    updateAppointmentStatus(appointment.id, {
      notes: notes.trim(),
      prescription: prescription.trim(),
    })
      .then((updated) => {
        applyUpdated(updated);
        toast.success("Notes & prescription saved", {
          description: `Clinical details updated for ${updated.patientName || "the patient"}.`,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized();
          return;
        }
        const code = getApiErrorCode(error);
        if (
          code === "APPOINTMENT_NOT_FOUND" ||
          (error instanceof ApiError && error.status === 404)
        ) {
          toast.error("Appointment no longer exists", {
            description: "It may have been removed. Refreshing the patient queue.",
          });
          onStale();
          return;
        }
        if (
          code === "INVALID_STATUS_TRANSITION" ||
          (error instanceof ApiError && error.status === 409)
        ) {
          toast.error("Appointment changed", {
            description: describeUpdateError(error),
          });
          onStale();
          return;
        }
        const message = describeUpdateError(error);
        setClinicalError(message);
        toast.error("Couldn't save clinical details", { description: message });
      })
      .finally(() => {
        setIsSavingNotes(false);
      });
  }

  function handleStatusChange(target: AppointmentStatus) {
    if (isBusy || isCancelled || target === appointment.status) return;

    if (target === "completed") {
      const errors = validateClinical(notes, prescription);
      setFieldErrors(errors);
      if (errors.notes || errors.prescription) {
        const message = "Please fix the highlighted fields and try again.";
        setClinicalError(message);
        toast.error("Check notes & prescription", { description: message });
        document
          .getElementById(errors.notes ? "visit-notes" : "visit-prescription")
          ?.focus();
        return;
      }
    }

    if (target === "cancelled") setConfirmingCancel(false);
    setClinicalError(null);
    setPendingStatus(target);

    const payload: UpdateAppointmentInput = { status: target };
    if (target === "completed") {
      // Completing a visit also persists whatever notes/prescription are in
      // the form so the digital record is never left behind.
      payload.notes = notes.trim();
      payload.prescription = prescription.trim();
    }

    updateAppointmentStatus(appointment.id, payload)
      .then((updated) => {
        applyUpdated(updated);
        switch (target) {
          case "confirmed":
            toast.success("Appointment confirmed", {
              description: `${updated.patientName || "The patient"}'s booking is confirmed for ${formatDate(updated.date)}.`,
            });
            break;
          case "in-progress":
            toast.success("Consultation started", {
              description: `The visit with ${updated.patientName || "the patient"} is now in progress.`,
            });
            break;
          case "completed":
            toast.success("Consultation completed", {
              description: `Notes and prescription saved for ${updated.patientName || "the patient"}.`,
            });
            break;
          case "cancelled":
            toast.success("Appointment cancelled", {
              description: "The slot has been released for other patients.",
            });
            break;
          default:
            break;
        }
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized();
          return;
        }
        const code = getApiErrorCode(error);
        if (
          code === "APPOINTMENT_NOT_FOUND" ||
          (error instanceof ApiError && error.status === 404)
        ) {
          toast.error("Appointment no longer exists", {
            description: "It may have been removed. Refreshing the patient queue.",
          });
          onStale();
          return;
        }
        if (
          code === "INVALID_STATUS_TRANSITION" ||
          (error instanceof ApiError && error.status === 409)
        ) {
          toast.error("Appointment changed", {
            description: describeUpdateError(error),
          });
          onStale();
          return;
        }
        const message = describeUpdateError(error);
        toast.error(
          target === "cancelled"
            ? "Couldn't cancel appointment"
            : "Couldn't update appointment status",
          { description: message },
        );
      })
      .finally(() => {
        setPendingStatus(null);
      });
  }

  const actions = getStatusActions(appointment.status);
  const currentIndex = STATUS_STEP_INDEX[appointment.status];
  const completedAt = formatDateTime(appointment.completedAt);
  const cancelledAt = formatDateTime(appointment.cancelledAt);
  const bookedAt = formatDateTime(appointment.createdAt);
  const patientLabel = appointment.patientName || "CareSync patient";
  const statusActionForCancel = actions.find(
    (action) => action.target === "cancelled",
  );
  const nonCancelActions = actions.filter(
    (action) => action.target !== "cancelled",
  );

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !isBusy) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 data-[side=right]:sm:max-w-2xl"
      >
        <SheetHeader className="border-b border-border/60 p-5 pr-12 text-left sm:p-6">
          <div className="flex items-start gap-3.5">
            <Avatar size="lg">
              <AvatarFallback className="bg-emerald-500/10 text-sm font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                {getInitials(patientLabel)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <SheetTitle className="text-lg font-semibold tracking-tight">
                  {patientLabel}
                </SheetTitle>
                <AppointmentStatusBadge status={appointment.status} />
              </div>
              <SheetDescription className="mt-1 text-xs leading-relaxed">
                {formatDate(appointment.date)} ·{" "}
                {formatTime(appointment.startTime)} –{" "}
                {formatTime(appointment.endTime)} · Ref #
                {appointment.id.slice(-6).toUpperCase()}
              </SheetDescription>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <HospitalIcon aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="break-words">
                  {appointment.clinic || "CareSync clinic"}
                </span>
              </p>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          <section aria-labelledby="visit-symptoms-title">
            <h3
              id="visit-symptoms-title"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight"
            >
              <FileTextIcon
                aria-hidden="true"
                className="size-4 text-emerald-700 dark:text-emerald-300"
              />
              Symptoms & reason for visit
            </h3>
            <div className="mt-2 rounded-xl border border-border/70 bg-muted/30 p-4">
              {appointment.reason ? (
                <p className="text-sm leading-relaxed break-words whitespace-pre-line">
                  {appointment.reason}
                </p>
              ) : (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  No symptoms or reason were provided at booking.
                </p>
              )}
            </div>

            <dl className="mt-3 grid gap-2 sm:grid-cols-3">
              <div className="rounded-xl border border-border/60 bg-background/60 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  <UserRoundIcon aria-hidden="true" className="size-3" />
                  Patient ref
                </dt>
                <dd className="mt-1 font-mono text-xs break-all">
                  {appointment.patientId || "—"}
                </dd>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/60 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  <CalendarDaysIcon aria-hidden="true" className="size-3" />
                  Booked
                </dt>
                <dd className="mt-1 text-xs font-medium">
                  {bookedAt ?? "—"}
                </dd>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/60 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  <StethoscopeIcon aria-hidden="true" className="size-3" />
                  Visit
                </dt>
                <dd className="mt-1 text-xs font-medium">
                  {formatTime(appointment.startTime)} –{" "}
                  {formatTime(appointment.endTime)}
                </dd>
              </div>
            </dl>
          </section>

          <section
            aria-labelledby="visit-status-title"
            className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3
                  id="visit-status-title"
                  className="text-sm font-semibold tracking-tight"
                >
                  Consultation status
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {isCancelled
                    ? "This appointment was cancelled and can no longer be updated."
                    : isCompleted
                      ? "This consultation is complete. You can still update notes or the prescription below."
                      : "Progress the visit through the queue as the consultation moves forward."}
                </p>
              </div>
            </div>

            <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PROGRESS_STEPS.map((step, index) => {
                const done = !isCancelled && index < currentIndex;
                const current = !isCancelled && step.status === appointment.status;
                return (
                  <li
                    key={step.status}
                    aria-current={current ? "step" : undefined}
                    className={cn(
                      "rounded-xl border p-3",
                      current
                        ? "border-emerald-500/50 bg-emerald-50/70 dark:border-emerald-400/35 dark:bg-emerald-950/25"
                        : done
                          ? "border-emerald-500/25 bg-emerald-50/30 dark:border-emerald-400/20 dark:bg-emerald-950/10"
                          : "border-border/60 bg-muted/20",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                          current
                            ? "bg-emerald-600 text-white dark:bg-emerald-500"
                            : done
                              ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                              : "bg-muted text-muted-foreground",
                        )}
                      >
                        {done ? (
                          <CheckCircle2Icon className="size-3.5" />
                        ) : (
                          index + 1
                        )}
                      </span>
                      <span className="text-xs font-semibold">
                        {step.label}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      {step.hint}
                    </p>
                  </li>
                );
              })}
            </ol>

            {isCompleted ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-600/25 bg-emerald-50/70 px-3.5 py-3 text-xs leading-relaxed text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-950/30 dark:text-emerald-100">
                <CheckCircle2Icon
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                />
                <p>
                  {completedAt
                    ? `Consultation completed on ${completedAt}.`
                    : "This consultation has been completed."}
                </p>
              </div>
            ) : null}

            {isCancelled ? (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-3 text-xs leading-relaxed text-destructive">
                <XCircleIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                <p>
                  {cancelledAt
                    ? `Cancelled on ${cancelledAt}. The slot was released back to availability.`
                    : "This appointment was cancelled and its slot was released."}
                </p>
              </div>
            ) : null}

            {nonCancelActions.length > 0 ? (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {nonCancelActions.map((action) => {
                  const pending = pendingStatus === action.target;
                  return (
                    <Button
                      key={action.target}
                      type="button"
                      variant={action.variant}
                      size="sm"
                      className="h-9 w-full sm:w-auto"
                      onClick={() => handleStatusChange(action.target)}
                      disabled={isBusy}
                      title={action.hint}
                    >
                      {pending ? (
                        <Loader2Icon
                          aria-hidden="true"
                          className="animate-spin"
                        />
                      ) : action.target === "confirmed" ? (
                        <CalendarCheckIcon aria-hidden="true" />
                      ) : action.target === "in-progress" ? (
                        <ClockIcon aria-hidden="true" />
                      ) : (
                        <CheckCircle2Icon aria-hidden="true" />
                      )}
                      {pending ? action.pendingLabel : action.label}
                    </Button>
                  );
                })}
              </div>
            ) : null}

            {statusActionForCancel &&
            !confirmingCancel &&
            !isCancelled ? (
              <div className="mt-3 border-t border-border/60 pt-3">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="h-9 w-full sm:w-auto"
                  onClick={() => {
                    if (isBusy) return;
                    setConfirmingCancel(true);
                  }}
                  disabled={isBusy}
                >
                  <CalendarX2Icon aria-hidden="true" />
                  {statusActionForCancel.label}
                </Button>
              </div>
            ) : null}

            {confirmingCancel && !isCancelled ? (
              <div
                role="alertdialog"
                aria-labelledby="cancel-visit-title"
                aria-describedby="cancel-visit-description"
                onKeyDown={(event) => {
                  if (event.key === "Escape" && !isBusy) {
                    event.stopPropagation();
                    setConfirmingCancel(false);
                  }
                }}
                className="mt-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4"
              >
                <div className="flex items-start gap-2.5">
                  <CircleAlertIcon
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-destructive"
                  />
                  <div className="space-y-1">
                    <p
                      id="cancel-visit-title"
                      className="text-sm font-semibold"
                    >
                      Cancel this appointment?
                    </p>
                    <p
                      id="cancel-visit-description"
                      className="text-xs leading-relaxed text-muted-foreground"
                    >
                      This will cancel{" "}
                      {appointment.patientName || "the patient"}&apos;s visit
                      on {formatDate(appointment.date)} at{" "}
                      {formatTime(appointment.startTime)} and release the slot.
                      This can&apos;t be undone.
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
                    onClick={() => setConfirmingCancel(false)}
                    disabled={isBusy}
                  >
                    Keep appointment
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="h-9"
                    onClick={() => handleStatusChange("cancelled")}
                    disabled={isBusy}
                  >
                    {pendingStatus === "cancelled" ? (
                      <Loader2Icon
                        aria-hidden="true"
                        className="animate-spin"
                      />
                    ) : (
                      <XCircleIcon aria-hidden="true" />
                    )}
                    {pendingStatus === "cancelled"
                      ? "Cancelling…"
                      : "Cancel appointment"}
                  </Button>
                </div>
              </div>
            ) : null}
          </section>

          <section aria-labelledby="patient-history-title">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3
                  id="patient-history-title"
                  className="flex items-center gap-2 text-sm font-semibold tracking-tight"
                >
                  <HistoryIcon
                    aria-hidden="true"
                    className="size-4 text-emerald-700 dark:text-emerald-300"
                  />
                  Patient history
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Other visits {patientLabel} has had with your clinic.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={handleRetryHistory}
                disabled={historyStatus === "loading"}
                aria-label="Refresh patient history"
                title="Refresh patient history"
              >
                <RefreshCwIcon
                  aria-hidden="true"
                  className={cn(
                    historyStatus === "loading" && "animate-spin",
                  )}
                />
              </Button>
            </div>

            {historyStatus === "loading" ? (
              <div
                aria-busy="true"
                aria-label="Loading patient history"
                className="mt-3 space-y-2.5"
              >
                {[0, 1].map((item) => (
                  <div
                    key={item}
                    className="rounded-xl border border-border/60 bg-card p-3.5"
                  >
                    <div className="h-3.5 w-40 animate-pulse rounded bg-muted" />
                    <div className="mt-2 h-3 w-56 animate-pulse rounded bg-muted" />
                    <div className="mt-2 h-9 w-full animate-pulse rounded bg-muted/70" />
                  </div>
                ))}
              </div>
            ) : null}

            {historyStatus === "error" ? (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-xs leading-relaxed text-destructive"
              >
                <p>{historyError}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-2.5 h-8"
                  onClick={handleRetryHistory}
                >
                  <RefreshCwIcon aria-hidden="true" />
                  Try again
                </Button>
              </div>
            ) : null}

            {historyStatus === "success" && historyItems.length === 0 ? (
              <div className="mt-3 rounded-xl border border-dashed border-border bg-muted/20 p-4 text-center text-xs leading-relaxed text-muted-foreground">
                No other visits with your clinic yet. Previous consultations,
                notes, and prescriptions will appear here.
              </div>
            ) : null}

            {historyStatus === "success" && historyItems.length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {historyItems.map((item) => (
                  <li
                    key={item.id}
                    className="rounded-xl border border-border/60 bg-card p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium">
                          {formatDate(item.date)}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {formatTime(item.startTime)} –{" "}
                          {formatTime(item.endTime)} · Ref #
                          {item.id.slice(-6).toUpperCase()}
                        </p>
                      </div>
                      <AppointmentStatusBadge
                        status={item.status}
                        className="h-5 px-2 text-[11px]"
                      />
                    </div>

                    {item.reason ? (
                      <p className="mt-2 text-xs leading-relaxed break-words text-muted-foreground">
                        <span className="font-medium text-foreground">
                          Reason:
                        </span>{" "}
                        {item.reason}
                      </p>
                    ) : null}

                    {item.notes || item.prescription ? (
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        {item.notes ? (
                          <div className="rounded-lg border border-border/50 bg-muted/30 p-2.5">
                            <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                              Notes
                            </p>
                            <p className="mt-1 text-xs leading-relaxed break-words whitespace-pre-line">
                              {item.notes}
                            </p>
                          </div>
                        ) : null}
                        {item.prescription ? (
                          <div className="rounded-lg border border-border/50 bg-muted/30 p-2.5">
                            <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
                              Prescription
                            </p>
                            <p className="mt-1 text-xs leading-relaxed break-words whitespace-pre-line">
                              {item.prescription}
                            </p>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          <section
            aria-labelledby="clinical-notes-title"
            className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5"
          >
            <h3
              id="clinical-notes-title"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight"
            >
              <NotebookPenIcon
                aria-hidden="true"
                className="size-4 text-emerald-700 dark:text-emerald-300"
              />
              Digital prescription & notes
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {isCancelled
                ? "Cancelled appointments are read-only."
                : isCompleted
                  ? "Update the consultation record if a correction is needed."
                  : isInProgress
                    ? "Record clinical notes and issue a prescription. Completing the visit saves both fields."
                    : "Prepare clinical notes and a digital prescription before or during the consultation."}
            </p>

            <form
              onSubmit={handleSaveClinical}
              noValidate
              className="mt-4 space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="visit-notes"
                    className="text-sm leading-none font-medium"
                  >
                    Consultation notes
                  </label>
                  <span
                    className={cn(
                      "text-[11px] text-muted-foreground",
                      notes.length > MAX_CLINICAL_LENGTH - 150 &&
                        "text-amber-700 dark:text-amber-400",
                    )}
                  >
                    {notes.length}/{MAX_CLINICAL_LENGTH}
                  </span>
                </div>
                <textarea
                  id="visit-notes"
                  name="notes"
                  rows={4}
                  maxLength={MAX_CLINICAL_LENGTH}
                  value={notes}
                  onChange={(event) => {
                    setNotes(event.target.value);
                    setFieldErrors((previous) => ({
                      ...previous,
                      notes: undefined,
                    }));
                    setClinicalError(null);
                  }}
                  disabled={isBusy || isCancelled}
                  placeholder="Document symptoms, assessment, and the plan discussed with the patient."
                  aria-invalid={fieldErrors.notes ? true : undefined}
                  aria-describedby={
                    fieldErrors.notes ? "visit-notes-error" : "visit-notes-hint"
                  }
                  className="min-h-24 w-full resize-y rounded-lg border border-input bg-transparent px-3 py-2.5 text-base leading-relaxed transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40"
                />
                {fieldErrors.notes ? (
                  <p
                    id="visit-notes-error"
                    className="text-xs text-destructive"
                  >
                    {fieldErrors.notes}
                  </p>
                ) : (
                  <p
                    id="visit-notes-hint"
                    className="text-xs leading-relaxed text-muted-foreground"
                  >
                    Visible to the patient in their appointment history.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="visit-prescription"
                    className="flex items-center gap-1.5 text-sm leading-none font-medium"
                  >
                    <PillIcon
                      aria-hidden="true"
                      className="size-3.5 text-emerald-700 dark:text-emerald-300"
                    />
                    Digital prescription
                  </label>
                  <span
                    className={cn(
                      "text-[11px] text-muted-foreground",
                      prescription.length > MAX_CLINICAL_LENGTH - 150 &&
                        "text-amber-700 dark:text-amber-400",
                    )}
                  >
                    {prescription.length}/{MAX_CLINICAL_LENGTH}
                  </span>
                </div>
                <textarea
                  id="visit-prescription"
                  name="prescription"
                  rows={4}
                  maxLength={MAX_CLINICAL_LENGTH}
                  value={prescription}
                  onChange={(event) => {
                    setPrescription(event.target.value);
                    setFieldErrors((previous) => ({
                      ...previous,
                      prescription: undefined,
                    }));
                    setClinicalError(null);
                  }}
                  disabled={isBusy || isCancelled}
                  placeholder="Medication, dosage, duration, and follow-up instructions."
                  aria-invalid={fieldErrors.prescription ? true : undefined}
                  aria-describedby={
                    fieldErrors.prescription
                      ? "visit-prescription-error"
                      : "visit-prescription-hint"
                  }
                  className="min-h-24 w-full resize-y rounded-lg border border-input bg-transparent px-3 py-2.5 text-base leading-relaxed transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40"
                />
                {fieldErrors.prescription ? (
                  <p
                    id="visit-prescription-error"
                    className="text-xs text-destructive"
                  >
                    {fieldErrors.prescription}
                  </p>
                ) : (
                  <p
                    id="visit-prescription-hint"
                    className="text-xs leading-relaxed text-muted-foreground"
                  >
                    Issued after saving or completing the consultation.
                  </p>
                )}
              </div>

              {clinicalError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-destructive/25 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
                >
                  <CircleAlertIcon
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <p className="leading-snug">{clinicalError}</p>
                </div>
              ) : null}

              {!isCancelled ? (
                <div className="flex flex-col-reverse gap-2 border-t border-border/60 pt-4 sm:flex-row sm:justify-end">
                  <Button
                    type="submit"
                    variant={isInProgress ? "outline" : "default"}
                    className="h-10 w-full sm:w-auto"
                    disabled={isBusy}
                  >
                    {isSavingNotes ? (
                      <Loader2Icon
                        aria-hidden="true"
                        className="animate-spin"
                      />
                    ) : (
                      <SaveIcon aria-hidden="true" />
                    )}
                    {isSavingNotes
                      ? "Saving…"
                      : isCompleted
                        ? "Update notes & prescription"
                        : "Save notes & prescription"}
                  </Button>

                  {isInProgress ? (
                    <Button
                      type="button"
                      className="h-10 w-full sm:w-auto"
                      onClick={() => handleStatusChange("completed")}
                      disabled={isBusy}
                    >
                      {pendingStatus === "completed" ? (
                        <Loader2Icon
                          aria-hidden="true"
                          className="animate-spin"
                        />
                      ) : (
                        <CheckCircle2Icon aria-hidden="true" />
                      )}
                      {pendingStatus === "completed"
                        ? "Completing…"
                        : "Save & complete visit"}
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </form>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
