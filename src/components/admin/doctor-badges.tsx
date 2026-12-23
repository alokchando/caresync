"use client";

import {
  AwardIcon,
  BadgeCheckIcon,
  BanIcon,
  ClockIcon,
  ShieldCheckIcon,
  SparklesIcon,
  StarIcon,
  XCircleIcon,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  DOCTOR_BADGE_LABELS,
  VERIFICATION_STATUS_LABELS,
  type AdminDoctor,
  type DoctorVerificationStatus,
} from "@/lib/admin-doctors";
import { cn } from "@/lib/utils";

const VERIFICATION_STYLES: Record<
  DoctorVerificationStatus,
  { icon: LucideIcon; className: string }
> = {
  pending: {
    icon: ClockIcon,
    className:
      "bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200",
  },
  approved: {
    icon: ShieldCheckIcon,
    className:
      "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  },
  rejected: {
    icon: XCircleIcon,
    className: "bg-destructive/10 text-destructive dark:bg-destructive/20",
  },
};

const DOCTOR_BADGE_STYLES: Record<string, string> = {
  featured:
    "bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200",
  "top-rated":
    "bg-violet-500/15 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300",
  "rising-star":
    "bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
};

const DOCTOR_BADGE_ICONS: Record<
  NonNullable<AdminDoctor["badge"]>,
  LucideIcon
> = {
  featured: StarIcon,
  "top-rated": AwardIcon,
  "rising-star": SparklesIcon,
};

type DoctorStatusBadgesProps = {
  doctor: Pick<
    AdminDoctor,
    "verificationStatus" | "verified" | "badge" | "suspended"
  >;
  className?: string;
};

/**
 * Shared moderation status chips for an admin doctor profile: verification
 * status, public verified check, assigned badge, and suspension state.
 */
export function DoctorStatusBadges({
  doctor,
  className,
}: DoctorStatusBadgesProps) {
  const verification = VERIFICATION_STYLES[doctor.verificationStatus];
  const VerificationIcon = verification.icon;
  const BadgeIcon = doctor.badge ? DOCTOR_BADGE_ICONS[doctor.badge] : null;
  const badgeLabel = doctor.badge
    ? DOCTOR_BADGE_LABELS[doctor.badge]
    : null;

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <Badge
        variant="secondary"
        className={cn(
          "h-6 gap-1 px-2.5 text-[11px] font-medium",
          verification.className,
        )}
      >
        <VerificationIcon aria-hidden="true" />
        {VERIFICATION_STATUS_LABELS[doctor.verificationStatus]}
      </Badge>

      {doctor.verified ? (
        <Badge
          variant="secondary"
          className="h-6 gap-1 bg-teal-500/15 px-2.5 text-[11px] font-medium text-teal-700 dark:bg-teal-400/15 dark:text-teal-300"
        >
          <BadgeCheckIcon aria-hidden="true" />
          Verified
        </Badge>
      ) : null}

      {doctor.badge && BadgeIcon && badgeLabel ? (
        <Badge
          variant="secondary"
          className={cn(
            "h-6 gap-1 px-2.5 text-[11px] font-medium",
            DOCTOR_BADGE_STYLES[doctor.badge],
          )}
        >
          <BadgeIcon aria-hidden="true" />
          {badgeLabel}
        </Badge>
      ) : null}

      {doctor.suspended ? (
        <Badge
          variant="secondary"
          className="h-6 gap-1 bg-destructive/10 px-2.5 text-[11px] font-medium text-destructive dark:bg-destructive/20"
        >
          <BanIcon aria-hidden="true" />
          Suspended
        </Badge>
      ) : null}
    </div>
  );
}
