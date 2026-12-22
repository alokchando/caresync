"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  BadgeCheckIcon,
  BookmarkCheckIcon,
  BookmarkPlusIcon,
  BriefcaseMedicalIcon,
  CalendarCheckIcon,
  CalendarClockIcon,
  CalendarDaysIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  ClockIcon,
  GraduationCapIcon,
  HospitalIcon,
  Loader2Icon,
  LockIcon,
  MapPinIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
  UserXIcon,
  VideoIcon,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api-client";
import {
  createAppointment,
  createCheckoutSession,
  getApiErrorCode,
  type PublicAppointment,
} from "@/lib/appointments";
import { useAuth } from "@/lib/auth-client";
import { buildLoginHref, getInitials } from "@/lib/auth-shared";
import {
  fetchDoctor,
  type DoctorBadge,
  type PublicDoctor,
} from "@/lib/doctors";
import {
  fetchDoctorAvailableSlots,
  type SlotPublic,
} from "@/lib/slots";
import {
  addDoctorToWishlist,
  fetchWishlist,
  removeDoctorFromWishlist,
} from "@/lib/wishlist";
import { cn } from "@/lib/utils";

const DOCTOR_ID_PATTERN = /^[a-f0-9]{24}$/i;

type ConsultationMode = "in-person" | "online";

type DoctorState =
  | { status: "loading" }
  | { status: "success"; doctor: PublicDoctor }
  | { status: "not-found" }
  | { status: "error" };

type SlotsState =
  | { status: "loading"; slots: SlotPublic[] }
  | { status: "success"; slots: SlotPublic[] }
  | { status: "error"; slots: SlotPublic[] };

const CONSULTATION_MODES: {
  value: ConsultationMode;
  label: string;
  hint: string;
  icon: LucideIcon;
}[] = [
  {
    value: "in-person",
    label: "In-Person",
    hint: "Visit the clinic",
    icon: HospitalIcon,
  },
  {
    value: "online",
    label: "Online",
    hint: "Video consultation",
    icon: VideoIcon,
  },
];

const BADGE_LABELS: Record<Exclude<DoctorBadge, null>, string> = {
  featured: "Featured",
  "top-rated": "Top rated",
  "rising-star": "Rising star",
};

const BADGE_STYLES: Record<Exclude<DoctorBadge, null>, string> = {
  featured:
    "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  "top-rated":
    "bg-amber-500/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  "rising-star":
    "bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
};

function formatSlotTime(time: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return time;
  const hours = Number(match[1]);
  const minutes = match[2];
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}

function formatSlotDate(date: string): string {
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
    timeZone: "UTC",
  }).format(value);
}

function formatVerifiedDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
  }).format(date);
}

function groupSlotsByDate(slots: SlotPublic[]): [string, SlotPublic[]][] {
  const groups = new Map<string, SlotPublic[]>();
  for (const slot of slots) {
    const existing = groups.get(slot.date);
    if (existing) {
      existing.push(slot);
    } else {
      groups.set(slot.date, [slot]);
    }
  }
  return [...groups.entries()];
}

export function DoctorProfile({ doctorId }: { doctorId: string }) {
  const router = useRouter();
  const { status: authStatus } = useAuth();
  const validId = DOCTOR_ID_PATTERN.test(doctorId);
  const currentPath = `/specialists/${doctorId}`;

  const [doctorState, setDoctorState] = useState<DoctorState>(() =>
    validId ? { status: "loading" } : { status: "not-found" },
  );
  const [doctorReloadKey, setDoctorReloadKey] = useState(0);
  const [slotsState, setSlotsState] = useState<SlotsState>({
    status: "loading",
    slots: [],
  });
  const [slotsReloadKey, setSlotsReloadKey] = useState(0);

  const [consultationMode, setConsultationMode] =
    useState<ConsultationMode>("in-person");
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [isReserving, setIsReserving] = useState(false);
  const [reservedAppointment, setReservedAppointment] =
    useState<PublicAppointment | null>(null);
  const [reservedNotice, setReservedNotice] = useState("");

  const [bookmarkedDoctorIds, setBookmarkedDoctorIds] = useState<Set<string>>(
    new Set(),
  );
  const [isBookmarkPending, setIsBookmarkPending] = useState(false);

  // Load the public doctor profile.
  useEffect(() => {
    if (!validId) return;

    const controller = new AbortController();
    let active = true;

    fetchDoctor(doctorId, controller.signal)
      .then((doctor) => {
        if (!active) return;
        setDoctorState({ status: "success", doctor });
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        if (
          error instanceof ApiError &&
          (error.status === 404 || error.status === 400)
        ) {
          setDoctorState({ status: "not-found" });
          return;
        }
        setDoctorState({ status: "error" });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [doctorId, doctorReloadKey, validId]);

  const doctor = doctorState.status === "success" ? doctorState.doctor : null;
  const doctorName = doctor?.fullName ?? null;

  // Load live, unbooked slots for this doctor once the profile is known.
  useEffect(() => {
    if (!doctorName) return;

    const controller = new AbortController();
    let active = true;

    fetchDoctorAvailableSlots(doctorName, controller.signal)
      .then((slots) => {
        if (!active) return;
        setSlotsState({ status: "success", slots });
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setSlotsState({ status: "error", slots: [] });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [doctorName, slotsReloadKey]);

  // Load the signed-in patient's wishlist once the session is hydrated.
  useEffect(() => {
    if (authStatus !== "authenticated") return;

    const controller = new AbortController();
    let active = true;

    fetchWishlist(controller.signal)
      .then((items) => {
        if (!active) return;
        setBookmarkedDoctorIds(new Set(items.map((item) => item.doctorId)));
      })
      .catch(() => {
        // Bookmarks start empty; toggling still works and retries via POST.
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [authStatus]);

  function retryDoctor() {
    setDoctorState({ status: "loading" });
    setDoctorReloadKey((key) => key + 1);
  }

  function refreshSlots(clearSelection = false) {
    if (clearSelection) setSelectedSlotId(null);
    setSlotsState({ status: "loading", slots: [] });
    setSlotsReloadKey((key) => key + 1);
  }

  async function handleToggleWishlist() {
    if (isBookmarkPending) return;

    if (authStatus === "loading") {
      toast.info("Checking your session", {
        description: "Please try again in a moment.",
      });
      return;
    }

    if (authStatus === "error") {
      toast.error("Couldn't verify your session", {
        description: "Please refresh the page and try again.",
      });
      return;
    }

    if (authStatus !== "authenticated") {
      toast.info("Sign in to save doctors", {
        description:
          "Taking you to login so you can bookmark this specialist.",
      });
      router.push(buildLoginHref(currentPath));
      return;
    }

    const isBookmarked = bookmarkedDoctorIds.has(doctorId);
    setIsBookmarkPending(true);

    try {
      if (isBookmarked) {
        await removeDoctorFromWishlist(doctorId);
        setBookmarkedDoctorIds((previous) => {
          const next = new Set(previous);
          next.delete(doctorId);
          return next;
        });
        toast.success("Removed from wishlist", {
          description: `${doctorName ?? "This specialist"} is no longer saved.`,
        });
      } else {
        await addDoctorToWishlist(doctorId);
        setBookmarkedDoctorIds((previous) =>
          new Set(previous).add(doctorId),
        );
        toast.success("Saved to wishlist", {
          description: `${doctorName ?? "This specialist"} has been bookmarked.`,
        });
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Session expired", {
          description: "Please sign in again to manage your wishlist.",
        });
        router.push(buildLoginHref(currentPath));
      } else if (
        error instanceof ApiError &&
        error.status === 404 &&
        isBookmarked
      ) {
        setBookmarkedDoctorIds((previous) => {
          const next = new Set(previous);
          next.delete(doctorId);
          return next;
        });
      } else {
        toast.error("Couldn't update wishlist", {
          description: "Please check your connection and try again.",
        });
      }
    } finally {
      setIsBookmarkPending(false);
    }
  }

  async function handleReserve() {
    if (isReserving || !doctor) return;

    const selectedSlot =
      slotsState.slots.find((slot) => slot.id === selectedSlotId) ?? null;
    if (!selectedSlot) {
      toast.info("Choose a time slot", {
        description:
          "Select an available consultation time before reserving.",
      });
      return;
    }

    if (authStatus === "loading") {
      toast.info("Checking your session", {
        description: "Please try again in a moment.",
      });
      return;
    }

    if (authStatus === "error") {
      toast.error("Couldn't verify your session", {
        description: "Please refresh the page and try again.",
      });
      return;
    }

    if (authStatus !== "authenticated") {
      toast.info("Sign in to reserve", {
        description: "Taking you to login so you can book this specialist.",
      });
      router.push(buildLoginHref(currentPath));
      return;
    }

    setIsReserving(true);

    let appointment: PublicAppointment;
    try {
      appointment = await createAppointment({
        slotId: selectedSlot.id,
        reason: reason.trim() || undefined,
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Session expired", {
          description: "Please sign in again to reserve this appointment.",
        });
        router.push(buildLoginHref(currentPath));
      } else if (
        error instanceof ApiError &&
        (error.status === 409 ||
          getApiErrorCode(error) === "APPOINTMENT_CONFLICT")
      ) {
        toast.error("Slot no longer available", {
          description:
            "Someone else just booked this time. Refreshing available slots.",
        });
        refreshSlots(true);
      } else if (
        error instanceof ApiError &&
        (error.status === 404 || getApiErrorCode(error) === "SLOT_NOT_FOUND")
      ) {
        toast.error("Slot no longer available", {
          description:
            "This time was removed by the clinic. Refreshing available slots.",
        });
        refreshSlots(true);
      } else {
        toast.error("Couldn't reserve appointment", {
          description:
            error instanceof ApiError
              ? error.message
              : "Please check your connection and try again.",
        });
      }
      setIsReserving(false);
      return;
    }

    try {
      const checkout = await createCheckoutSession(appointment.id);
      toast.success("Appointment reserved", {
        description: "Redirecting you to secure Stripe checkout…",
      });
      window.location.assign(checkout.checkoutUrl);
      setIsReserving(false);
      return;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Session expired", {
          description:
            "Your appointment is held. Please sign in again to complete payment.",
        });
        setIsReserving(false);
        router.push(buildLoginHref(currentPath));
        return;
      }

      const code = getApiErrorCode(error);
      let notice =
        "Your slot is held. We couldn't start secure checkout right now.";

      if (
        code === "STRIPE_NOT_CONFIGURED" ||
        (error instanceof ApiError && error.status === 503)
      ) {
        notice =
          "Your appointment is reserved, but online payment isn't configured on this server yet. You can complete payment from your patient dashboard.";
        toast.warning("Appointment reserved — payment unavailable", {
          description:
            "Your slot is held, but Stripe checkout isn't configured.",
        });
      } else if (
        code === "STRIPE_ERROR" ||
        (error instanceof ApiError && error.status === 502)
      ) {
        notice =
          "Your appointment is reserved, but the payment page couldn't be created. Please try payment again from your patient dashboard.";
        toast.error("Appointment reserved — checkout failed", {
          description:
            "Your slot is held. Please retry payment from your patient dashboard.",
        });
      } else if (code === "ALREADY_PAID") {
        notice = "This appointment is already marked as paid.";
        toast.info("Appointment already paid", {
          description: "No further payment is needed.",
        });
      } else {
        toast.warning("Appointment reserved — checkout unavailable", {
          description:
            "Your slot is held. Please complete payment from your patient dashboard.",
        });
      }

      setReservedAppointment(appointment);
      setReservedNotice(notice);
      refreshSlots(true);
      setIsReserving(false);
    }
  }

  if (doctorState.status === "not-found") {
    return <DoctorNotFound />;
  }

  if (doctorState.status === "error") {
    return <DoctorLoadError onRetry={retryDoctor} />;
  }

  if (doctorState.status === "loading") {
    return <DoctorProfileSkeleton />;
  }

  const { doctor: profile } = doctorState;
  const selectedSlot =
    slotsState.slots.find((slot) => slot.id === selectedSlotId) ?? null;
  const groupedSlots = groupSlotsByDate(slotsState.slots);
  const isBookmarked =
    authStatus === "authenticated" && bookmarkedDoctorIds.has(doctorId);
  const languages =
    profile.languages.length > 0
      ? profile.languages.join(", ")
      : "English";
  const verifiedDate = formatVerifiedDate(profile.verifiedAt);
  const badge = profile.badge;

  return (
    <div className="flex flex-1 flex-col">
      <section className="border-b border-border/60 bg-gradient-to-b from-emerald-50/70 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <Link
            href="/specialists"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <ArrowLeftIcon aria-hidden="true" className="size-4" />
            Back to specialists
          </Link>

          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <Avatar size="lg" className="size-20 shrink-0 sm:size-24">
                {profile.avatarUrl ? (
                  <AvatarImage
                    src={profile.avatarUrl}
                    alt={profile.fullName}
                  />
                ) : null}
                <AvatarFallback className="bg-emerald-500/10 text-xl font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                  {getInitials(profile.fullName)}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
                    {profile.fullName}
                  </h1>
                  {profile.verified ? (
                    <span
                      title="Verified doctor"
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                    >
                      <BadgeCheckIcon
                        aria-hidden="true"
                        className="size-3.5"
                      />
                      Verified
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      Pending verification
                    </span>
                  )}
                  {badge ? (
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                        BADGE_STYLES[badge],
                      )}
                    >
                      {BADGE_LABELS[badge]}
                    </span>
                  ) : null}
                </div>

                <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
                  {profile.specialization}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <StethoscopeIcon
                      aria-hidden="true"
                      className="size-4"
                    />
                    {profile.department}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPinIcon aria-hidden="true" className="size-4" />
                    {profile.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <BriefcaseMedicalIcon
                      aria-hidden="true"
                      className="size-4"
                    />
                    {profile.experienceYears}{" "}
                    {profile.experienceYears === 1 ? "year" : "years"}{" "}
                    experience
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
              <Button
                type="button"
                variant="outline"
                aria-pressed={isBookmarked}
                aria-label={
                  isBookmarked
                    ? `Remove ${profile.fullName} from wishlist`
                    : `Save ${profile.fullName} to wishlist`
                }
                disabled={isBookmarkPending}
                onClick={() => void handleToggleWishlist()}
                className={cn(
                  "h-10 rounded-full px-4",
                  isBookmarked &&
                    "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300 dark:hover:bg-emerald-400/15",
                )}
              >
                {isBookmarkPending ? (
                  <Loader2Icon
                    aria-hidden="true"
                    className="animate-spin"
                  />
                ) : isBookmarked ? (
                  <BookmarkCheckIcon aria-hidden="true" />
                ) : (
                  <BookmarkPlusIcon aria-hidden="true" />
                )}
                {isBookmarked ? "Saved" : "Save"}
              </Button>

              <div className="rounded-xl border border-emerald-600/20 bg-emerald-500/10 px-4 py-2 text-right dark:border-emerald-400/20 dark:bg-emerald-400/10">
                <p className="text-[11px] font-medium tracking-wide text-emerald-700 uppercase dark:text-emerald-300">
                  Consultation fee
                </p>
                <p className="text-lg leading-tight font-semibold text-emerald-800 dark:text-emerald-200">
                  ${profile.fee}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <div className="space-y-6">
            <section
              aria-labelledby="doctor-about-heading"
              className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6"
            >
              <h2
                id="doctor-about-heading"
                className="text-base font-semibold tracking-tight"
              >
                About {profile.fullName}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {profile.bio ||
                  "This specialist has not added a professional biography yet."}
              </p>

              <div className="mt-6 grid gap-5 border-t border-border/60 pt-5 sm:grid-cols-2">
                <div>
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    <GraduationCapIcon
                      aria-hidden="true"
                      className="size-3.5"
                    />
                    Credentials &amp; qualifications
                  </h3>
                  {profile.qualifications.length > 0 ? (
                    <ul className="mt-2.5 flex flex-wrap gap-2">
                      {profile.qualifications.map((qualification) => (
                        <li
                          key={qualification}
                          className="rounded-full border border-emerald-600/20 bg-emerald-500/5 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200"
                        >
                          {qualification}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-muted-foreground">
                      Qualifications not listed.
                    </p>
                  )}
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Specialization
                    </dt>
                    <dd className="mt-0.5 font-medium">
                      {profile.specialization}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Department
                    </dt>
                    <dd className="mt-0.5 font-medium">
                      {profile.department}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Languages
                    </dt>
                    <dd className="mt-0.5 font-medium">{languages}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Verification
                    </dt>
                    <dd className="mt-0.5 inline-flex items-center gap-1 font-medium">
                      {profile.verified ? (
                        <>
                          <ShieldCheckIcon
                            aria-hidden="true"
                            className="size-3.5 text-emerald-600 dark:text-emerald-400"
                          />
                          Verified
                          {verifiedDate ? ` · ${verifiedDate}` : ""}
                        </>
                      ) : (
                        "Pending review"
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>

            <section
              aria-labelledby="available-slots-heading"
              className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2
                    id="available-slots-heading"
                    className="flex flex-wrap items-center gap-2 text-base font-semibold tracking-tight"
                  >
                    <CalendarClockIcon
                      aria-hidden="true"
                      className="size-4 text-emerald-600 dark:text-emerald-400"
                    />
                    Available consultation slots
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                      <span className="relative flex size-1.5">
                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                        <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                      </span>
                      Live
                    </span>
                  </h2>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    Real-time openings for{" "}
                    {consultationMode === "online"
                      ? "a secure video consultation"
                      : "an in-person visit"}
                    . Choose a time to reserve.
                  </p>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={slotsState.status === "loading"}
                  onClick={() => refreshSlots()}
                  className="h-9 w-fit px-3"
                >
                  <RefreshCwIcon
                    aria-hidden="true"
                    className={cn(
                      slotsState.status === "loading" && "animate-spin",
                    )}
                  />
                  Refresh
                </Button>
              </div>

              <div className="mt-5">
                {slotsState.status === "loading" ? <SlotsSkeleton /> : null}

                {slotsState.status === "error" ? (
                  <div
                    role="alert"
                    className="flex flex-col items-start gap-3 rounded-xl border border-border/70 bg-background/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold">
                        Couldn&apos;t load available slots
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Check your connection and try again to see live
                        availability.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => refreshSlots()}
                      className="h-9 px-3"
                    >
                      <RefreshCwIcon aria-hidden="true" />
                      Try again
                    </Button>
                  </div>
                ) : null}

                {slotsState.status === "success" &&
                slotsState.slots.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-background/40 p-5 text-center">
                    <CalendarDaysIcon
                      aria-hidden="true"
                      className="mx-auto size-6 text-muted-foreground"
                    />
                    <p className="mt-2 text-sm font-semibold">
                      No available slots right now
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      This specialist doesn&apos;t have open times at the
                      moment. Check back soon or save the profile.
                    </p>
                  </div>
                ) : null}

                {slotsState.status === "success" &&
                slotsState.slots.length > 0 ? (
                  <div className="space-y-5">
                    {groupedSlots.map(([date, slots]) => (
                      <div key={date}>
                        <h3 className="flex items-center gap-2 text-sm font-semibold">
                          <CalendarDaysIcon
                            aria-hidden="true"
                            className="size-4 text-muted-foreground"
                          />
                          {formatSlotDate(date)}
                        </h3>
                        <div className="mt-2.5 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                          {slots.map((slot) => {
                            const isSelected = selectedSlotId === slot.id;
                            return (
                              <button
                                key={slot.id}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => setSelectedSlotId(slot.id)}
                                className={cn(
                                  "group flex flex-col rounded-xl border px-3 py-2.5 text-left transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                                  isSelected
                                    ? "border-emerald-600 bg-emerald-500/10 shadow-xs dark:border-emerald-400"
                                    : "border-border/70 bg-background/60 hover:border-emerald-600/40 hover:bg-emerald-500/5",
                                )}
                              >
                                <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                                  <span className="inline-flex items-center gap-1.5">
                                    <ClockIcon
                                      aria-hidden="true"
                                      className="size-3.5 text-emerald-600 dark:text-emerald-400"
                                    />
                                    {formatSlotTime(slot.startTime)} –{" "}
                                    {formatSlotTime(slot.endTime)}
                                  </span>
                                  {isSelected ? (
                                    <CheckCircle2Icon
                                      aria-hidden="true"
                                      className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                                    />
                                  ) : null}
                                </span>
                                <span className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                                  {consultationMode === "online" ? (
                                    <VideoIcon
                                      aria-hidden="true"
                                      className="size-3 shrink-0"
                                    />
                                  ) : (
                                    <MapPinIcon
                                      aria-hidden="true"
                                      className="size-3 shrink-0"
                                    />
                                  )}
                                  <span className="truncate">
                                    {consultationMode === "online"
                                      ? "Video consultation"
                                      : slot.clinic}
                                  </span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-24">
            <div className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6">
              {reservedAppointment ? (
                <ReservedPanel
                  appointment={reservedAppointment}
                  notice={reservedNotice}
                  onBookAnother={() => {
                    setReservedAppointment(null);
                    setReservedNotice("");
                    setReason("");
                  }}
                />
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold tracking-tight">
                        Reserve a consultation
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Choose a mode and an open slot to continue.
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg leading-none font-semibold">
                        ${profile.fee}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        USD
                      </p>
                    </div>
                  </div>

                  <fieldset className="mt-5">
                    <legend className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Consultation mode
                    </legend>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {CONSULTATION_MODES.map((option) => {
                        const Icon = option.icon;
                        const active = consultationMode === option.value;
                        return (
                          <label
                            key={option.value}
                            className={cn(
                              "flex cursor-pointer flex-col gap-1.5 rounded-xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-ring/50",
                              active
                                ? "border-emerald-600/50 bg-emerald-500/10 dark:border-emerald-400/40"
                                : "border-border/70 bg-background/60 hover:bg-muted/40",
                            )}
                          >
                            <input
                              type="radio"
                              name="consultation-mode"
                              value={option.value}
                              checked={active}
                              onChange={() =>
                                setConsultationMode(option.value)
                              }
                              className="sr-only"
                            />
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 text-sm font-medium",
                                active &&
                                  "text-emerald-800 dark:text-emerald-200",
                              )}
                            >
                              <Icon
                                aria-hidden="true"
                                className="size-4"
                              />
                              {option.label}
                            </span>
                            <span className="text-[11px] leading-snug text-muted-foreground">
                              {option.hint}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="mt-5 rounded-xl border border-border/70 bg-background/60 p-3.5">
                    <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Selected slot
                    </p>
                    {selectedSlot ? (
                      <div className="mt-2 space-y-1.5 text-sm">
                        <p className="font-semibold">
                          {formatSlotDate(selectedSlot.date)}
                        </p>
                        <p className="inline-flex items-center gap-1.5 text-muted-foreground">
                          <ClockIcon
                            aria-hidden="true"
                            className="size-3.5"
                          />
                          {formatSlotTime(selectedSlot.startTime)} –{" "}
                          {formatSlotTime(selectedSlot.endTime)}
                        </p>
                        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          {consultationMode === "online" ? (
                            <VideoIcon
                              aria-hidden="true"
                              className="size-3.5 shrink-0"
                            />
                          ) : (
                            <MapPinIcon
                              aria-hidden="true"
                              className="size-3.5 shrink-0"
                            />
                          )}
                          {consultationMode === "online"
                            ? "Secure video consultation"
                            : selectedSlot.clinic}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-1.5 text-sm text-muted-foreground">
                        No time selected. Pick an available slot from the
                        schedule.
                      </p>
                    )}
                  </div>

                  <div className="mt-4">
                    <Label
                      htmlFor="visit-reason"
                      className="text-xs text-muted-foreground"
                    >
                      Reason for visit (optional)
                    </Label>
                    <textarea
                      id="visit-reason"
                      value={reason}
                      onChange={(event) => setReason(event.target.value)}
                      maxLength={500}
                      rows={3}
                      placeholder="Briefly describe your symptoms or reason for the visit"
                      className="mt-1.5 w-full resize-none rounded-lg border border-input bg-background px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                    />
                    <p className="mt-1 text-right text-[11px] text-muted-foreground">
                      {reason.length}/500
                    </p>
                  </div>

                  <Button
                    type="button"
                    onClick={() => void handleReserve()}
                    disabled={
                      !selectedSlot ||
                      isReserving ||
                      slotsState.status !== "success"
                    }
                    className="mt-4 h-11 w-full rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400"
                  >
                    {isReserving ? (
                      <Loader2Icon
                        aria-hidden="true"
                        className="animate-spin"
                      />
                    ) : (
                      <CalendarCheckIcon aria-hidden="true" />
                    )}
                    {isReserving ? "Reserving…" : "Reserve appointment"}
                  </Button>

                  <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
                    <LockIcon
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0"
                    />
                    After reserving, you&apos;ll be redirected to Stripe to pay
                    ${profile.fee} securely. The slot is held for you while you
                    complete payment.
                  </p>
                </>
              )}
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}

function ReservedPanel({
  appointment,
  notice,
  onBookAnother,
}: {
  appointment: PublicAppointment;
  notice: string;
  onBookAnother: () => void;
}) {
  return (
    <div role="status">
      <span className="flex size-10 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
        <CheckCircle2Icon aria-hidden="true" className="size-5" />
      </span>
      <h2 className="mt-3 text-base font-semibold tracking-tight">
        Appointment reserved
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
        {notice}
      </p>

      <dl className="mt-4 space-y-2 rounded-xl border border-border/70 bg-background/60 p-3.5 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Doctor</dt>
          <dd className="text-right font-medium">{appointment.doctorName}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Date</dt>
          <dd className="text-right font-medium">
            {formatSlotDate(appointment.date)}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Time</dt>
          <dd className="text-right font-medium">
            {formatSlotTime(appointment.startTime)} –{" "}
            {formatSlotTime(appointment.endTime)}
          </dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Clinic</dt>
          <dd className="text-right font-medium">{appointment.clinic}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Status</dt>
          <dd className="text-right font-medium capitalize">
            {appointment.status}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-col gap-2">
        <Button asChild className="h-10 w-full">
          <Link href="/dashboard/patient">Go to patient dashboard</Link>
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={onBookAnother}
          className="h-10 w-full"
        >
          Book another time
        </Button>
      </div>
    </div>
  );
}

function DoctorNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <UserXIcon aria-hidden="true" className="size-7" />
      </span>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        Specialist not found
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        This profile may have been removed, suspended, or the link may be
        incorrect. Browse the directory to find another specialist.
      </p>
      <Button asChild className="mt-6 h-10 px-4">
        <Link href="/specialists">
          <ArrowLeftIcon aria-hidden="true" />
          Back to specialists
        </Link>
      </Button>
    </div>
  );
}

function DoctorLoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <CircleAlertIcon aria-hidden="true" className="size-7" />
      </span>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">
        We couldn&apos;t load this specialist
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        Check your connection and try again, or return to the directory to
        browse other doctors.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Button type="button" onClick={onRetry} className="h-10 px-4">
          <RefreshCwIcon aria-hidden="true" />
          Try again
        </Button>
        <Button asChild variant="outline" className="h-10 px-4">
          <Link href="/specialists">
            <ArrowLeftIcon aria-hidden="true" />
            Back to specialists
          </Link>
        </Button>
      </div>
    </div>
  );
}

function DoctorProfileSkeleton() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="border-b border-border/60 bg-gradient-to-b from-emerald-50/70 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
        <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="h-4 w-36 animate-pulse rounded bg-muted" />
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="size-20 shrink-0 animate-pulse rounded-full bg-muted sm:size-24" />
            <div className="flex-1 space-y-3">
              <div className="h-8 w-full max-w-sm animate-pulse rounded bg-muted" />
              <div className="h-4 w-56 animate-pulse rounded bg-muted" />
              <div className="h-4 w-72 animate-pulse rounded bg-muted" />
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <div className="h-64 animate-pulse rounded-2xl border border-border/70 bg-card" />
            <div className="h-80 animate-pulse rounded-2xl border border-border/70 bg-card" />
          </div>
          <div className="h-[30rem] animate-pulse rounded-2xl border border-border/70 bg-card" />
        </div>
      </section>
    </div>
  );
}

function SlotsSkeleton() {
  return (
    <div>
      <span className="sr-only">Loading available slots…</span>
      <div aria-hidden="true" className="space-y-5">
        {[0, 1].map((group) => (
          <div key={group}>
            <div className="h-4 w-32 animate-pulse rounded bg-muted" />
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-16 animate-pulse rounded-xl border border-border/70 bg-muted/40"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
