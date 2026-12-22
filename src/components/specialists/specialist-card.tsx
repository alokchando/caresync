import Link from "next/link";
import {
  ArrowRightIcon,
  BadgeCheckIcon,
  BookmarkCheckIcon,
  BookmarkPlusIcon,
  BriefcaseMedicalIcon,
  LanguagesIcon,
  Loader2Icon,
  MapPinIcon,
  WalletIcon,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/auth-shared";
import type { DoctorBadge, PublicDoctor } from "@/lib/doctors";
import { cn } from "@/lib/utils";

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

type SpecialistCardProps = {
  doctor: PublicDoctor;
  isBookmarked: boolean;
  isBookmarkPending: boolean;
  onToggleWishlist: (doctor: PublicDoctor) => void;
};

export function SpecialistCard({
  doctor,
  isBookmarked,
  isBookmarkPending,
  onToggleWishlist,
}: SpecialistCardProps) {
  const badge = doctor.badge;
  const languages =
    doctor.languages.length > 0 ? doctor.languages.join(", ") : "English";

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
            <h2 className="text-base font-semibold tracking-tight">
              <Link
                href={`/specialists/${doctor.id}`}
                className="underline-offset-4 transition-colors hover:text-emerald-700 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:hover:text-emerald-300"
              >
                {doctor.fullName}
              </Link>
            </h2>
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
            {doctor.specialization}
          </p>
          <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {doctor.department}
          </p>
        </div>

        {badge ? (
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold",
              BADGE_STYLES[badge],
            )}
          >
            {BADGE_LABELS[badge]}
          </span>
        ) : null}
      </div>

      {doctor.bio ? (
        <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {doctor.bio}
        </p>
      ) : null}

      {doctor.qualifications.length > 0 ? (
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">Qualifications:</span>{" "}
          {doctor.qualifications.join(" · ")}
        </p>
      ) : null}

      <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <MapPinIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <dt className="sr-only">Location</dt>
          <dd className="truncate">{doctor.location}</dd>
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

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/60 pt-4">
        <Link
          href={`/specialists/${doctor.id}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 underline-offset-4 transition-colors hover:text-emerald-800 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-emerald-400 dark:hover:text-emerald-300"
        >
          View profile
          <ArrowRightIcon aria-hidden="true" className="size-3.5" />
        </Link>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-pressed={isBookmarked}
          aria-label={
            isBookmarked
              ? `Remove ${doctor.fullName} from wishlist`
              : `Save ${doctor.fullName} to wishlist`
          }
          disabled={isBookmarkPending}
          onClick={() => onToggleWishlist(doctor)}
          className={cn(
            "h-9 rounded-full px-3.5",
            isBookmarked &&
              "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300 dark:hover:bg-emerald-400/15",
          )}
        >
          {isBookmarkPending ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : isBookmarked ? (
            <BookmarkCheckIcon aria-hidden="true" />
          ) : (
            <BookmarkPlusIcon aria-hidden="true" />
          )}
          {isBookmarked ? "Saved" : "Save"}
        </Button>
      </div>
    </article>
  );
}
