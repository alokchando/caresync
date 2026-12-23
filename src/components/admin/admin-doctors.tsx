"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  BanIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  DollarSignIcon,
  GraduationCapIcon,
  LanguagesIcon,
  MapPinIcon,
  RefreshCwIcon,
  SearchIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import { DoctorStatusBadges } from "@/components/admin/doctor-badges";
import { DoctorModerationSheet } from "@/components/admin/doctor-moderation-sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DOCTOR_SORT_OPTIONS,
  VERIFICATION_STATUS_LABELS,
  fetchAdminDoctors,
  type AdminDoctor,
  type AdminDoctorListMeta,
  type DoctorSort,
  type DoctorVerificationStatus,
} from "@/lib/admin-doctors";
import { ApiError } from "@/lib/api-client";
import { buildLoginHref, getInitials, useAuth } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 8;
const ADMIN_DOCTORS_PATH = "/dashboard/admin/doctors";

type LoadStatus = "loading" | "success" | "error";
type StatusFilter = DoctorVerificationStatus | "all";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: VERIFICATION_STATUS_LABELS.pending },
  { value: "approved", label: VERIFICATION_STATUS_LABELS.approved },
  { value: "rejected", label: VERIFICATION_STATUS_LABELS.rejected },
];

function formatFee(fee: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(fee);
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
      return "Your account can't manage doctor profiles. Sign in with an admin account to continue.";
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "The doctor directory service is temporarily unavailable. Please try again in a moment.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't load doctor profiles right now. Please try again.";
}

type DoctorCardProps = {
  doctor: AdminDoctor;
  onOpen: (doctor: AdminDoctor) => void;
};

function DoctorCard({ doctor, onOpen }: DoctorCardProps) {
  const previewQualifications = doctor.qualifications.slice(0, 2);
  const extraQualifications =
    doctor.qualifications.length - previewQualifications.length;
  const languagesLabel =
    doctor.languages.length > 0 ? doctor.languages.join(", ") : "Not listed";
  const moderationHint = doctor.suspended
    ? "Suspended profiles are hidden from the public directory until reactivated."
    : doctor.verificationStatus === "rejected"
      ? "Rejected profiles can be approved again once the doctor updates their credentials."
      : doctor.verificationStatus === "pending"
        ? "Review the submitted credentials and approve or reject this profile."
        : doctor.verified
          ? "Approved and verified. Adjust the profile badge or suspend if needed."
          : "Approve the profile to restore the public verified check.";

  return (
    <article className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs transition-colors hover:border-emerald-500/35 dark:hover:border-emerald-400/25 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3.5">
          <Avatar size="lg">
            {doctor.avatarUrl ? (
              <AvatarImage src={doctor.avatarUrl} alt="" />
            ) : null}
            <AvatarFallback className="bg-emerald-500/10 text-sm font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
              {getInitials(doctor.fullName)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h2 className="text-base font-semibold tracking-tight break-words">
                {doctor.fullName}
              </h2>
              <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                Ref #{doctor.id.slice(-6).toUpperCase()}
              </span>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <StethoscopeIcon
                aria-hidden="true"
                className="size-3.5 shrink-0"
              />
              <span className="break-words">
                {[doctor.specialization, doctor.department]
                  .filter(Boolean)
                  .join(" · ") || "Specialty not provided"}
              </span>
            </p>
            {doctor.location ? (
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPinIcon aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="break-words">{doctor.location}</span>
              </p>
            ) : null}
          </div>
        </div>

        <DoctorStatusBadges
          doctor={doctor}
          className="w-fit sm:max-w-56 sm:justify-end"
        />
      </div>

      <div className="mt-4 rounded-xl border border-border/60 bg-muted/30 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            <GraduationCapIcon aria-hidden="true" className="size-3.5" />
            Credentials
          </h3>
          <span className="text-[11px] text-muted-foreground">
            {doctor.qualifications.length} listed
          </span>
        </div>
        {previewQualifications.length > 0 ? (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {previewQualifications.map((qualification, index) => (
              <li
                key={`${qualification}-${index}`}
                className="max-w-full rounded-lg border border-border/60 bg-background/70 px-2 py-1 text-xs font-medium break-words"
              >
                {qualification}
              </li>
            ))}
            {extraQualifications > 0 ? (
              <li className="rounded-lg bg-emerald-500/10 px-2 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                +{extraQualifications} more
              </li>
            ) : null}
          </ul>
        ) : (
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            No qualifications listed on this profile.
          </p>
        )}
      </div>

      <dl className="mt-4 grid gap-3 rounded-xl border border-border/60 bg-muted/30 p-4 sm:grid-cols-2">
        <div className="flex items-start gap-2.5">
          <DollarSignIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
          />
          <div>
            <dt className="text-xs text-muted-foreground">Consultation fee</dt>
            <dd className="mt-0.5 text-sm font-medium">
              {formatFee(doctor.fee)}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <GraduationCapIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
          />
          <div>
            <dt className="text-xs text-muted-foreground">Experience</dt>
            <dd className="mt-0.5 text-sm font-medium">
              {doctor.experienceYears} year
              {doctor.experienceYears === 1 ? "" : "s"}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2.5 sm:col-span-2">
          <LanguagesIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
          />
          <div>
            <dt className="text-xs text-muted-foreground">Languages</dt>
            <dd className="mt-0.5 text-sm font-medium break-words">
              {languagesLabel}
            </dd>
          </div>
        </div>
      </dl>

      {doctor.verificationStatus === "rejected" && doctor.rejectionReason ? (
        <div className="mt-3 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-xs leading-relaxed text-destructive">
          <span className="font-medium">Rejection reason:</span>{" "}
          <span className="break-words whitespace-pre-line">
            {doctor.rejectionReason}
          </span>
        </div>
      ) : null}

      {doctor.suspended && doctor.suspensionReason ? (
        <div className="mt-3 rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-xs leading-relaxed text-destructive">
          <span className="font-medium">Suspension reason:</span>{" "}
          <span className="break-words whitespace-pre-line">
            {doctor.suspensionReason}
          </span>
        </div>
      ) : null}

      <div className="mt-5 flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted-foreground">
          {moderationHint}
        </p>
        <Button
          type="button"
          size="sm"
          className="h-9 w-full shrink-0 sm:w-auto"
          onClick={() => onOpen(doctor)}
        >
          <ShieldCheckIcon aria-hidden="true" />
          Review profile
        </Button>
      </div>
    </article>
  );
}

function ListSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading doctor profiles"
      className="space-y-4"
    >
      <span role="status" className="sr-only">
        Loading doctor profiles…
      </span>
      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1, 2, 3].map((item) => (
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
              <div className="h-6 w-24 animate-pulse rounded-full bg-muted" />
            </div>
            <div className="mt-5 h-16 animate-pulse rounded-xl bg-muted/60" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="h-12 animate-pulse rounded-xl bg-muted/60" />
              <div className="h-12 animate-pulse rounded-xl bg-muted/60" />
            </div>
            <div className="mt-5 h-9 w-32 animate-pulse rounded-lg bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Admin doctor moderation directory backed by `GET /api/admin/doctors`.
 * Lists every profile including pending, rejected, and suspended doctors with
 * status filters, search, sorting, and server-side pagination. Opening a
 * doctor mounts `DoctorModerationSheet` for credential review and moderation.
 */
export function AdminDoctors() {
  const router = useRouter();
  const { user, clearSession } = useAuth();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [suspendedOnly, setSuspendedOnly] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<DoctorSort>("newest");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [doctors, setDoctors] = useState<AdminDoctor[]>([]);
  const [meta, setMeta] = useState<AdminDoctorListMeta | null>(null);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedDoctor, setSelectedDoctor] = useState<AdminDoctor | null>(
    null,
  );

  useEffect(() => {
    const nextQuery = searchInput.trim();
    if (nextQuery === query) return;

    const timer = window.setTimeout(() => {
      setQuery(nextQuery);
      setPage(1);
      setLoadStatus("loading");
      setLoadError(null);
      setDoctors([]);
      setMeta(null);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput, query]);

  useEffect(() => {
    if (!user?.id) return;
    const controller = new AbortController();
    let active = true;

    fetchAdminDoctors(
      {
        status: statusFilter === "all" ? undefined : statusFilter,
        suspended: suspendedOnly ? true : undefined,
        q: query || undefined,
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

        setDoctors(response.data);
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
            description: "Please sign in again to manage doctor profiles.",
          });
          clearSession();
          router.replace(buildLoginHref(ADMIN_DOCTORS_PATH));
          return;
        }

        setLoadError(describeLoadError(error));
        setLoadStatus("error");
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [
    user?.id,
    statusFilter,
    suspendedOnly,
    query,
    sort,
    page,
    reloadKey,
    clearSession,
    router,
  ]);

  function resetForReload() {
    setLoadStatus("loading");
    setLoadError(null);
    setDoctors([]);
    setMeta(null);
  }

  function refreshList(nextPage?: number) {
    if (typeof nextPage === "number") setPage(nextPage);
    resetForReload();
    setReloadKey((key) => key + 1);
  }

  function handleStatusFilterChange(next: StatusFilter) {
    if (next === statusFilter) return;
    setStatusFilter(next);
    setPage(1);
    resetForReload();
  }

  function handleSuspendedToggle() {
    setSuspendedOnly((previous) => !previous);
    setPage(1);
    resetForReload();
  }

  function handleSortChange(next: DoctorSort) {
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

  function handleClearFilters() {
    const hadCommittedFilters =
      statusFilter !== "all" || suspendedOnly || query !== "";
    setStatusFilter("all");
    setSuspendedOnly(false);
    setSearchInput("");
    setQuery("");
    setPage(1);
    resetForReload();
    if (!hadCommittedFilters) {
      setReloadKey((key) => key + 1);
    }
  }

  function handleUpdated(updated: AdminDoctor) {
    setSelectedDoctor(updated);

    const filterMismatch =
      (statusFilter !== "all" &&
        updated.verificationStatus !== statusFilter) ||
      (suspendedOnly && !updated.suspended);

    if (filterMismatch) {
      // The doctor no longer matches the active filters; reload the list
      // behind the sheet so pagination and totals stay accurate.
      refreshList();
      return;
    }

    setDoctors((previous) =>
      previous.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  function handleStale() {
    setSelectedDoctor(null);
    refreshList();
  }

  const hasActiveFilters =
    statusFilter !== "all" || suspendedOnly || query !== "";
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
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:bg-emerald-400/10 dark:text-emerald-300">
              <StethoscopeIcon aria-hidden="true" className="size-3.5" />
              Admin moderation
            </span>
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Doctor management
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Inspect doctor credentials, approve or reject profiles, manage
              verified badges and suspensions, and update the role of each
              linked account.
            </p>
          </div>

          <Button asChild variant="outline" className="h-9 w-fit shrink-0">
            <Link href="/dashboard/admin">
              <ArrowLeftIcon aria-hidden="true" />
              Dashboard
            </Link>
          </Button>
        </header>

        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-xs">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="group"
              aria-label="Filter doctor profiles"
              className="flex flex-wrap items-center gap-1.5"
            >
              {STATUS_FILTERS.map((filter) => {
                const active = filter.value === statusFilter;
                return (
                  <button
                    key={filter.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleStatusFilterChange(filter.value)}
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

              <span
                aria-hidden="true"
                className="mx-1 hidden h-4 w-px bg-border sm:inline-block"
              />

              <button
                type="button"
                aria-pressed={suspendedOnly}
                onClick={handleSuspendedToggle}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
                  suspendedOnly
                    ? "bg-destructive text-white"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <BanIcon aria-hidden="true" className="size-3.5" />
                Suspended only
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="doctor-sort" className="sr-only">
                Sort doctor profiles
              </label>
              <select
                id="doctor-sort"
                value={sort}
                onChange={(event) =>
                  handleSortChange(event.target.value as DoctorSort)
                }
                className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              >
                {DOCTOR_SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              {loadStatus === "success" && meta ? (
                <p aria-live="polite" className="text-xs text-muted-foreground">
                  {meta.total === 0
                    ? "No doctors"
                    : `${meta.total} doctor${meta.total === 1 ? "" : "s"}`}
                </p>
              ) : null}

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={handleRefresh}
                disabled={loadStatus === "loading"}
                aria-label="Refresh doctor list"
                title="Refresh doctor list"
              >
                <RefreshCwIcon
                  aria-hidden="true"
                  className={cn(loadStatus === "loading" && "animate-spin")}
                />
              </Button>
            </div>
          </div>

          <div className="relative">
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <label htmlFor="doctor-search" className="sr-only">
              Search doctor profiles
            </label>
            <Input
              id="doctor-search"
              type="text"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              maxLength={100}
              placeholder="Search by name, specialization, department, or location…"
              className="h-9 pr-8 pl-8"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                aria-label="Clear search"
                title="Clear search"
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <XIcon aria-hidden="true" className="size-3.5" />
              </button>
            ) : null}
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
                We couldn&apos;t load doctor profiles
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

          {loadStatus === "success" && doctors.length === 0 && meta ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center shadow-xs sm:p-12">
              <span
                aria-hidden="true"
                className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
              >
                <StethoscopeIcon className="size-5" />
              </span>
              <h2 className="mt-4 text-lg font-semibold tracking-tight">
                {hasActiveFilters
                  ? "No doctors match these filters"
                  : "No doctor profiles yet"}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
                {hasActiveFilters
                  ? statusFilter !== "all" && !suspendedOnly && !query
                    ? `There are no ${activeFilterLabel.toLowerCase()} doctor profiles right now.`
                    : "Try a different search, status, or suspension filter to see more profiles."
                  : "When operators create their doctor profiles, they'll appear here for credential review and verification."}
              </p>
              <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
                {hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="h-9"
                    onClick={handleClearFilters}
                  >
                    Clear filters
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant={hasActiveFilters ? "ghost" : "outline"}
                  className="h-9"
                  onClick={handleRefresh}
                >
                  <RefreshCwIcon aria-hidden="true" />
                  Refresh list
                </Button>
              </div>
            </div>
          ) : null}

          {loadStatus === "success" && doctors.length > 0 ? (
            <>
              <div className="grid gap-4 lg:grid-cols-2">
                {doctors.map((doctor) => (
                  <DoctorCard
                    key={doctor.id}
                    doctor={doctor}
                    onOpen={setSelectedDoctor}
                  />
                ))}
              </div>

              {meta ? (
                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    Showing {firstOnPage}–{lastOnPage} of {meta.total} doctor
                    {meta.total === 1 ? "" : "s"}
                  </p>

                  {meta.totalPages > 1 ? (
                    <nav
                      aria-label="Doctor list pagination"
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

      {selectedDoctor ? (
        <DoctorModerationSheet
          key={selectedDoctor.id}
          doctor={selectedDoctor}
          onClose={() => setSelectedDoctor(null)}
          onUpdated={handleUpdated}
          onStale={handleStale}
        />
      ) : null}
    </div>
  );
}
