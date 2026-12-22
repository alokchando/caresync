"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircleIcon,
  ArrowUpDownIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import { SpecialistCard } from "@/components/specialists/specialist-card";
import { useAuth } from "@/lib/auth-client";
import { ApiError } from "@/lib/api-client";
import { buildLoginHref } from "@/lib/auth-shared";
import {
  DEPARTMENTS,
  DOCTOR_SORT_OPTIONS,
  DOCTOR_SORT_VALUES,
  fetchDoctors,
  type DoctorListParams,
  type DoctorSort,
  type DoctorsListMeta,
  type PublicDoctor,
} from "@/lib/doctors";
import { CITY_SUGGESTIONS } from "@/lib/specialists";
import {
  addDoctorToWishlist,
  fetchWishlist,
  removeDoctorFromWishlist,
} from "@/lib/wishlist";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PAGE_SIZE = 4;
const FILTER_DEBOUNCE_MS = 300;

type Filters = {
  q: string;
  department: string;
  city: string;
  minFee: string;
  maxFee: string;
  verified: boolean;
  sort: DoctorSort;
};

type DirectoryStatus = "loading" | "success" | "error" | "invalid";

type DirectoryState = {
  status: DirectoryStatus;
  doctors: PublicDoctor[];
  meta: DoctorsListMeta | null;
};

const EMPTY_FILTERS: Filters = {
  q: "",
  department: "",
  city: "",
  minFee: "",
  maxFee: "",
  verified: false,
  sort: "newest",
};

function parseFee(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return Math.floor(parsed);
}

function getFeeRangeError(filters: Filters): string | null {
  const minFee = parseFee(filters.minFee);
  const maxFee = parseFee(filters.maxFee);
  if (minFee !== undefined && maxFee !== undefined && minFee > maxFee) {
    return "Minimum fee must be less than or equal to maximum fee.";
  }
  return null;
}

function readFiltersFromParams(params: {
  get(key: string): string | null;
}): { filters: Filters; page: number } {
  const rawDepartment = params.get("department")?.trim() ?? "";
  const department = (DEPARTMENTS as readonly string[]).includes(rawDepartment)
    ? rawDepartment
    : "";
  const rawSort = params.get("sort")?.trim() ?? "";
  const sort = (DOCTOR_SORT_VALUES as readonly string[]).includes(rawSort)
    ? (rawSort as DoctorSort)
    : "newest";
  const rawPage = Number.parseInt(params.get("page") ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  return {
    filters: {
      q: params.get("q") ?? "",
      department,
      city: params.get("city") ?? params.get("location") ?? "",
      minFee: params.get("minFee") ?? "",
      maxFee: params.get("maxFee") ?? "",
      verified: params.get("verified") === "true",
      sort,
    },
    page,
  };
}

function buildDoctorQuery(filters: Filters, page: number): DoctorListParams {
  return {
    q: filters.q.trim() || undefined,
    department: filters.department || undefined,
    location: filters.city.trim() || undefined,
    minFee: parseFee(filters.minFee),
    maxFee: parseFee(filters.maxFee),
    verified: filters.verified ? true : undefined,
    sort: filters.sort,
    page,
    limit: PAGE_SIZE,
  };
}

function buildDirectoryHref(filters: Filters, page: number): string {
  const params = new URLSearchParams();

  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.department) params.set("department", filters.department);
  if (filters.city.trim()) params.set("city", filters.city.trim());
  if (filters.minFee.trim()) params.set("minFee", filters.minFee.trim());
  if (filters.maxFee.trim()) params.set("maxFee", filters.maxFee.trim());
  if (filters.verified) params.set("verified", "true");
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `/specialists?${query}` : "/specialists";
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

function hasActiveFilters(filters: Filters): boolean {
  return Boolean(
    filters.q.trim() ||
      filters.department ||
      filters.city.trim() ||
      filters.minFee.trim() ||
      filters.maxFee.trim() ||
      filters.verified ||
      filters.sort !== "newest",
  );
}

export function SpecialistsDirectory() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { status: authStatus } = useAuth();

  const initial = readFiltersFromParams(searchParams);
  const [filters, setFilters] = useState<Filters>(initial.filters);
  const [appliedFilters, setAppliedFilters] = useState<Filters>(
    initial.filters,
  );
  const [page, setPage] = useState(initial.page);
  const [state, setState] = useState<DirectoryState>(() => ({
    status: getFeeRangeError(initial.filters) ? "invalid" : "loading",
    doctors: [],
    meta: null,
  }));
  const [reloadKey, setReloadKey] = useState(0);

  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [pendingWishlistIds, setPendingWishlistIds] = useState<Set<string>>(
    new Set(),
  );
  const resultsTopRef = useRef<HTMLDivElement | null>(null);

  // Debounce text/number inputs and selects, then reset to the first page.
  useEffect(() => {
    if (filters === appliedFilters) return;

    const timer = window.setTimeout(() => {
      const invalid = getFeeRangeError(filters) !== null;
      setAppliedFilters(filters);
      setPage(1);
      setState({
        status: invalid ? "invalid" : "loading",
        doctors: [],
        meta: null,
      });
    }, FILTER_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [appliedFilters, filters]);

  // Fetch one server-paginated page whenever the applied filters/page change.
  useEffect(() => {
    if (getFeeRangeError(appliedFilters)) return;

    const controller = new AbortController();
    let active = true;

    fetchDoctors(buildDoctorQuery(appliedFilters, page), controller.signal)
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

        setState({
          status: "success",
          doctors: response.data,
          meta: response.meta,
        });
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setState({ status: "error", doctors: [], meta: null });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [appliedFilters, page, reloadKey]);

  // Keep the URL shareable without adding a history entry per keystroke.
  useEffect(() => {
    const href = buildDirectoryHref(appliedFilters, page);
    const current = `${window.location.pathname}${window.location.search}`;
    if (href !== current) {
      router.replace(href, { scroll: false });
    }
  }, [appliedFilters, page, router]);

  // Load the signed-in patient's wishlist once the session is hydrated.
  useEffect(() => {
    if (authStatus !== "authenticated") return;

    const controller = new AbortController();
    let active = true;

    fetchWishlist(controller.signal)
      .then((items) => {
        if (!active) return;
        setWishlistIds(new Set(items.map((item) => item.doctorId)));
      })
      .catch(() => {
        // Bookmarks simply start empty; toggling still works and retries via POST.
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [authStatus]);

  function updateFilters(patch: Partial<Filters>) {
    setFilters((previous) => ({ ...previous, ...patch }));
  }

  function applyFiltersNow(nextFilters: Filters) {
    setFilters(nextFilters);
    setAppliedFilters(nextFilters);
    setPage(1);
    setState({
      status: getFeeRangeError(nextFilters) ? "invalid" : "loading",
      doctors: [],
      meta: null,
    });
  }

  function clearFilters() {
    applyFiltersNow(EMPTY_FILTERS);
  }

  function handlePageChange(nextPage: number) {
    const totalPages = state.meta?.totalPages ?? 1;
    if (nextPage === page || nextPage < 1 || nextPage > totalPages) return;

    setState({ status: "loading", doctors: [], meta: null });
    setPage(nextPage);
    resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleRetry() {
    setState({ status: "loading", doctors: [], meta: null });
    setReloadKey((key) => key + 1);
  }

  async function handleToggleWishlist(doctor: PublicDoctor) {
    if (pendingWishlistIds.has(doctor.id)) return;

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
        description: "Taking you to login so you can bookmark this specialist.",
      });
      router.push(buildLoginHref(buildDirectoryHref(appliedFilters, page)));
      return;
    }

    const isBookmarked = wishlistIds.has(doctor.id);
    setPendingWishlistIds((previous) => new Set(previous).add(doctor.id));

    try {
      if (isBookmarked) {
        await removeDoctorFromWishlist(doctor.id);
        setWishlistIds((previous) => {
          const next = new Set(previous);
          next.delete(doctor.id);
          return next;
        });
        toast.success("Removed from wishlist", {
          description: `${doctor.fullName} is no longer saved.`,
        });
      } else {
        await addDoctorToWishlist(doctor.id);
        setWishlistIds((previous) => new Set(previous).add(doctor.id));
        toast.success("Saved to wishlist", {
          description: `${doctor.fullName} has been bookmarked.`,
        });
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Session expired", {
          description: "Please sign in again to manage your wishlist.",
        });
        router.push(buildLoginHref(buildDirectoryHref(appliedFilters, page)));
      } else if (error instanceof ApiError && error.status === 404 && isBookmarked) {
        setWishlistIds((previous) => {
          const next = new Set(previous);
          next.delete(doctor.id);
          return next;
        });
      } else {
        toast.error("Couldn't update wishlist", {
          description: "Please check your connection and try again.",
        });
      }
    } finally {
      setPendingWishlistIds((previous) => {
        const next = new Set(previous);
        next.delete(doctor.id);
        return next;
      });
    }
  }

  const feeRangeError = getFeeRangeError(filters);
  const activeFilters = hasActiveFilters(appliedFilters);
  const activeChipCount = [
    appliedFilters.q.trim(),
    appliedFilters.department,
    appliedFilters.city.trim(),
    appliedFilters.minFee.trim(),
    appliedFilters.maxFee.trim(),
    appliedFilters.verified ? "verified" : "",
  ].filter(Boolean).length;

  const meta = state.meta;
  const firstResult =
    meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const lastResult =
    meta && meta.total > 0 ? Math.min(meta.page * meta.limit, meta.total) : 0;

  return (
    <div className="flex flex-1 flex-col">
      <section className="border-b border-border/60 bg-gradient-to-b from-emerald-50/70 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
            Specialist directory
          </p>
          <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Find the right specialist for your care
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Filter verified doctors by department, consultation fee, and city.
            Compare experience and qualifications, then save the specialists
            you want to revisit.
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start">
          <aside className="lg:sticky lg:top-24">
            <form
              aria-label="Filter specialists"
              onSubmit={(event) => event.preventDefault()}
              className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="inline-flex items-center gap-2 text-sm font-semibold">
                  <SlidersHorizontalIcon
                    aria-hidden="true"
                    className="size-4 text-emerald-600 dark:text-emerald-400"
                  />
                  Filters
                  {activeChipCount > 0 ? (
                    <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-500/10 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                      {activeChipCount}
                    </span>
                  ) : null}
                </h2>
                {activeFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    Clear all
                  </button>
                ) : null}
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <Label
                    htmlFor="filter-search"
                    className="text-xs text-muted-foreground"
                  >
                    Search
                  </Label>
                  <div className="relative mt-1.5">
                    <SearchIcon
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id="filter-search"
                      type="search"
                      value={filters.q}
                      onChange={(event) =>
                        updateFilters({ q: event.target.value })
                      }
                      placeholder="Name, specialty, or condition"
                      className="h-9 pl-9"
                    />
                  </div>
                </div>

                <div>
                  <Label
                    htmlFor="filter-department"
                    className="text-xs text-muted-foreground"
                  >
                    Department
                  </Label>
                  <div className="relative mt-1.5">
                    <select
                      id="filter-department"
                      value={filters.department}
                      onChange={(event) =>
                        updateFilters({ department: event.target.value })
                      }
                      className="h-9 w-full appearance-none rounded-lg border border-input bg-background px-2.5 pr-8 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                    >
                      <option value="">All departments</option>
                      {DEPARTMENTS.map((department) => (
                        <option key={department} value={department}>
                          {department}
                        </option>
                      ))}
                    </select>
                    <ChevronDownIcon
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                  </div>
                </div>

                <div>
                  <Label
                    htmlFor="filter-city"
                    className="text-xs text-muted-foreground"
                  >
                    City or location
                  </Label>
                  <div className="relative mt-1.5">
                    <Input
                      id="filter-city"
                      type="text"
                      list="specialists-city-options"
                      value={filters.city}
                      onChange={(event) =>
                        updateFilters({ city: event.target.value })
                      }
                      placeholder="e.g. Dhaka"
                      autoComplete="off"
                      className="h-9"
                    />
                    <datalist id="specialists-city-options">
                      {CITY_SUGGESTIONS.map((city) => (
                        <option key={city} value={city} />
                      ))}
                    </datalist>
                  </div>
                </div>

                <div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label
                        htmlFor="filter-min-fee"
                        className="text-xs text-muted-foreground"
                      >
                        Min fee ($)
                      </Label>
                      <Input
                        id="filter-min-fee"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        value={filters.minFee}
                        onChange={(event) =>
                          updateFilters({ minFee: event.target.value })
                        }
                        placeholder="0"
                        className="mt-1.5 h-9"
                      />
                    </div>
                    <div>
                      <Label
                        htmlFor="filter-max-fee"
                        className="text-xs text-muted-foreground"
                      >
                        Max fee ($)
                      </Label>
                      <Input
                        id="filter-max-fee"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1}
                        value={filters.maxFee}
                        onChange={(event) =>
                          updateFilters({ maxFee: event.target.value })
                        }
                        placeholder="200"
                        className="mt-1.5 h-9"
                      />
                    </div>
                  </div>
                  {feeRangeError ? (
                    <p
                      role="alert"
                      className="mt-2 text-xs leading-relaxed text-destructive"
                    >
                      {feeRangeError}
                    </p>
                  ) : null}
                </div>

                <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-border/70 bg-background/60 px-3 py-2.5 text-sm">
                  <input
                    type="checkbox"
                    checked={filters.verified}
                    onChange={(event) =>
                      updateFilters({ verified: event.target.checked })
                    }
                    className="size-4 rounded border-input accent-emerald-600"
                  />
                  <span>Verified doctors only</span>
                </label>
              </div>
            </form>
          </aside>

          <div ref={resultsTopRef} className="min-w-0 scroll-mt-24">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p
                aria-live="polite"
                className="text-sm text-muted-foreground"
              >
                {state.status === "loading"
                  ? "Loading doctors…"
                  : state.status === "error"
                    ? "Unable to load doctors"
                    : state.status === "invalid"
                      ? "Check your fee range"
                      : meta && meta.total > 0
                        ? `Showing ${firstResult}–${lastResult} of ${meta.total} ${
                            meta.total === 1 ? "doctor" : "doctors"
                          }`
                        : "No doctors found"}
              </p>

              <div className="flex items-center gap-2">
                <ArrowUpDownIcon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
                <label htmlFor="sort-doctors" className="sr-only">
                  Sort doctors
                </label>
                <div className="relative">
                  <select
                    id="sort-doctors"
                    value={filters.sort}
                    onChange={(event) =>
                      updateFilters({ sort: event.target.value as DoctorSort })
                    }
                    className="h-9 w-full min-w-44 appearance-none rounded-lg border border-input bg-background px-2.5 pr-8 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                  >
                    {DOCTOR_SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDownIcon
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                  />
                </div>
              </div>
            </div>

            {activeFilters ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {appliedFilters.q.trim() ? (
                  <FilterChip
                    label={`Search: "${appliedFilters.q.trim()}"`}
                    onRemove={() =>
                      applyFiltersNow({ ...appliedFilters, q: "" })
                    }
                  />
                ) : null}
                {appliedFilters.department ? (
                  <FilterChip
                    label={appliedFilters.department}
                    onRemove={() =>
                      applyFiltersNow({ ...appliedFilters, department: "" })
                    }
                  />
                ) : null}
                {appliedFilters.city.trim() ? (
                  <FilterChip
                    label={`Location: ${appliedFilters.city.trim()}`}
                    onRemove={() =>
                      applyFiltersNow({ ...appliedFilters, city: "" })
                    }
                  />
                ) : null}
                {appliedFilters.minFee.trim() ? (
                  <FilterChip
                    label={`Min $${appliedFilters.minFee.trim()}`}
                    onRemove={() =>
                      applyFiltersNow({ ...appliedFilters, minFee: "" })
                    }
                  />
                ) : null}
                {appliedFilters.maxFee.trim() ? (
                  <FilterChip
                    label={`Max $${appliedFilters.maxFee.trim()}`}
                    onRemove={() =>
                      applyFiltersNow({ ...appliedFilters, maxFee: "" })
                    }
                  />
                ) : null}
                {appliedFilters.verified ? (
                  <FilterChip
                    label="Verified only"
                    onRemove={() =>
                      applyFiltersNow({ ...appliedFilters, verified: false })
                    }
                  />
                ) : null}
              </div>
            ) : null}

            <div className="mt-5">
              {state.status === "loading" ? <DirectorySkeleton /> : null}

              {state.status === "error" ? (
                <div
                  role="alert"
                  className="flex flex-col items-start gap-4 rounded-2xl border border-border/70 bg-card p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold">
                      We couldn&apos;t load the doctor directory right now.
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Check your connection and try again, or adjust your
                      filters.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 px-4"
                    onClick={handleRetry}
                  >
                    <RefreshCwIcon aria-hidden="true" />
                    Try again
                  </Button>
                </div>
              ) : null}

              {state.status === "invalid" ? (
                <div className="flex flex-col items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-6">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                    <AlertCircleIcon aria-hidden="true" className="size-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">
                      Minimum fee must be less than or equal to maximum fee.
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Adjust the fee range in the filters to see matching
                      specialists.
                    </p>
                  </div>
                </div>
              ) : null}

              {state.status === "success" && state.doctors.length === 0 ? (
                <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold">No doctors found</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Try a different department, city, or fee range, or clear
                      your filters to see every specialist.
                    </p>
                  </div>
                  {activeFilters ? (
                    <Button
                      type="button"
                      variant="outline"
                      className="h-10 px-4"
                      onClick={clearFilters}
                    >
                      <RotateCcwIcon aria-hidden="true" />
                      Clear filters
                    </Button>
                  ) : null}
                </div>
              ) : null}

              {state.status === "success" && state.doctors.length > 0 ? (
                <ul className="grid gap-4 xl:grid-cols-2">
                  {state.doctors.map((doctor) => (
                    <li key={doctor.id}>
                      <SpecialistCard
                        doctor={doctor}
                        isBookmarked={
                          authStatus === "authenticated" &&
                          wishlistIds.has(doctor.id)
                        }
                        isBookmarkPending={pendingWishlistIds.has(doctor.id)}
                        onToggleWishlist={handleToggleWishlist}
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>

            {state.status === "success" && meta && meta.totalPages > 1 ? (
              <nav
                aria-label="Doctor directory pagination"
                className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-border/60 pt-6 sm:flex-row"
              >
                <p className="text-xs text-muted-foreground">
                  Page {meta.page} of {meta.totalPages}
                </p>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!meta.hasPreviousPage}
                    onClick={() => handlePageChange(meta.page - 1)}
                    className="h-9 px-3"
                  >
                    <ChevronLeftIcon aria-hidden="true" />
                    Previous
                  </Button>

                  {getPageNumbers(meta.page, meta.totalPages).map(
                    (pageNumber, index) =>
                      pageNumber === "ellipsis" ? (
                        <span
                          key={`ellipsis-${index}`}
                          aria-hidden="true"
                          className="px-1.5 text-sm text-muted-foreground"
                        >
                          …
                        </span>
                      ) : (
                        <Button
                          key={pageNumber}
                          type="button"
                          variant={
                            pageNumber === meta.page ? "default" : "outline"
                          }
                          size="icon-sm"
                          aria-label={`Go to page ${pageNumber}`}
                          aria-current={
                            pageNumber === meta.page ? "page" : undefined
                          }
                          onClick={() => handlePageChange(pageNumber)}
                          className="size-9"
                        >
                          {pageNumber}
                        </Button>
                      ),
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!meta.hasNextPage}
                    onClick={() => handlePageChange(meta.page + 1)}
                    className="h-9 px-3"
                  >
                    Next
                    <ChevronRightIcon aria-hidden="true" />
                  </Button>
                </div>
              </nav>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}

function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onRemove}
      className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background/70 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-emerald-600/30 hover:bg-emerald-500/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {label}
      <XIcon aria-hidden="true" className="size-3.5" />
      <span className="sr-only">Remove filter</span>
    </button>
  );
}

function DirectorySkeleton() {
  return (
    <div>
      <span className="sr-only">Loading doctors…</span>
      <ul aria-hidden="true" className="grid gap-4 xl:grid-cols-2">
        {[0, 1, 2, 3].map((item) => (
          <li
            key={item}
            className="animate-pulse rounded-2xl border border-border/70 bg-card p-5"
          >
            <div className="flex items-start gap-3.5">
              <div className="size-14 shrink-0 rounded-full bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-2/3 rounded bg-muted" />
                <div className="h-3 w-1/2 rounded bg-muted" />
                <div className="h-3 w-1/3 rounded bg-muted" />
              </div>
            </div>
            <div className="mt-5 space-y-2.5">
              <div className="h-3 w-full rounded bg-muted" />
              <div className="h-3 w-5/6 rounded bg-muted" />
              <div className="h-3 w-2/3 rounded bg-muted" />
            </div>
            <div className="mt-5 h-9 rounded-xl bg-muted" />
          </li>
        ))}
      </ul>
    </div>
  );
}
