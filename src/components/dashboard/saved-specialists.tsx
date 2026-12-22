"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  BadgeCheckIcon,
  BookmarkIcon,
  BookmarkXIcon,
  BriefcaseMedicalIcon,
  CircleAlertIcon,
  LanguagesIcon,
  Loader2Icon,
  MapPinIcon,
  RefreshCwIcon,
  SearchIcon,
  WalletIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ApiError, getApiErrorCode } from "@/lib/api-client";
import { buildLoginHref, getInitials, useAuth } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import {
  fetchSavedSpecialists,
  removeDoctorFromWishlist,
  type SavedSpecialist,
} from "@/lib/wishlist";

type LoadStatus = "loading" | "success" | "error";

function formatSavedDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

function describeLoadError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "Your account can't view saved specialists. Sign in with a patient account to continue.";
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "The specialist directory is temporarily unavailable. Please try again in a moment.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't load your saved specialists right now. Please try again.";
}

function describeRemoveError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status === 403) {
      return "You don't have permission to update this saved specialist.";
    }
    if (error.status >= 500) {
      return "The specialist service had a problem removing this bookmark. Please try again.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't remove that specialist right now. Please try again.";
}

type SavedSpecialistCardProps = {
  specialist: SavedSpecialist;
  isRemoving: boolean;
  removalDisabled: boolean;
  onRemove: (specialist: SavedSpecialist) => void;
};

function SavedSpecialistCard({
  specialist,
  isRemoving,
  removalDisabled,
  onRemove,
}: SavedSpecialistCardProps) {
  const { doctor } = specialist;
  const languages =
    doctor.languages.length > 0 ? doctor.languages.join(", ") : "English";
  const profileHref = `/specialists/${doctor.id}`;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs transition-shadow hover:shadow-md">
      <div className="flex items-start gap-3.5">
        <Avatar size="lg" className="size-14">
          {doctor.avatarUrl ? (
            <AvatarImage src={doctor.avatarUrl} alt={doctor.fullName} />
          ) : null}
          <AvatarFallback className="bg-emerald-500/10 text-sm font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
            {getInitials(doctor.fullName)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-base font-semibold tracking-tight">
              <Link
                href={profileHref}
                className="underline-offset-4 transition-colors hover:text-emerald-700 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:hover:text-emerald-300"
              >
                {doctor.fullName}
              </Link>
            </h3>
            {doctor.verified ? (
              <span
                title="Verified doctor"
                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
              >
                <BadgeCheckIcon aria-hidden="true" className="size-3.5" />
                Verified
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                Pending verification
              </span>
            )}
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {doctor.specialization || "Specialist"}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {doctor.department || "General Medicine"}
          </p>
        </div>
      </div>

      {doctor.bio ? (
        <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {doctor.bio}
        </p>
      ) : null}

      <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <MapPinIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <dt className="sr-only">Location</dt>
          <dd className="truncate">{doctor.location || "Location not listed"}</dd>
        </div>
        <div className="flex items-center gap-2">
          <BriefcaseMedicalIcon
            aria-hidden="true"
            className="size-3.5 shrink-0"
          />
          <dt className="sr-only">Experience</dt>
          <dd>
            {doctor.experienceYears}{" "}
            {doctor.experienceYears === 1 ? "year" : "years"} experience
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <WalletIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <dt className="sr-only">Consultation fee</dt>
          <dd>${doctor.fee} consultation</dd>
        </div>
        <div className="flex items-center gap-2">
          <LanguagesIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <dt className="sr-only">Languages</dt>
          <dd className="truncate">{languages}</dd>
        </div>
      </dl>

      <div className="mt-5 flex flex-1 flex-col justify-end">
        <p className="text-[11px] text-muted-foreground">
          Saved {formatSavedDate(specialist.savedAt)}
        </p>
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border/60 pt-4">
          <Link
            href={profileHref}
            className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 underline-offset-4 transition-colors hover:text-emerald-800 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-emerald-400 dark:hover:text-emerald-300"
          >
            View profile
            <ArrowRightIcon aria-hidden="true" className="size-3.5" />
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 rounded-full px-3.5 hover:border-destructive/30 hover:bg-destructive/5 hover:text-destructive"
            disabled={isRemoving || removalDisabled}
            aria-label={`Remove ${doctor.fullName} from saved specialists`}
            onClick={() => onRemove(specialist)}
          >
            {isRemoving ? (
              <Loader2Icon aria-hidden="true" className="animate-spin" />
            ) : (
              <BookmarkXIcon aria-hidden="true" />
            )}
            {isRemoving ? "Removing…" : "Remove"}
          </Button>
        </div>
      </div>
    </article>
  );
}

function SavedSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4 md:grid-cols-2">
      <span role="status" className="sr-only">
        Loading your saved specialists…
      </span>
      {[0, 1, 2, 3].map((item) => (
        <div
          key={item}
          aria-hidden="true"
          className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs"
        >
          <div className="flex items-start gap-3.5">
            <div className="size-14 animate-pulse rounded-full bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-40 animate-pulse rounded bg-muted" />
              <div className="h-3 w-28 animate-pulse rounded bg-muted" />
              <div className="h-3 w-32 animate-pulse rounded bg-muted" />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="h-4 animate-pulse rounded bg-muted" />
            <div className="h-4 animate-pulse rounded bg-muted" />
            <div className="h-4 animate-pulse rounded bg-muted" />
            <div className="h-4 animate-pulse rounded bg-muted" />
          </div>
          <div className="mt-5 flex items-center justify-between border-t border-border/60 pt-4">
            <div className="h-4 w-24 animate-pulse rounded bg-muted" />
            <div className="h-8 w-24 animate-pulse rounded-full bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Saved Specialists tab backed by `GET /api/wishlist` joined with each
 * doctor's public profile (`GET /api/doctors/:id`). Stale bookmarks for
 * removed/suspended doctors are skipped, and bookmarks can be removed inline.
 */
export function SavedSpecialists() {
  const router = useRouter();
  const { clearSession } = useAuth();

  const [specialists, setSpecialists] = useState<SavedSpecialist[]>([]);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchSavedSpecialists(controller.signal)
      .then((items) => {
        if (!active) return;
        setSpecialists(items);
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
              "Please sign in again to view your saved specialists.",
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
  }, [reloadKey, clearSession, router]);

  function resetForReload() {
    setLoadStatus("loading");
    setLoadError(null);
    setSpecialists([]);
  }

  function handleRefresh() {
    if (removingId !== null) return;
    resetForReload();
    setReloadKey((key) => key + 1);
  }

  async function handleRemove(specialist: SavedSpecialist) {
    if (removingId !== null) return;
    const { doctor } = specialist;
    setRemovingId(doctor.id);

    const removeFromList = () => {
      setSpecialists((previous) =>
        previous.filter((item) => item.doctor.id !== doctor.id),
      );
    };

    try {
      await removeDoctorFromWishlist(doctor.id);
      removeFromList();
      toast.success("Removed from saved specialists", {
        description: `${doctor.fullName} is no longer saved.`,
      });
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Session expired", {
          description:
            "Please sign in again to manage your saved specialists.",
        });
        clearSession();
        router.replace(buildLoginHref("/dashboard/patient"));
        return;
      }

      if (
        (error instanceof ApiError && error.status === 404) ||
        getApiErrorCode(error) === "WISHLIST_ITEM_NOT_FOUND"
      ) {
        removeFromList();
        toast.info("Already removed", {
          description: `${doctor.fullName} is no longer in your saved specialists.`,
        });
        return;
      }

      toast.error("Couldn't remove specialist", {
        description: describeRemoveError(error),
      });
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <h2 className="text-lg font-semibold tracking-tight">
            Saved specialists
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Doctors you bookmarked from the specialist directory. Revisit a
            profile to book, or remove bookmarks you no longer need.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {loadStatus === "success" ? (
            <p aria-live="polite" className="text-xs text-muted-foreground">
              {specialists.length === 0
                ? "No saved specialists"
                : `${specialists.length} saved specialist${
                    specialists.length === 1 ? "" : "s"
                  }`}
            </p>
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleRefresh}
            disabled={loadStatus === "loading" || removingId !== null}
            aria-label="Refresh saved specialists"
            title="Refresh saved specialists"
          >
            <RefreshCwIcon
              aria-hidden="true"
              className={cn(loadStatus === "loading" && "animate-spin")}
            />
          </Button>
        </div>
      </div>

      <div className="mt-4">
        {loadStatus === "loading" ? <SavedSkeleton /> : null}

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
              We couldn&apos;t load your saved specialists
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

        {loadStatus === "success" && specialists.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center shadow-xs sm:p-12">
            <span
              aria-hidden="true"
              className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
            >
              <BookmarkIcon className="size-5" />
            </span>
            <h3 className="mt-4 text-lg font-semibold tracking-tight">
              No saved specialists yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
              Bookmark doctors from the specialist directory to keep them here
              for quick access.
            </p>
            <div className="mt-5 flex justify-center">
              <Button asChild className="h-9">
                <Link href="/specialists">
                  <SearchIcon aria-hidden="true" />
                  Find a specialist
                </Link>
              </Button>
            </div>
          </div>
        ) : null}

        {loadStatus === "success" && specialists.length > 0 ? (
          <ul className="grid gap-4 md:grid-cols-2">
            {specialists.map((specialist) => (
              <li key={specialist.doctor.id} className="h-full">
                <SavedSpecialistCard
                  specialist={specialist}
                  isRemoving={removingId === specialist.doctor.id}
                  removalDisabled={removingId !== null}
                  onRemove={(item) => void handleRemove(item)}
                />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
