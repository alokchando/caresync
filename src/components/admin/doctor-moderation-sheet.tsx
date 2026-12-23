"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AwardIcon,
  BadgeCheckIcon,
  BanIcon,
  BriefcaseMedicalIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  ClockIcon,
  DollarSignIcon,
  FileBadgeIcon,
  FileTextIcon,
  LanguagesIcon,
  Loader2Icon,
  MapPinIcon,
  ShieldCheckIcon,
  StarIcon,
  StethoscopeIcon,
  UserCogIcon,
  XCircleIcon,
} from "lucide-react";
import { toast } from "sonner";

import { DoctorStatusBadges } from "@/components/admin/doctor-badges";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  ADMIN_USER_ROLE_OPTIONS,
  DOCTOR_BADGE_LABELS,
  DOCTOR_BADGE_OPTIONS,
  approveAdminDoctor,
  rejectAdminDoctor,
  setAdminDoctorBadge,
  setAdminDoctorSuspended,
  updateUserRole,
  type AdminDoctor,
  type AdminUserRole,
  type DoctorBadgeValue,
} from "@/lib/admin-doctors";
import { ApiError, getApiErrorCode } from "@/lib/api-client";
import {
  buildLoginHref,
  getInitials,
  getRoleLabel,
  useAuth,
} from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const ADMIN_DOCTORS_PATH = "/dashboard/admin/doctors";
const REASON_MIN = 3;
const REASON_MAX = 300;

type PendingAction =
  | "approve"
  | "reject"
  | "badge"
  | "suspend"
  | "reactivate"
  | "role"
  | null;

const TEXTAREA_CLASS =
  "min-h-20 w-full resize-y rounded-lg border border-input bg-transparent px-3 py-2.5 text-base leading-relaxed transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40";

const SELECT_CLASS =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30";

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

function formatFee(fee: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(fee);
}

function validateReason(value: string, label: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length < REASON_MIN) {
    return `${label} must be at least ${REASON_MIN} characters.`;
  }
  if (trimmed.length > REASON_MAX) {
    return `${label} must be at most ${REASON_MAX} characters.`;
  }
  return null;
}

function describeMutationError(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    const code = getApiErrorCode(error);
    if (code === "FORBIDDEN" || error.status === 403) {
      return "Your account doesn't have permission to perform this action.";
    }
    if (code === "VALIDATION_ERROR" || error.status === 400) {
      return error.message || "Please check the details and try again.";
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "The moderation service had a problem saving this change. Please try again.";
    }
    if (error.message) return error.message;
  }
  return fallback;
}

type DoctorModerationSheetProps = {
  doctor: AdminDoctor;
  onClose: () => void;
  onUpdated: (doctor: AdminDoctor) => void;
  onStale: () => void;
};

/**
 * Admin review sheet for a single doctor profile. Shows the submitted
 * credentials, lets the admin approve/reject the profile, assign or clear a
 * badge, suspend/reactivate it, and change the linked account's role.
 */
export function DoctorModerationSheet({
  doctor,
  onClose,
  onUpdated,
  onStale,
}: DoctorModerationSheetProps) {
  const router = useRouter();
  const { user, clearSession } = useAuth();

  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [approveError, setApproveError] = useState<string | null>(null);

  const [rejectReason, setRejectReason] = useState(
    doctor.rejectionReason ?? "",
  );
  const [rejectError, setRejectError] = useState<string | null>(null);

  const [badgeValue, setBadgeValue] = useState<DoctorBadgeValue | "none">(
    doctor.badge ?? "none",
  );
  const [badgeError, setBadgeError] = useState<string | null>(null);

  const [suspensionReason, setSuspensionReason] = useState("");
  const [suspendError, setSuspendError] = useState<string | null>(null);

  const [selectedRole, setSelectedRole] = useState<AdminUserRole | "">("");
  const [roleError, setRoleError] = useState<string | null>(null);
  const [roleSuccess, setRoleSuccess] = useState<string | null>(null);

  const isBusy = pendingAction !== null;
  const isApproved =
    doctor.verificationStatus === "approved" && doctor.verified;
  const isSelf = Boolean(user?.id && user.id === doctor.userId);
  const currentBadgeValue = doctor.badge ?? "none";
  const selectedBadgeHint =
    DOCTOR_BADGE_OPTIONS.find((option) => option.value === badgeValue)?.hint ??
    "";

  const verifiedAtLabel = formatDateTime(doctor.verifiedAt);
  const suspendedAtLabel = formatDateTime(doctor.suspendedAt);
  const submittedAtLabel = formatDateTime(doctor.createdAt);
  const updatedAtLabel = formatDateTime(doctor.updatedAt);

  const statusHint = isApproved
    ? "This profile is approved and verified. It can appear in the public directory and hold a profile badge."
    : doctor.verificationStatus === "rejected"
      ? "This profile was rejected. Approving it verifies the doctor and clears the rejection reason."
      : doctor.verificationStatus === "approved"
        ? "This profile is marked approved but is not verified yet. Approve it to restore the public verified check."
        : "Review the credentials above, then approve and verify the profile or reject it with a reason.";

  function handleUnauthorized() {
    toast.error("Session expired", {
      description: "Please sign in again to manage doctor profiles.",
    });
    clearSession();
    router.replace(buildLoginHref(ADMIN_DOCTORS_PATH));
  }

  function handleDoctorNotFound() {
    toast.error("Doctor profile no longer exists", {
      description: "It may have been removed. Refreshing the doctor list.",
    });
    onStale();
  }

  function applyUpdated(updated: AdminDoctor) {
    setBadgeValue(updated.badge ?? "none");
    setBadgeError(null);
    setApproveError(null);
    setSuspendError(null);
    setRejectError(null);
    setRejectReason(
      updated.verificationStatus === "rejected"
        ? (updated.rejectionReason ?? "")
        : "",
    );
    if (!updated.suspended) setSuspensionReason("");
    onUpdated(updated);
  }

  function handleApprove() {
    if (isBusy || isApproved) return;
    setApproveError(null);
    setPendingAction("approve");

    approveAdminDoctor(doctor.id)
      .then((updated) => {
        applyUpdated(updated);
        toast.success("Doctor approved & verified", {
          description: `${updated.fullName} can now appear in the public directory and receive profile badges.`,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized();
          return;
        }
        const code = getApiErrorCode(error);
        if (
          code === "DOCTOR_NOT_FOUND" ||
          (error instanceof ApiError && error.status === 404)
        ) {
          handleDoctorNotFound();
          return;
        }
        const message = describeMutationError(
          error,
          "We couldn't approve this doctor profile right now. Please try again.",
        );
        setApproveError(message);
        toast.error("Couldn't approve doctor", { description: message });
      })
      .finally(() => {
        setPendingAction(null);
      });
  }

  function handleReject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy) return;

    const validation = validateReason(rejectReason, "Rejection reason");
    if (validation) {
      setRejectError(validation);
      toast.error("Add a rejection reason", { description: validation });
      document.getElementById("rejection-reason")?.focus();
      return;
    }

    setRejectError(null);
    setPendingAction("reject");

    rejectAdminDoctor(doctor.id, rejectReason)
      .then((updated) => {
        applyUpdated(updated);
        toast.success("Doctor profile rejected", {
          description:
            "The rejection reason is saved on the profile. The doctor can resubmit after editing their profile.",
        });
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized();
          return;
        }
        const code = getApiErrorCode(error);
        if (
          code === "DOCTOR_NOT_FOUND" ||
          (error instanceof ApiError && error.status === 404)
        ) {
          handleDoctorNotFound();
          return;
        }
        const message = describeMutationError(
          error,
          "We couldn't reject this doctor profile right now. Please try again.",
        );
        setRejectError(message);
        toast.error("Couldn't reject doctor", { description: message });
      })
      .finally(() => {
        setPendingAction(null);
      });
  }

  function handleBadgeUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      isBusy ||
      !doctor.verified ||
      badgeValue === currentBadgeValue
    ) {
      return;
    }

    setBadgeError(null);
    setPendingAction("badge");

    setAdminDoctorBadge(doctor.id, badgeValue === "none" ? null : badgeValue)
      .then((updated) => {
        applyUpdated(updated);
        const badgeLabel = updated.badge
          ? DOCTOR_BADGE_LABELS[updated.badge]
          : null;
        toast.success(
          badgeLabel ? "Profile badge updated" : "Profile badge removed",
          {
            description: badgeLabel
              ? `${updated.fullName} is now marked as ${badgeLabel}.`
              : `${updated.fullName} no longer has a profile badge.`,
          },
        );
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized();
          return;
        }
        const code = getApiErrorCode(error);
        if (
          code === "DOCTOR_NOT_FOUND" ||
          (error instanceof ApiError && error.status === 404)
        ) {
          handleDoctorNotFound();
          return;
        }
        if (
          code === "DOCTOR_NOT_VERIFIED" ||
          (error instanceof ApiError && error.status === 409)
        ) {
          const message =
            "Only approved, verified doctors can hold a badge. Refresh to see the latest verification status.";
          setBadgeError(message);
          toast.error("Verify the profile first", { description: message });
          onStale();
          return;
        }
        const message = describeMutationError(
          error,
          "We couldn't update the profile badge right now. Please try again.",
        );
        setBadgeError(message);
        toast.error("Couldn't update badge", { description: message });
      })
      .finally(() => {
        setPendingAction(null);
      });
  }

  function handleSuspend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy || doctor.suspended) return;

    const validation = validateReason(
      suspensionReason,
      "Suspension reason",
    );
    if (validation) {
      setSuspendError(validation);
      toast.error("Add a suspension reason", { description: validation });
      document.getElementById("suspension-reason")?.focus();
      return;
    }

    setSuspendError(null);
    setPendingAction("suspend");

    setAdminDoctorSuspended(doctor.id, true, suspensionReason)
      .then((updated) => {
        applyUpdated(updated);
        toast.success("Doctor suspended", {
          description: `${updated.fullName} is hidden from the public directory until reactivated.`,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized();
          return;
        }
        const code = getApiErrorCode(error);
        if (
          code === "DOCTOR_NOT_FOUND" ||
          (error instanceof ApiError && error.status === 404)
        ) {
          handleDoctorNotFound();
          return;
        }
        const message = describeMutationError(
          error,
          "We couldn't suspend this doctor profile right now. Please try again.",
        );
        setSuspendError(message);
        toast.error("Couldn't suspend doctor", { description: message });
      })
      .finally(() => {
        setPendingAction(null);
      });
  }

  function handleReactivate() {
    if (isBusy || !doctor.suspended) return;
    setSuspendError(null);
    setPendingAction("reactivate");

    setAdminDoctorSuspended(doctor.id, false)
      .then((updated) => {
        applyUpdated(updated);
        toast.success("Doctor reactivated", {
          description: `Suspension cleared for ${updated.fullName}. Public visibility now follows the profile's verification status.`,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized();
          return;
        }
        const code = getApiErrorCode(error);
        if (
          code === "DOCTOR_NOT_FOUND" ||
          (error instanceof ApiError && error.status === 404)
        ) {
          handleDoctorNotFound();
          return;
        }
        const message = describeMutationError(
          error,
          "We couldn't reactivate this doctor profile right now. Please try again.",
        );
        setSuspendError(message);
        toast.error("Couldn't reactivate doctor", { description: message });
      })
      .finally(() => {
        setPendingAction(null);
      });
  }

  function handleRoleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy || isSelf) return;

    if (selectedRole === "") {
      setRoleError("Choose a role to assign to the linked account.");
      return;
    }

    const role = selectedRole;
    setRoleError(null);
    setRoleSuccess(null);
    setPendingAction("role");

    updateUserRole(doctor.userId, role)
      .then((updatedUser) => {
        const roleLabel = getRoleLabel(updatedUser.role);
        const accountLabel =
          updatedUser.name || updatedUser.email || "The linked account";
        setSelectedRole("");
        setRoleSuccess(`${accountLabel} is now ${roleLabel}.`);
        toast.success("Account role updated", {
          description: `${accountLabel} now has the ${roleLabel} role.`,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          handleUnauthorized();
          return;
        }
        const code = getApiErrorCode(error);
        if (
          code === "CANNOT_MODIFY_OWN_ROLE" ||
          (error instanceof ApiError && error.status === 409)
        ) {
          const message =
            "Admins can't change their own role. Ask another admin to update this account.";
          setRoleError(message);
          toast.error("Couldn't update account role", {
            description: message,
          });
          return;
        }
        if (
          code === "USER_NOT_FOUND" ||
          (error instanceof ApiError && error.status === 404)
        ) {
          const message =
            "The linked user account no longer exists. Refresh the doctor list to see the latest data.";
          setRoleError(message);
          toast.error("Account not found", { description: message });
          return;
        }
        const message = describeMutationError(
          error,
          "We couldn't update this account's role right now. Please try again.",
        );
        setRoleError(message);
        toast.error("Couldn't update account role", {
          description: message,
        });
      })
      .finally(() => {
        setPendingAction(null);
      });
  }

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
              {doctor.avatarUrl ? (
                <AvatarImage src={doctor.avatarUrl} alt="" />
              ) : null}
              <AvatarFallback className="bg-emerald-500/10 text-sm font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                {getInitials(doctor.fullName)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <SheetTitle className="text-lg font-semibold tracking-tight break-words">
                {doctor.fullName}
              </SheetTitle>
              <SheetDescription className="mt-1 text-xs leading-relaxed">
                {[doctor.specialization, doctor.department]
                  .filter(Boolean)
                  .join(" · ") || "Doctor profile"}{" "}
                · Ref #{doctor.id.slice(-6).toUpperCase()}
              </SheetDescription>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPinIcon
                  aria-hidden="true"
                  className="size-3.5 shrink-0"
                />
                <span className="break-words">
                  {doctor.location || "Location not provided"}
                </span>
              </p>
              <DoctorStatusBadges doctor={doctor} className="mt-3" />
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          <section aria-labelledby="doctor-credentials-title">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3
                  id="doctor-credentials-title"
                  className="flex items-center gap-2 text-sm font-semibold tracking-tight"
                >
                  <FileBadgeIcon
                    aria-hidden="true"
                    className="size-4 text-emerald-700 dark:text-emerald-300"
                  />
                  Certificates & credentials
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Qualifications and professional details submitted on this
                  profile.
                </p>
              </div>
              <span className="rounded-full bg-muted/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                {doctor.qualifications.length} qualification
                {doctor.qualifications.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="mt-3 rounded-xl border border-border/70 bg-muted/30 p-4">
              {doctor.qualifications.length > 0 ? (
                <ul className="space-y-2">
                  {doctor.qualifications.map((qualification, index) => (
                    <li
                      key={`${qualification}-${index}`}
                      className="flex items-start gap-2.5 rounded-lg border border-border/60 bg-background/70 px-3 py-2.5"
                    >
                      <AwardIcon
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
                      />
                      <span className="text-sm leading-relaxed break-words">
                        {qualification}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  No qualifications or certificates have been listed on this
                  profile yet.
                </p>
              )}
            </div>

            <div className="mt-3 rounded-xl border border-border/60 bg-background/60 p-4">
              <h4 className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                <FileTextIcon aria-hidden="true" className="size-3" />
                Professional bio
              </h4>
              {doctor.bio ? (
                <p className="mt-2 text-sm leading-relaxed break-words whitespace-pre-line">
                  {doctor.bio}
                </p>
              ) : (
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  No bio provided.
                </p>
              )}
            </div>

            <dl className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-border/60 bg-background/60 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  <BriefcaseMedicalIcon
                    aria-hidden="true"
                    className="size-3"
                  />
                  Department
                </dt>
                <dd className="mt-1 text-sm font-medium break-words">
                  {doctor.department || "—"}
                </dd>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/60 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  <StethoscopeIcon aria-hidden="true" className="size-3" />
                  Specialization
                </dt>
                <dd className="mt-1 text-sm font-medium break-words">
                  {doctor.specialization || "—"}
                </dd>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/60 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  <ClockIcon aria-hidden="true" className="size-3" />
                  Experience
                </dt>
                <dd className="mt-1 text-sm font-medium">
                  {doctor.experienceYears} year
                  {doctor.experienceYears === 1 ? "" : "s"}
                </dd>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/60 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  <DollarSignIcon aria-hidden="true" className="size-3" />
                  Consultation fee
                </dt>
                <dd className="mt-1 text-sm font-medium">
                  {formatFee(doctor.fee)}
                </dd>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/60 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  <MapPinIcon aria-hidden="true" className="size-3" />
                  Location
                </dt>
                <dd className="mt-1 text-sm font-medium break-words">
                  {doctor.location || "—"}
                </dd>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/60 p-3">
                <dt className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  <LanguagesIcon aria-hidden="true" className="size-3" />
                  Languages
                </dt>
                <dd className="mt-1 text-sm font-medium break-words">
                  {doctor.languages.length > 0
                    ? doctor.languages.join(", ")
                    : "—"}
                </dd>
              </div>
            </dl>
          </section>

          <section
            aria-labelledby="doctor-moderation-title"
            className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5"
          >
            <h3
              id="doctor-moderation-title"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight"
            >
              <ShieldCheckIcon
                aria-hidden="true"
                className="size-4 text-emerald-700 dark:text-emerald-300"
              />
              Verification & moderation
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {statusHint}
            </p>

            {!isApproved ? (
              <div className="mt-4">
                <Button
                  type="button"
                  className="h-9 w-full sm:w-auto"
                  onClick={handleApprove}
                  disabled={isBusy}
                >
                  {pendingAction === "approve" ? (
                    <Loader2Icon aria-hidden="true" className="animate-spin" />
                  ) : (
                    <BadgeCheckIcon aria-hidden="true" />
                  )}
                  {pendingAction === "approve"
                    ? "Approving…"
                    : "Approve & verify"}
                </Button>
                {approveError ? (
                  <p
                    role="alert"
                    className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-destructive"
                  >
                    <CircleAlertIcon
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0"
                    />
                    {approveError}
                  </p>
                ) : null}
              </div>
            ) : (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-600/25 bg-emerald-50/70 px-3.5 py-3 text-xs leading-relaxed text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-950/30 dark:text-emerald-100">
                <CheckCircle2Icon
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                />
                <p>
                  {verifiedAtLabel
                    ? `Approved and verified on ${verifiedAtLabel}.`
                    : "This profile is approved and verified."}
                </p>
              </div>
            )}

            {doctor.verificationStatus === "rejected" &&
            doctor.rejectionReason ? (
              <div className="mt-4 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-3 text-xs leading-relaxed text-destructive">
                <p className="font-medium">Current rejection reason</p>
                <p className="mt-1 break-words whitespace-pre-line">
                  {doctor.rejectionReason}
                </p>
              </div>
            ) : null}

            <form
              onSubmit={handleReject}
              noValidate
              className="mt-4 space-y-2 border-t border-border/60 pt-4"
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="rejection-reason"
                  className="text-sm leading-none font-medium"
                >
                  {doctor.verificationStatus === "rejected"
                    ? "Update rejection reason"
                    : "Reject profile"}
                </label>
                <span
                  className={cn(
                    "text-[11px] text-muted-foreground",
                    rejectReason.length > REASON_MAX - 40 &&
                      "text-amber-700 dark:text-amber-400",
                  )}
                >
                  {rejectReason.length}/{REASON_MAX}
                </span>
              </div>
              <textarea
                id="rejection-reason"
                name="rejectionReason"
                rows={3}
                maxLength={REASON_MAX}
                value={rejectReason}
                onChange={(event) => {
                  setRejectReason(event.target.value);
                  setRejectError(null);
                }}
                disabled={isBusy}
                placeholder="Explain what the doctor needs to fix before resubmitting."
                aria-invalid={rejectError ? true : undefined}
                aria-describedby={
                  rejectError ? "rejection-reason-error" : undefined
                }
                className={TEXTAREA_CLASS}
              />
              {rejectError ? (
                <p
                  id="rejection-reason-error"
                  className="text-xs text-destructive"
                >
                  {rejectError}
                </p>
              ) : null}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button
                  type="submit"
                  variant="destructive"
                  size="sm"
                  className="h-9 w-full sm:w-auto"
                  disabled={isBusy}
                >
                  {pendingAction === "reject" ? (
                    <Loader2Icon aria-hidden="true" className="animate-spin" />
                  ) : (
                    <XCircleIcon aria-hidden="true" />
                  )}
                  {pendingAction === "reject"
                    ? "Rejecting…"
                    : doctor.verificationStatus === "rejected"
                      ? "Update rejection reason"
                      : "Reject profile"}
                </Button>
              </div>
            </form>

            <dl className="mt-4 grid gap-2 border-t border-border/60 pt-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  Submitted
                </dt>
                <dd className="mt-1 text-xs font-medium">
                  {submittedAtLabel ?? "—"}
                </dd>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  Last updated
                </dt>
                <dd className="mt-1 text-xs font-medium">
                  {updatedAtLabel ?? "—"}
                </dd>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  Verified on
                </dt>
                <dd className="mt-1 text-xs font-medium">
                  {verifiedAtLabel ?? "Not verified"}
                </dd>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  Verified by (admin ID)
                </dt>
                <dd className="mt-1 font-mono text-xs break-all">
                  {doctor.verifiedBy ?? "—"}
                </dd>
              </div>
            </dl>
          </section>

          <section
            aria-labelledby="doctor-badge-title"
            className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5"
          >
            <h3
              id="doctor-badge-title"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight"
            >
              <StarIcon
                aria-hidden="true"
                className="size-4 text-emerald-700 dark:text-emerald-300"
              />
              Profile badge
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {doctor.verified
                ? "Assign a highlight badge shown on the public directory and home page."
                : "Approve and verify this doctor before assigning a profile badge."}
            </p>

            <form
              onSubmit={handleBadgeUpdate}
              noValidate
              className="mt-3 space-y-3"
            >
              <div className="space-y-2">
                <label
                  htmlFor="doctor-badge"
                  className="text-sm leading-none font-medium"
                >
                  Badge
                </label>
                <select
                  id="doctor-badge"
                  value={badgeValue}
                  onChange={(event) => {
                    setBadgeValue(
                      event.target.value as DoctorBadgeValue | "none",
                    );
                    setBadgeError(null);
                  }}
                  disabled={isBusy || !doctor.verified}
                  className={SELECT_CLASS}
                >
                  {DOCTOR_BADGE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {selectedBadgeHint}
                </p>
              </div>

              {badgeError ? (
                <p
                  role="alert"
                  className="flex items-start gap-1.5 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs leading-relaxed text-destructive"
                >
                  <CircleAlertIcon
                    aria-hidden="true"
                    className="mt-0.5 size-3.5 shrink-0"
                  />
                  {badgeError}
                </p>
              ) : null}

              <Button
                type="submit"
                size="sm"
                className="h-9 w-full sm:w-auto"
                disabled={
                  isBusy ||
                  !doctor.verified ||
                  badgeValue === currentBadgeValue
                }
              >
                {pendingAction === "badge" ? (
                  <Loader2Icon aria-hidden="true" className="animate-spin" />
                ) : (
                  <StarIcon aria-hidden="true" />
                )}
                {pendingAction === "badge" ? "Updating badge…" : "Update badge"}
              </Button>
            </form>
          </section>

          <section
            aria-labelledby="doctor-suspension-title"
            className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5"
          >
            <h3
              id="doctor-suspension-title"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight"
            >
              <BanIcon
                aria-hidden="true"
                className="size-4 text-emerald-700 dark:text-emerald-300"
              />
              Suspension
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {doctor.suspended
                ? "This profile is suspended and hidden from the public directory until you reactivate it."
                : "Suspending hides this profile from the public directory until you reactivate it."}
            </p>

            {doctor.suspended ? (
              <>
                <div className="mt-3 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-3 text-xs leading-relaxed text-destructive">
                  <p className="font-medium">Suspension details</p>
                  {doctor.suspensionReason ? (
                    <p className="mt-1 break-words whitespace-pre-line">
                      {doctor.suspensionReason}
                    </p>
                  ) : null}
                  {suspendedAtLabel ? (
                    <p className="mt-1 text-[11px] opacity-80">
                      Suspended on {suspendedAtLabel}
                    </p>
                  ) : null}
                </div>

                {suspendError ? (
                  <p
                    role="alert"
                    className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-destructive"
                  >
                    <CircleAlertIcon
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0"
                    />
                    {suspendError}
                  </p>
                ) : null}

                <Button
                  type="button"
                  size="sm"
                  className="mt-3 h-9 w-full sm:w-auto"
                  onClick={handleReactivate}
                  disabled={isBusy}
                >
                  {pendingAction === "reactivate" ? (
                    <Loader2Icon aria-hidden="true" className="animate-spin" />
                  ) : (
                    <CheckCircle2Icon aria-hidden="true" />
                  )}
                  {pendingAction === "reactivate"
                    ? "Reactivating…"
                    : "Reactivate doctor"}
                </Button>
              </>
            ) : (
              <form
                onSubmit={handleSuspend}
                noValidate
                className="mt-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="suspension-reason"
                    className="text-sm leading-none font-medium"
                  >
                    Suspension reason
                  </label>
                  <span
                    className={cn(
                      "text-[11px] text-muted-foreground",
                      suspensionReason.length > REASON_MAX - 40 &&
                        "text-amber-700 dark:text-amber-400",
                    )}
                  >
                    {suspensionReason.length}/{REASON_MAX}
                  </span>
                </div>
                <textarea
                  id="suspension-reason"
                  name="suspensionReason"
                  rows={3}
                  maxLength={REASON_MAX}
                  value={suspensionReason}
                  onChange={(event) => {
                    setSuspensionReason(event.target.value);
                    setSuspendError(null);
                  }}
                  disabled={isBusy}
                  placeholder="Explain why this doctor is being suspended."
                  aria-invalid={suspendError ? true : undefined}
                  aria-describedby={
                    suspendError ? "suspension-reason-error" : undefined
                  }
                  className={TEXTAREA_CLASS}
                />
                {suspendError ? (
                  <p
                    id="suspension-reason-error"
                    className="text-xs text-destructive"
                  >
                    {suspendError}
                  </p>
                ) : null}
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button
                    type="submit"
                    variant="destructive"
                    size="sm"
                    className="h-9 w-full sm:w-auto"
                    disabled={isBusy}
                  >
                    {pendingAction === "suspend" ? (
                      <Loader2Icon aria-hidden="true" className="animate-spin" />
                    ) : (
                      <BanIcon aria-hidden="true" />
                    )}
                    {pendingAction === "suspend"
                      ? "Suspending…"
                      : "Suspend doctor"}
                  </Button>
                </div>
              </form>
            )}
          </section>

          <section
            aria-labelledby="doctor-role-title"
            className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5"
          >
            <h3
              id="doctor-role-title"
              className="flex items-center gap-2 text-sm font-semibold tracking-tight"
            >
              <UserCogIcon
                aria-hidden="true"
                className="size-4 text-emerald-700 dark:text-emerald-300"
              />
              Role management
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Update the CareSync role of the user account linked to this
              doctor profile.
            </p>

            <div className="mt-3 rounded-xl border border-border/60 bg-muted/30 px-3.5 py-2.5">
              <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                Linked user account ID
              </p>
              <p className="mt-0.5 font-mono text-xs break-all">
                {doctor.userId}
              </p>
            </div>

            <form
              onSubmit={handleRoleUpdate}
              noValidate
              className="mt-3 space-y-2"
            >
              <label
                htmlFor="doctor-account-role"
                className="text-sm leading-none font-medium"
              >
                Set account role
              </label>
              <select
                id="doctor-account-role"
                value={selectedRole}
                onChange={(event) => {
                  setSelectedRole(event.target.value as AdminUserRole | "");
                  setRoleError(null);
                  setRoleSuccess(null);
                }}
                disabled={isBusy || isSelf}
                className={SELECT_CLASS}
              >
                <option value="">Choose a new role…</option>
                {ADMIN_USER_ROLE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label} — {option.hint}
                  </option>
                ))}
              </select>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {isSelf
                  ? "You can't change the role of your own account. Ask another admin to make the change."
                  : "The current role isn't returned with the doctor profile, so choose the new role explicitly to avoid accidental changes."}
              </p>

              {roleError ? (
                <p
                  role="alert"
                  className="flex items-start gap-1.5 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-xs leading-relaxed text-destructive"
                >
                  <CircleAlertIcon
                    aria-hidden="true"
                    className="mt-0.5 size-3.5 shrink-0"
                  />
                  {roleError}
                </p>
              ) : null}

              {roleSuccess ? (
                <p
                  role="status"
                  className="flex items-start gap-1.5 rounded-lg border border-emerald-600/25 bg-emerald-50/70 px-3 py-2 text-xs leading-relaxed text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-950/30 dark:text-emerald-100"
                >
                  <CheckCircle2Icon
                    aria-hidden="true"
                    className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  />
                  {roleSuccess}
                </p>
              ) : null}

              <Button
                type="submit"
                size="sm"
                className="h-9 w-full sm:w-auto"
                disabled={isBusy || isSelf || selectedRole === ""}
              >
                {pendingAction === "role" ? (
                  <Loader2Icon aria-hidden="true" className="animate-spin" />
                ) : (
                  <UserCogIcon aria-hidden="true" />
                )}
                {pendingAction === "role" ? "Updating role…" : "Update role"}
              </Button>
            </form>
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}
