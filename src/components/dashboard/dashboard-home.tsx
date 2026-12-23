"use client";

import Link from "next/link";
import {
  ActivityIcon,
  ArrowRightIcon,
  BarChart3Icon,
  CalendarCheckIcon,
  CalendarDaysIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  HeartPulseIcon,
  HomeIcon,
  StethoscopeIcon,
  type LucideIcon,
} from "lucide-react";

import { RoleBadge } from "@/components/layout/role-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  getInitials,
  getRoleLabel,
  useAuth,
  type UserRole,
} from "@/lib/auth-client";
import { cn } from "@/lib/utils";

type DashboardHighlight = {
  icon: LucideIcon;
  title: string;
  description: string;
  href?: string;
};

type DashboardRoleContent = {
  eyebrow: string;
  headline: string;
  summary: string;
  iconWrapClass: string;
  highlights: DashboardHighlight[];
};

const ROLE_CONTENT: Record<UserRole, DashboardRoleContent> = {
  user: {
    eyebrow: "Patient workspace",
    headline: "Your care, in one place",
    summary:
      "Book visits, keep track of upcoming appointments, and manage your care from one calm workspace.",
    iconWrapClass:
      "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
    highlights: [
      {
        icon: CalendarCheckIcon,
        title: "Appointments",
        description:
          "Review upcoming visits, reschedule when plans change, and check in before you arrive.",
        href: "/dashboard/patient/appointments",
      },
      {
        icon: StethoscopeIcon,
        title: "Find specialists",
        description:
          "Search by specialty, clinic, or department to find the right clinician for your needs.",
        href: "/specialists",
      },
      {
        icon: HeartPulseIcon,
        title: "Your care history",
        description:
          "Keep visit summaries, care notes, and follow-up steps organized and easy to find.",
      },
    ],
  },
  operator: {
    eyebrow: "Operator workspace",
    headline: "Coordinate care without the chaos",
    summary:
      "Keep schedules moving, support patients, and give every clinic a smooth day.",
    iconWrapClass:
      "bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
    highlights: [
      {
        icon: CalendarDaysIcon,
        title: "Consultation slots",
        description:
          "Create, edit, and remove open slots with fees, consultation modes, and overlap protection.",
        href: "/dashboard/operator/slots",
      },
      {
        icon: BarChart3Icon,
        title: "Practice analytics",
        description:
          "Track paid revenue, monthly appointment volume, visit completion, and your patient rating.",
        href: "/dashboard/operator/analytics",
      },
      {
        icon: ClipboardCheckIcon,
        title: "Patient queue",
        description:
          "Open patient charts, review symptoms and history, progress consultation status, and issue digital prescriptions.",
        href: "/dashboard/operator/patients",
      },
    ],
  },
  admin: {
    eyebrow: "Admin workspace",
    headline: "Run your clinic with confidence",
    summary:
      "Oversee users, monitor clinic performance, and keep CareSync secure for everyone.",
    iconWrapClass: "bg-primary/10 text-primary",
    highlights: [
      {
        icon: BarChart3Icon,
        title: "Platform overview",
        description:
          "Monitor revenue, accounts, booking activity, top specialties, and platform-wide outcomes.",
        href: "/dashboard/admin",
      },
      {
        icon: StethoscopeIcon,
        title: "Doctor moderation",
        description:
          "Inspect credentials, approve or reject doctor profiles, assign badges, suspend access, and update linked account roles.",
        href: "/dashboard/admin/doctors",
      },
      {
        icon: ActivityIcon,
        title: "Transaction audit",
        description:
          "Filter and review every payment across CareSync, search by booking reference or visit dates, and download paid invoices.",
        href: "/dashboard/admin",
      },
    ],
  },
};

/**
 * Role-specific welcome panel rendered only after `AuthGuard` and `RoleGuard`
 * confirm the visitor is signed in with the right role.
 */
export function DashboardHome({ role }: { role: UserRole }) {
  const { user } = useAuth();
  if (!user) return null;

  const content = ROLE_CONTENT[role];

  return (
    <section
      data-slot="dashboard-home"
      data-role={role}
      aria-labelledby="dashboard-title"
      className="relative flex w-full flex-1 flex-col overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute -top-28 left-1/2 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-400/10" />
        <div className="absolute right-0 bottom-0 h-64 w-80 rounded-full bg-teal-500/10 blur-3xl dark:bg-teal-400/10" />
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <header className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <RoleBadge role={user.role} />
              <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                {content.eyebrow}
              </span>
            </div>
            <h1
              id="dashboard-title"
              className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl"
            >
              {content.headline}
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              Welcome back,{" "}
              <span className="font-medium text-foreground">{user.name}</span>.
              You&apos;re signed in as{" "}
              <span className="font-medium text-foreground">
                {getRoleLabel(user.role)}
              </span>
              . {content.summary}
            </p>
          </div>

          <Button asChild variant="outline" className="h-10 w-fit shrink-0">
            <Link href="/">
              <HomeIcon aria-hidden="true" />
              CareSync home
            </Link>
          </Button>
        </header>

        <ul className="mt-10 grid gap-4 md:grid-cols-3">
          {content.highlights.map((highlight) => {
            const Icon = highlight.icon;
            const body = (
              <>
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-10 items-center justify-center rounded-xl",
                    content.iconWrapClass,
                  )}
                >
                  <Icon className="size-5" />
                </span>
                <h2 className="mt-4 text-base font-semibold tracking-tight">
                  {highlight.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {highlight.description}
                </p>
                {highlight.href ? (
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    Open
                    <ArrowRightIcon
                      aria-hidden="true"
                      className="size-3.5 transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                ) : null}
              </>
            );

            return (
              <li key={highlight.title} className="h-full">
                {highlight.href ? (
                  <Link
                    href={highlight.href}
                    className="group flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs transition-colors outline-none hover:border-emerald-500/40 hover:bg-emerald-50/40 focus-visible:ring-2 focus-visible:ring-ring dark:hover:border-emerald-400/30 dark:hover:bg-emerald-950/20"
                  >
                    {body}
                  </Link>
                ) : (
                  <div className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs">
                    {body}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-3.5">
            <Avatar size="lg">
              <AvatarImage src={user.image ?? undefined} alt="" />
              <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              {user.email ? (
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl bg-muted/50 px-3.5 py-2.5 sm:max-w-md">
            <ClipboardListIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
            />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Your role controls which workspace and tools you can open. Only{" "}
              {getRoleLabel(role).toLowerCase()} accounts can view this
              dashboard.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
