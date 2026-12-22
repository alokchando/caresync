"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  CalendarCheckIcon,
  CalendarDaysIcon,
  CalendarPlusIcon,
  CheckCircle2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  ClockIcon,
  DollarSignIcon,
  HospitalIcon,
  Loader2Icon,
  PencilIcon,
  PlusIcon,
  RefreshCwIcon,
  SaveIcon,
  Trash2Icon,
  VideoIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, getApiErrorCode } from "@/lib/api-client";
import { buildLoginHref, useAuth } from "@/lib/auth-client";
import { fetchProfile } from "@/lib/profile";
import {
  createSlot,
  deleteSlot,
  fetchSlots,
  getTodayDateString,
  isValidSlotDate,
  isValidSlotTime,
  SLOT_LIMITS,
  SLOT_MODE_LABELS,
  updateSlot,
  type SlotInput,
  type SlotMode,
  type SlotPublic,
  type SlotSort,
  type SlotsListMeta,
} from "@/lib/slots";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 6;
const SLOTS_PATH = "/dashboard/operator/slots";

type LoadStatus = "loading" | "success" | "error";
type BookedFilter = "all" | "available" | "booked";
type FormMode = { kind: "create" } | { kind: "edit"; slotId: string };

type SlotFormValues = {
  date: string;
  startTime: string;
  endTime: string;
  fee: string;
  mode: SlotMode;
};

type SlotFormField = keyof SlotFormValues;
type SlotFormErrors = Partial<Record<SlotFormField, string>>;
type TextSlotField = "date" | "startTime" | "endTime" | "fee";

const SLOT_FORM_IDS: Record<TextSlotField, string> = {
  date: "slot-date",
  startTime: "slot-start-time",
  endTime: "slot-end-time",
  fee: "slot-fee",
};

const BOOKED_FILTERS: { value: BookedFilter; label: string }[] = [
  { value: "all", label: "All slots" },
  { value: "available", label: "Available" },
  { value: "booked", label: "Booked" },
];

const SORT_OPTIONS: { value: SlotSort; label: string }[] = [
  { value: "date_time_asc", label: "Date: soonest first" },
  { value: "date_time_desc", label: "Date: latest first" },
  { value: "newest", label: "Recently created" },
];

const MODE_OPTIONS: { value: SlotMode; label: string; hint: string }[] = [
  { value: "in-person", label: "In-person", hint: "Visit the clinic" },
  { value: "online", label: "Online", hint: "Video consultation" },
];

function createEmptySlotForm(): SlotFormValues {
  return {
    date: getTodayDateString(),
    startTime: "",
    endTime: "",
    fee: "",
    mode: "in-person",
  };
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

function formatTime(time: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return time;
  const hours = Number(match[1]);
  const minutes = match[2];
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}

function formatFee(fee: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(fee);
}

function timeToMinutes(time: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return 0;
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatDuration(startTime: string, endTime: string): string {
  const diff = timeToMinutes(endTime) - timeToMinutes(startTime);
  if (diff <= 0) return "";
  const hours = Math.floor(diff / 60);
  const minutes = diff % 60;
  if (hours === 0) return `${minutes} min`;
  return minutes === 0 ? `${hours} hr` : `${hours} hr ${minutes} min`;
}

function formatSlotWhen(slot: Pick<SlotPublic, "date" | "startTime" | "endTime">) {
  return `${formatDate(slot.date)} · ${formatTime(slot.startTime)}–${formatTime(slot.endTime)}`;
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

function validateSlotForm(values: SlotFormValues): SlotFormErrors {
  const errors: SlotFormErrors = {};

  const date = values.date.trim();
  if (!date) {
    errors.date = "Choose a date.";
  } else if (!isValidSlotDate(date)) {
    errors.date = "Enter a valid calendar date.";
  }

  const startTime = values.startTime.trim();
  const endTime = values.endTime.trim();

  if (!startTime) {
    errors.startTime = "Choose a start time.";
  } else if (!isValidSlotTime(startTime)) {
    errors.startTime = "Use 24-hour HH:mm time.";
  }

  if (!endTime) {
    errors.endTime = "Choose an end time.";
  } else if (!isValidSlotTime(endTime)) {
    errors.endTime = "Use 24-hour HH:mm time.";
  } else if (!errors.startTime && endTime <= startTime) {
    errors.endTime = "End time must be after the start time.";
  }

  const feeText = values.fee.trim();
  if (!feeText) {
    errors.fee = "Enter the consultation fee.";
  } else {
    const fee = Number(feeText);
    if (!Number.isFinite(fee) || !Number.isInteger(fee)) {
      errors.fee = "Fee must be a whole number.";
    } else if (fee < SLOT_LIMITS.feeMin) {
      errors.fee = "Fee cannot be negative.";
    } else if (fee > SLOT_LIMITS.feeMax) {
      errors.fee = `Fee cannot exceed ${SLOT_LIMITS.feeMax}.`;
    }
  }

  if (values.mode !== "in-person" && values.mode !== "online") {
    errors.mode = "Choose a consultation mode.";
  }

  return errors;
}

function toSlotInput(values: SlotFormValues): SlotInput {
  return {
    date: values.date.trim(),
    startTime: values.startTime.trim(),
    endTime: values.endTime.trim(),
    fee: Number(values.fee.trim()),
    mode: values.mode,
  };
}

function describeLoadError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "Your account can't manage consultation slots. Sign in with an operator account to continue.";
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "The scheduling service is temporarily unavailable. Please try again in a moment.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't load your consultation slots right now. Please try again.";
}

function describeMutationError(
  error: unknown,
  action: "save" | "delete",
): string {
  const code = getApiErrorCode(error);
  if (error instanceof ApiError) {
    if (code === "SLOT_OVERLAP") {
      return (
        error.message ||
        "This time range overlaps another slot on the same date. Choose a different time."
      );
    }
    if (code === "SLOT_BOOKED") {
      return action === "delete"
        ? "This slot has been booked by a patient, so it can't be deleted."
        : "This slot has been booked by a patient, so it can't be edited.";
    }
    if (code === "SLOT_NOT_FOUND") {
      return "This slot no longer exists. Refresh the list to see the latest schedule.";
    }
    if (code === "CLINIC_REQUIRED") {
      return "Add your clinic name in your profile before creating slots.";
    }
    if (code === "FORBIDDEN") {
      return "You can only manage slots that belong to your operator account.";
    }
    if (code === "VALIDATION_ERROR") {
      return error.message || "Please check the slot details and try again.";
    }
    if (code === "INVALID_ID") {
      return "That slot reference is invalid. Refresh the list and try again.";
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status === 403) {
      return "You don't have permission to manage these slots.";
    }
    if (error.status === 404) {
      return "This slot no longer exists. Refresh the list to try again.";
    }
    if (error.status >= 500) {
      return action === "delete"
        ? "The scheduling service had a problem deleting this slot. Please try again."
        : "The scheduling service had a problem saving this slot. Please try again.";
    }
    if (error.message) return error.message;
  }
  return action === "delete"
    ? "We couldn't delete that slot right now. Please try again."
    : "We couldn't save that slot right now. Please try again.";
}

function handleUnauthorized(
  clearSession: () => void,
  router: ReturnType<typeof useRouter>,
  description: string,
) {
  toast.error("Session expired", { description });
  clearSession();
  router.replace(buildLoginHref(SLOTS_PATH));
}

type SlotCardProps = {
  slot: SlotPublic;
  isConfirming: boolean;
  isDeleting: boolean;
  actionsDisabled: boolean;
  onEdit: (slot: SlotPublic) => void;
  onRequestDelete: (id: string) => void;
  onDismissDelete: () => void;
  onConfirmDelete: (slot: SlotPublic) => void;
};

function SlotCard({
  slot,
  isConfirming,
  isDeleting,
  actionsDisabled,
  onEdit,
  onRequestDelete,
  onDismissDelete,
  onConfirmDelete,
}: SlotCardProps) {
  const keepButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (isConfirming) keepButtonRef.current?.focus();
  }, [isConfirming]);

  const duration = formatDuration(slot.startTime, slot.endTime);

  return (
    <article className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <span
            aria-hidden="true"
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl",
              slot.isBooked
                ? "bg-amber-500/15 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
                : "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
            )}
          >
            <CalendarDaysIcon className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-semibold tracking-tight break-words">
              {formatDate(slot.date)}
            </h3>
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-muted-foreground">
              <ClockIcon aria-hidden="true" className="size-3.5 shrink-0" />
              <span>
                {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
              </span>
              {duration ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{duration}</span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <Badge
          variant="secondary"
          className={cn(
            "w-fit shrink-0",
            slot.isBooked
              ? "bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200"
              : "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
          )}
        >
          {slot.isBooked ? (
            <CalendarCheckIcon aria-hidden="true" />
          ) : (
            <CheckCircle2Icon aria-hidden="true" />
          )}
          {slot.isBooked ? "Booked" : "Available"}
        </Badge>
      </div>

      <dl className="mt-4 grid gap-3 rounded-xl border border-border/60 bg-muted/30 p-4 sm:grid-cols-3">
        <div className="flex items-start gap-2.5">
          <DollarSignIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
          />
          <div>
            <dt className="text-xs text-muted-foreground">Fee</dt>
            <dd className="mt-0.5 text-sm font-medium">
              {formatFee(slot.fee)}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                USD
              </span>
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          {slot.mode === "online" ? (
            <VideoIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
            />
          ) : (
            <HospitalIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
            />
          )}
          <div>
            <dt className="text-xs text-muted-foreground">Mode</dt>
            <dd className="mt-0.5 text-sm font-medium">
              {SLOT_MODE_LABELS[slot.mode]}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <HospitalIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
          />
          <div className="min-w-0">
            <dt className="text-xs text-muted-foreground">Clinic</dt>
            <dd className="mt-0.5 text-sm font-medium break-words">
              {slot.clinic || "Not set"}
            </dd>
          </div>
        </div>
      </dl>

      <div className="mt-4 flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted-foreground">
          {slot.isBooked
            ? "A patient has booked this slot. It can't be edited or deleted."
            : "Open for booking. Edit the date, time, fee, or mode anytime."}
        </p>

        {slot.isBooked ? null : (
          <div className="flex shrink-0 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => onEdit(slot)}
              disabled={actionsDisabled || isDeleting}
            >
              <PencilIcon aria-hidden="true" />
              Edit
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-9"
              onClick={() => onRequestDelete(slot.id)}
              disabled={actionsDisabled || isDeleting}
            >
              <Trash2Icon aria-hidden="true" />
              Delete
            </Button>
          </div>
        )}
      </div>

      {isConfirming ? (
        <div
          role="alertdialog"
          aria-labelledby={`delete-slot-title-${slot.id}`}
          aria-describedby={`delete-slot-description-${slot.id}`}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !isDeleting) {
              event.stopPropagation();
              onDismissDelete();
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
                id={`delete-slot-title-${slot.id}`}
                className="text-sm font-semibold"
              >
                Delete this consultation slot?
              </p>
              <p
                id={`delete-slot-description-${slot.id}`}
                className="text-xs leading-relaxed text-muted-foreground"
              >
                This will remove the {formatDate(slot.date)} slot at{" "}
                {formatTime(slot.startTime)} from public booking. This can&apos;t
                be undone.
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
              onClick={onDismissDelete}
              disabled={isDeleting}
            >
              Keep slot
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-9"
              onClick={() => onConfirmDelete(slot)}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <Loader2Icon aria-hidden="true" className="animate-spin" />
              ) : (
                <Trash2Icon aria-hidden="true" />
              )}
              {isDeleting ? "Deleting…" : "Delete slot"}
            </Button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

function ListSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading consultation slots"
      className="space-y-4"
    >
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="size-11 animate-pulse rounded-xl bg-muted" />
              <div className="space-y-2">
                <div className="h-4 w-44 animate-pulse rounded bg-muted" />
                <div className="h-3 w-32 animate-pulse rounded bg-muted" />
              </div>
            </div>
            <div className="h-5 w-20 animate-pulse rounded-full bg-muted" />
          </div>
          <div className="mt-4 grid gap-3 rounded-xl border border-border/60 bg-muted/30 p-4 sm:grid-cols-3">
            <div className="h-9 w-24 animate-pulse rounded bg-muted" />
            <div className="h-9 w-24 animate-pulse rounded bg-muted" />
            <div className="h-9 w-28 animate-pulse rounded bg-muted" />
          </div>
          <div className="mt-4 h-3 w-2/3 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </div>
  );
}

/**
 * Operator slot manager for `GET/POST/PATCH/DELETE /api/slots`.
 * Lists the signed-in operator's own slots, supports creating/editing slots
 * (date, start/end time, fee, mode), and deleting unbooked slots with inline
 * confirmation. `409 SLOT_OVERLAP` responses surface as Sonner toasts while
 * keeping the form open for adjustment.
 */
export function OperatorSlots() {
  const router = useRouter();
  const { user, clearSession } = useAuth();

  const [bookedFilter, setBookedFilter] = useState<BookedFilter>("all");
  const [sort, setSort] = useState<SlotSort>("date_time_asc");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [slots, setSlots] = useState<SlotPublic[]>([]);
  const [meta, setMeta] = useState<SlotsListMeta | null>(null);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [clinic, setClinic] = useState<string | null>(null);

  const [formMode, setFormMode] = useState<FormMode>({ kind: "create" });
  const [formValues, setFormValues] = useState<SlotFormValues>(
    createEmptySlotForm,
  );
  const [formErrors, setFormErrors] = useState<SlotFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(
    null,
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const formCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchProfile(controller.signal)
      .then((profile) => {
        if (!active) return;
        setClinic(profile.clinic);
      })
      .catch(() => {
        // Clinic context is optional; slot mutations still surface
        // CLINIC_REQUIRED errors if the profile has no clinic set.
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    const controller = new AbortController();
    let active = true;

    fetchSlots(
      {
        doctorId: user.id,
        isBooked:
          bookedFilter === "all" ? undefined : bookedFilter === "booked",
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

        setSlots(response.data);
        setMeta(response.meta);
        setLoadStatus("success");
        setConfirmingDeleteId((current) =>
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
          handleUnauthorized(
            clearSession,
            router,
            "Please sign in again to manage your consultation slots.",
          );
          return;
        }

        setLoadError(describeLoadError(error));
        setLoadStatus("error");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [user?.id, bookedFilter, sort, page, reloadKey, clearSession, router]);

  const isDeleting = deletingId !== null;
  const isListBusy = isSubmitting || isDeleting;

  function resetList() {
    setLoadStatus("loading");
    setLoadError(null);
    setSlots([]);
    setMeta(null);
    setConfirmingDeleteId(null);
  }

  function refreshList(nextPage?: number) {
    if (typeof nextPage === "number") setPage(nextPage);
    resetList();
    setReloadKey((key) => key + 1);
  }

  function resetFormToCreate() {
    setFormMode({ kind: "create" });
    setFormValues(createEmptySlotForm());
    setFormErrors({});
    setFormError(null);
  }

  function handleFilterChange(next: BookedFilter) {
    if (next === bookedFilter || isListBusy) return;
    setBookedFilter(next);
    setPage(1);
    refreshList();
  }

  function handleSortChange(next: SlotSort) {
    if (next === sort || isListBusy) return;
    setSort(next);
    setPage(1);
    refreshList();
  }

  function handlePageChange(nextPage: number) {
    if (!meta || isListBusy) return;
    if (nextPage < 1 || nextPage > meta.totalPages || nextPage === page) return;
    setPage(nextPage);
    refreshList();
  }

  function handleRefresh() {
    if (isListBusy) return;
    refreshList();
  }

  function handleFieldChange(field: TextSlotField, value: string) {
    setFormValues((previous) => ({ ...previous, [field]: value }));
    setFormErrors((previous) =>
      previous[field] ? { ...previous, [field]: undefined } : previous,
    );
    setFormError(null);
  }

  function handleModeChange(mode: SlotMode) {
    setFormValues((previous) => ({ ...previous, mode }));
    setFormErrors((previous) =>
      previous.mode ? { ...previous, mode: undefined } : previous,
    );
    setFormError(null);
  }

  function handleCancelEdit() {
    if (isSubmitting) return;
    resetFormToCreate();
  }

  function handleStartEdit(slot: SlotPublic) {
    if (slot.isBooked || isSubmitting || isDeleting) return;
    setFormMode({ kind: "edit", slotId: slot.id });
    setFormValues({
      date: slot.date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      fee: String(slot.fee),
      mode: slot.mode,
    });
    setFormErrors({});
    setFormError(null);
    setConfirmingDeleteId(null);

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 1023px)").matches
    ) {
      formCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleRequestDelete(id: string) {
    if (isSubmitting || isDeleting) return;
    setConfirmingDeleteId(id);
  }

  function handleDismissDelete() {
    if (isDeleting) return;
    setConfirmingDeleteId(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = validateSlotForm(formValues);
    setFormErrors(nextErrors);

    const firstInvalidField = (
      ["date", "startTime", "endTime", "fee", "mode"] as const
    ).find((field) => nextErrors[field]);

    if (firstInvalidField) {
      const message = "Please fix the highlighted fields and try again.";
      setFormError(message);
      toast.error("Check the slot details", { description: message });
      const targetId =
        firstInvalidField === "mode"
          ? `slot-mode-${formValues.mode}`
          : SLOT_FORM_IDS[firstInvalidField];
      document.getElementById(targetId)?.focus();
      return;
    }

    const wasEditing = formMode.kind === "edit";
    const editingId = wasEditing ? formMode.slotId : null;
    const payload = toSlotInput(formValues);

    setFormError(null);
    setIsSubmitting(true);

    try {
      if (editingId) {
        const updated = await updateSlot(editingId, payload);
        toast.success("Slot updated", {
          description: `${formatSlotWhen(updated)} · ${formatFee(updated.fee)} · ${SLOT_MODE_LABELS[updated.mode]}.`,
        });
      } else {
        const created = await createSlot(payload);
        toast.success("Slot created", {
          description: `${formatSlotWhen(created)} · ${formatFee(created.fee)} · ${SLOT_MODE_LABELS[created.mode]}.`,
        });
      }

      resetFormToCreate();
      refreshList(wasEditing ? undefined : 1);
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(
          clearSession,
          router,
          "Please sign in again to manage your consultation slots.",
        );
        return;
      }

      const code = getApiErrorCode(error);
      const message = describeMutationError(error, "save");

      if (code === "SLOT_OVERLAP") {
        setFormError(message);
        toast.error("Slot overlaps an existing slot", {
          description: message,
        });
        refreshList();
        return;
      }

      if (code === "SLOT_BOOKED") {
        setFormError(message);
        toast.error("Booked slot can't be edited", { description: message });
        resetFormToCreate();
        refreshList();
        return;
      }

      if (code === "SLOT_NOT_FOUND") {
        toast.error("Slot no longer exists", {
          description: "It may have been deleted already. Refreshing your slots.",
        });
        resetFormToCreate();
        refreshList();
        return;
      }

      if (code === "CLINIC_REQUIRED") {
        setFormError(message);
        toast.error("Add your clinic first", { description: message });
        return;
      }

      setFormError(message);
      toast.error(wasEditing ? "Couldn't update slot" : "Couldn't create slot", {
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleConfirmDelete(slot: SlotPublic) {
    if (deletingId) return;
    setDeletingId(slot.id);

    try {
      await deleteSlot(slot.id);
      setConfirmingDeleteId(null);
      if (formMode.kind === "edit" && formMode.slotId === slot.id) {
        resetFormToCreate();
      }
      toast.success("Slot deleted", {
        description: `${formatSlotWhen(slot)} has been removed from public booking.`,
      });
      refreshList(slots.length === 1 && page > 1 ? page - 1 : undefined);
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 401) {
        handleUnauthorized(
          clearSession,
          router,
          "Please sign in again to manage your consultation slots.",
        );
        return;
      }

      const code = getApiErrorCode(error);
      const message = describeMutationError(error, "delete");

      if (code === "SLOT_BOOKED") {
        toast.error("Booked slot can't be deleted", { description: message });
        setConfirmingDeleteId(null);
        if (formMode.kind === "edit" && formMode.slotId === slot.id) {
          resetFormToCreate();
        }
        refreshList();
        return;
      }

      if (code === "SLOT_NOT_FOUND") {
        toast.error("Slot no longer exists", {
          description: "It may have been deleted already. Refreshing your slots.",
        });
        setConfirmingDeleteId(null);
        if (formMode.kind === "edit" && formMode.slotId === slot.id) {
          resetFormToCreate();
        }
        refreshList();
        return;
      }

      toast.error("Couldn't delete slot", { description: message });
    } finally {
      setDeletingId(null);
    }
  }

  const activeFilterLabel =
    BOOKED_FILTERS.find((filter) => filter.value === bookedFilter)?.label ??
    "matching";
  const pageNumbers =
    meta && meta.totalPages > 1
      ? getPageNumbers(meta.page, meta.totalPages)
      : [];
  const firstOnPage =
    meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const lastOnPage = meta ? Math.min(meta.total, meta.page * meta.limit) : 0;
  const isEditing = formMode.kind === "edit";

  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-emerald-50/60 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:bg-emerald-400/10 dark:text-emerald-300">
              <CalendarDaysIcon aria-hidden="true" className="size-3.5" />
              Operator schedule
            </span>
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Consultation slots
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Create, edit, and remove consultation slots for your clinic.
              Choose the date, start and end time, fee, and consultation mode.
              Patients can only book slots that are open and not already booked.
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
            aria-label="Filter slots by booking status"
            className="flex flex-wrap items-center gap-1.5"
          >
            {BOOKED_FILTERS.map((filter) => {
              const active = filter.value === bookedFilter;
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={active}
                  disabled={isListBusy}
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
            <label htmlFor="slot-sort" className="sr-only">
              Sort slots
            </label>
            <select
              id="slot-sort"
              value={sort}
              onChange={(event) =>
                handleSortChange(event.target.value as SlotSort)
              }
              disabled={isListBusy}
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 dark:bg-input/30"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {loadStatus === "success" && meta ? (
              <p
                aria-live="polite"
                className="text-xs text-muted-foreground"
              >
                {meta.total === 0
                  ? "No slots"
                  : `${meta.total} slot${meta.total === 1 ? "" : "s"}`}
              </p>
            ) : null}

            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={handleRefresh}
              disabled={loadStatus === "loading" || isListBusy}
              aria-label="Refresh slots"
              title="Refresh slots"
            >
              <RefreshCwIcon
                aria-hidden="true"
                className={cn(loadStatus === "loading" && "animate-spin")}
              />
            </Button>
          </div>
        </div>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
          <div ref={formCardRef} className="scroll-mt-24 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase",
                      isEditing
                        ? "bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200"
                        : "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
                    )}
                  >
                    {isEditing ? (
                      <PencilIcon aria-hidden="true" className="size-3" />
                    ) : (
                      <PlusIcon aria-hidden="true" className="size-3" />
                    )}
                    {isEditing ? "Edit slot" : "New slot"}
                  </span>
                  <h2
                    id="slot-form-title"
                    className="mt-2 text-lg font-semibold tracking-tight"
                  >
                    {isEditing
                      ? "Update consultation slot"
                      : "Create a consultation slot"}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {isEditing
                      ? "Adjust the schedule details and save your changes. Overlapping times are blocked automatically."
                      : "Add an open window patients can book. Adjacent slots are allowed."}
                  </p>
                </div>
              </div>

              {clinic !== null && !clinic.trim() ? (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-50/70 px-3.5 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-400/25 dark:bg-amber-950/30 dark:text-amber-100"
                >
                  <CircleAlertIcon
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      Add your clinic before creating slots
                    </p>
                    <p>
                      New slots are published under your clinic name. Set it on
                      your profile first.
                    </p>
                    <Link
                      href="/profile"
                      className="inline-flex font-medium underline underline-offset-4"
                    >
                      Open profile
                    </Link>
                  </div>
                </div>
              ) : null}

              {clinic !== null && clinic.trim() ? (
                <p className="mt-4 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                  <HospitalIcon
                    aria-hidden="true"
                    className="mt-0.5 size-3.5 shrink-0"
                  />
                  <span>
                    New slots are published under{" "}
                    <span className="font-medium text-foreground">
                      {clinic.trim()}
                    </span>
                    .
                  </span>
                </p>
              ) : null}

              <form
                onSubmit={handleSubmit}
                noValidate
                aria-labelledby="slot-form-title"
                className="mt-5 space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor={SLOT_FORM_IDS.date}>
                    Date <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id={SLOT_FORM_IDS.date}
                    name="date"
                    type="date"
                    value={formValues.date}
                    onChange={(event) =>
                      handleFieldChange("date", event.target.value)
                    }
                    disabled={isSubmitting}
                    aria-invalid={formErrors.date ? true : undefined}
                    aria-describedby={
                      formErrors.date ? "slot-date-error" : undefined
                    }
                    className="h-10"
                  />
                  {formErrors.date ? (
                    <p
                      id="slot-date-error"
                      className="text-xs text-destructive"
                    >
                      {formErrors.date}
                    </p>
                  ) : null}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor={SLOT_FORM_IDS.startTime}>
                      Start time <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id={SLOT_FORM_IDS.startTime}
                      name="startTime"
                      type="time"
                      value={formValues.startTime}
                      onChange={(event) =>
                        handleFieldChange("startTime", event.target.value)
                      }
                      disabled={isSubmitting}
                      aria-invalid={formErrors.startTime ? true : undefined}
                      aria-describedby={
                        formErrors.startTime
                          ? "slot-start-time-error"
                          : undefined
                      }
                      className="h-10"
                    />
                    {formErrors.startTime ? (
                      <p
                        id="slot-start-time-error"
                        className="text-xs text-destructive"
                      >
                        {formErrors.startTime}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={SLOT_FORM_IDS.endTime}>
                      End time <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id={SLOT_FORM_IDS.endTime}
                      name="endTime"
                      type="time"
                      value={formValues.endTime}
                      onChange={(event) =>
                        handleFieldChange("endTime", event.target.value)
                      }
                      disabled={isSubmitting}
                      aria-invalid={formErrors.endTime ? true : undefined}
                      aria-describedby={
                        formErrors.endTime ? "slot-end-time-error" : undefined
                      }
                      className="h-10"
                    />
                    {formErrors.endTime ? (
                      <p
                        id="slot-end-time-error"
                        className="text-xs text-destructive"
                      >
                        {formErrors.endTime}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor={SLOT_FORM_IDS.fee}>
                    Consultation fee (USD){" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <DollarSignIcon
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id={SLOT_FORM_IDS.fee}
                      name="fee"
                      type="number"
                      inputMode="numeric"
                      min={SLOT_LIMITS.feeMin}
                      max={SLOT_LIMITS.feeMax}
                      step={1}
                      value={formValues.fee}
                      onChange={(event) =>
                        handleFieldChange("fee", event.target.value)
                      }
                      disabled={isSubmitting}
                      placeholder="120"
                      aria-invalid={formErrors.fee ? true : undefined}
                      aria-describedby={
                        formErrors.fee
                          ? "slot-fee-error"
                          : "slot-fee-hint"
                      }
                      className="h-10 pl-9"
                    />
                  </div>
                  {formErrors.fee ? (
                    <p id="slot-fee-error" className="text-xs text-destructive">
                      {formErrors.fee}
                    </p>
                  ) : (
                    <p
                      id="slot-fee-hint"
                      className="text-xs text-muted-foreground"
                    >
                      Whole USD amount, from ${SLOT_LIMITS.feeMin} to $
                      {SLOT_LIMITS.feeMax}.
                    </p>
                  )}
                </div>

                <fieldset className="space-y-2">
                  <legend className="flex items-center gap-2 text-sm leading-none font-medium select-none">
                    Consultation mode{" "}
                    <span className="text-destructive">*</span>
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {MODE_OPTIONS.map((option) => {
                      const active = formValues.mode === option.value;
                      return (
                        <label
                          key={option.value}
                          htmlFor={`slot-mode-${option.value}`}
                          className={cn(
                            "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60",
                            active
                              ? "border-emerald-500/60 bg-emerald-50/60 dark:border-emerald-400/40 dark:bg-emerald-950/25"
                              : "border-border bg-background hover:border-border/80 hover:bg-muted/40",
                          )}
                        >
                          <input
                            id={`slot-mode-${option.value}`}
                            type="radio"
                            name="slot-mode"
                            value={option.value}
                            checked={active}
                            onChange={() => handleModeChange(option.value)}
                            disabled={isSubmitting}
                            className="mt-0.5 size-4 shrink-0 accent-emerald-600"
                          />
                          <span className="min-w-0">
                            <span className="flex items-center gap-1.5 text-sm font-medium">
                              {option.value === "online" ? (
                                <VideoIcon
                                  aria-hidden="true"
                                  className="size-3.5"
                                />
                              ) : (
                                <HospitalIcon
                                  aria-hidden="true"
                                  className="size-3.5"
                                />
                              )}
                              {option.label}
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">
                              {option.hint}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  {formErrors.mode ? (
                    <p
                      id="slot-mode-error"
                      className="text-xs text-destructive"
                    >
                      {formErrors.mode}
                    </p>
                  ) : null}
                </fieldset>

                {formError ? (
                  <div
                    role="alert"
                    data-slot="slot-form-error"
                    className="flex items-start gap-2.5 rounded-lg border border-destructive/25 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
                  >
                    <CircleAlertIcon
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0"
                    />
                    <p className="leading-snug">{formError}</p>
                  </div>
                ) : null}

                <div className="flex flex-col-reverse gap-2 border-t border-border/60 pt-4 sm:flex-row sm:justify-end">
                  {isEditing ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCancelEdit}
                      disabled={isSubmitting}
                      className="h-10 w-full sm:w-auto"
                    >
                      Cancel edit
                    </Button>
                  ) : null}
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-10 w-full sm:w-auto"
                  >
                    {isSubmitting ? (
                      <Loader2Icon
                        aria-hidden="true"
                        className="animate-spin"
                      />
                    ) : isEditing ? (
                      <SaveIcon aria-hidden="true" />
                    ) : (
                      <PlusIcon aria-hidden="true" />
                    )}
                    {isSubmitting
                      ? isEditing
                        ? "Saving…"
                        : "Creating…"
                      : isEditing
                        ? "Save changes"
                        : "Create slot"}
                  </Button>
                </div>
              </form>
            </div>
          </div>

          <section aria-labelledby="slot-list-title" className="min-w-0">
            <h2 id="slot-list-title" className="sr-only">
              Your consultation slots
            </h2>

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
                <h3 className="mt-4 text-lg font-semibold tracking-tight">
                  We couldn&apos;t load your slots
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {loadError}
                </p>
                <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
                  <Button
                    type="button"
                    onClick={handleRefresh}
                    className="h-10"
                  >
                    <RefreshCwIcon aria-hidden="true" />
                    Try again
                  </Button>
                  <Button asChild variant="outline" className="h-10">
                    <Link href="/contact">Contact support</Link>
                  </Button>
                </div>
              </div>
            ) : null}

            {loadStatus === "success" && slots.length === 0 && meta ? (
              <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center shadow-xs sm:p-12">
                <span
                  aria-hidden="true"
                  className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                >
                  <CalendarPlusIcon className="size-5" />
                </span>
                <h3 className="mt-4 text-lg font-semibold tracking-tight">
                  {bookedFilter === "all"
                    ? "No slots yet"
                    : `No ${activeFilterLabel.toLowerCase()} slots`}
                </h3>
                <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                  {bookedFilter === "all"
                    ? "Create a consultation slot with the form and it will appear here for patients to book."
                    : "Try a different booking filter to see the rest of your schedule."}
                </p>
                {bookedFilter !== "all" ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-5 h-9"
                    onClick={() => handleFilterChange("all")}
                    disabled={isListBusy}
                  >
                    View all slots
                  </Button>
                ) : null}
              </div>
            ) : null}

            {loadStatus === "success" && slots.length > 0 ? (
              <>
                <div className="space-y-4">
                  {slots.map((slot) => (
                    <SlotCard
                      key={slot.id}
                      slot={slot}
                      isConfirming={confirmingDeleteId === slot.id}
                      isDeleting={deletingId === slot.id}
                      actionsDisabled={
                        isSubmitting ||
                        (deletingId !== null && deletingId !== slot.id)
                      }
                      onEdit={handleStartEdit}
                      onRequestDelete={handleRequestDelete}
                      onDismissDelete={handleDismissDelete}
                      onConfirmDelete={(item) =>
                        void handleConfirmDelete(item)
                      }
                    />
                  ))}
                </div>

                {meta ? (
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-muted-foreground">
                      Showing {firstOnPage}–{lastOnPage} of {meta.total} slot
                      {meta.total === 1 ? "" : "s"}
                    </p>

                    {meta.totalPages > 1 ? (
                      <nav
                        aria-label="Slots pagination"
                        className="flex flex-wrap items-center gap-1.5"
                      >
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8"
                          onClick={() => handlePageChange(meta.page - 1)}
                          disabled={!meta.hasPreviousPage || isListBusy}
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
                              disabled={isListBusy}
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
                          disabled={!meta.hasNextPage || isListBusy}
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
          </section>
        </div>
      </div>
    </div>
  );
}
