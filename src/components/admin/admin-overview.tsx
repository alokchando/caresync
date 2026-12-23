"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3Icon,
  CalendarCheckIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  HomeIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
  TrendingUpIcon,
  UsersIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import { AdminTransactionsTable } from "@/components/admin/admin-transactions-table";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import {
  fetchAdminAnalytics,
  type AdminAnalytics,
  type AdminUsersByRole,
} from "@/lib/analytics";
import { buildLoginHref, useAuth } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const ADMIN_OVERVIEW_PATH = "/dashboard/admin";

type LoadStatus = "loading" | "success" | "error";

const ROLE_BREAKDOWN: { key: keyof AdminUsersByRole; label: string }[] = [
  { key: "user", label: "Patients" },
  { key: "operator", label: "Operators" },
  { key: "admin", label: "Admins" },
];

const TOOLTIP_STYLE = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: "0.75rem",
  boxShadow: "0 8px 24px rgb(0 0 0 / 0.08)",
  fontSize: "12px",
  color: "var(--foreground)",
} as const;

function formatMoney(amount: number, currency: string): string {
  const code = (currency || "usd").toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${code}`;
  }
}

function formatMonth(month: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return month || "current month";
  const value = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, 1),
  );
  if (Number.isNaN(value.getTime())) return month;
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(value);
}

function describeLoadError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return "Your account can't view platform analytics. Sign in with an admin account to continue.";
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "The analytics service is temporarily unavailable. Please try again in a moment.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't load platform analytics right now. Please try again.";
}

type StatCardProps = {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  iconClassName: string;
  children?: React.ReactNode;
};

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  iconClassName,
  children,
}: StatCardProps) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {label}
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight break-words">
            {value}
          </p>
        </div>
        <span
          aria-hidden="true"
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            iconClassName,
          )}
        >
          <Icon className="size-5" />
        </span>
      </div>
      {children ? <div className="mt-3">{children}</div> : null}
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {hint}
      </p>
    </article>
  );
}

function AnalyticsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading platform analytics"
      className="space-y-6"
    >
      <span role="status" className="sr-only">
        Loading platform analytics…
      </span>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            aria-hidden="true"
            className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-3">
                <div className="h-3 w-24 animate-pulse rounded bg-muted" />
                <div className="h-8 w-28 animate-pulse rounded bg-muted" />
              </div>
              <div className="size-10 animate-pulse rounded-xl bg-muted" />
            </div>
            <div className="mt-4 h-10 animate-pulse rounded-lg bg-muted/70" />
            <div className="mt-3 h-3 w-32 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div
          aria-hidden="true"
          className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs sm:p-6 lg:col-span-2"
        >
          <div className="h-4 w-40 animate-pulse rounded bg-muted" />
          <div className="mt-2 h-3 w-64 animate-pulse rounded bg-muted" />
          <div className="mt-6 h-64 animate-pulse rounded-xl bg-muted/70" />
        </div>
        <div
          aria-hidden="true"
          className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs sm:p-6"
        >
          <div className="h-4 w-32 animate-pulse rounded bg-muted" />
          <div className="mt-2 h-3 w-48 animate-pulse rounded bg-muted" />
          <div className="mx-auto mt-6 size-48 animate-pulse rounded-full bg-muted/70" />
        </div>
      </div>
    </div>
  );
}

/**
 * Admin platform overview backed by `GET /api/analytics/admin` and
 * `GET /api/admin/transactions`. Shows platform-wide revenue, accounts,
 * booking activity, top specialties, booking outcomes, and an audit table of
 * every transaction with filters and invoice downloads.
 */
export function AdminOverview() {
  const router = useRouter();
  const { clearSession } = useAuth();

  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchAdminAnalytics(controller.signal)
      .then((data) => {
        if (!active) return;
        setAnalytics(data);
        setLoadError(null);
        setLoadStatus("success");
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          toast.error("Session expired", {
            description: "Please sign in again to view platform analytics.",
          });
          clearSession();
          router.replace(buildLoginHref(ADMIN_OVERVIEW_PATH));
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

  function handleRefresh() {
    setLoadStatus("loading");
    setLoadError(null);
    setReloadKey((key) => key + 1);
  }

  const monthLabel = analytics ? formatMonth(analytics.month) : "";
  const revenueLabel = analytics
    ? formatMoney(analytics.revenue, analytics.currency)
    : "";
  const monthRevenueLabel = analytics
    ? formatMoney(analytics.revenueThisMonth, analytics.currency)
    : "";
  const paidInvoicesLabel = analytics
    ? `${analytics.paidCount.toLocaleString("en-US")} paid invoice${analytics.paidCount === 1 ? "" : "s"}`
    : "";
  const usersLabel = analytics
    ? analytics.users.toLocaleString("en-US")
    : "";
  const activeBookingsLabel = analytics
    ? analytics.activeBookings.toLocaleString("en-US")
    : "";
  const totalAppointments = analytics ? analytics.totalAppointments : 0;
  const completedAppointments = analytics
    ? Math.min(analytics.completedAppointments, analytics.totalAppointments)
    : 0;
  const activeAppointments = analytics
    ? Math.min(
        analytics.activeBookings,
        Math.max(0, analytics.totalAppointments - completedAppointments),
      )
    : 0;
  const otherAppointments = analytics
    ? Math.max(
        0,
        analytics.totalAppointments -
          completedAppointments -
          activeAppointments,
      )
    : 0;
  const completionRate =
    analytics && analytics.totalAppointments > 0
      ? Math.round(
          (completedAppointments / analytics.totalAppointments) * 100,
        )
      : 0;
  const totalAppointmentsLabel = totalAppointments.toLocaleString("en-US");
  const completedAppointmentsLabel =
    completedAppointments.toLocaleString("en-US");
  const specialtyData = analytics
    ? analytics.topSpecialties.map((specialty) => ({
        department: specialty.department,
        appointments: specialty.appointments,
        completed: specialty.completed,
      }))
    : [];
  const outcomeData = analytics
    ? [
        { name: "Completed", value: completedAppointments, fill: "#10b981" },
        { name: "Active", value: activeAppointments, fill: "#f59e0b" },
        {
          name: "Other statuses",
          value: otherAppointments,
          fill: "#94a3b8",
        },
      ]
    : [];
  const outcomeChartData = outcomeData.filter((entry) => entry.value > 0);

  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-emerald-50/60 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:bg-emerald-400/10 dark:text-emerald-300">
              <ShieldCheckIcon aria-hidden="true" className="size-3.5" />
              Admin overview
            </span>
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Platform overview
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Monitor platform-wide revenue, accounts, and booking activity,
              then audit every transaction across CareSync from one place.
            </p>
          </div>

          <div className="flex w-fit shrink-0 flex-wrap gap-2">
            <Button asChild variant="outline" className="h-9">
              <Link href="/dashboard/admin/doctors">
                <StethoscopeIcon aria-hidden="true" />
                Doctor moderation
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-9">
              <Link href="/">
                <HomeIcon aria-hidden="true" />
                CareSync home
              </Link>
            </Button>
          </div>
        </header>

        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-border/70 bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted/60 px-3 py-1.5 font-medium text-foreground">
              <CalendarCheckIcon aria-hidden="true" className="size-3.5" />
              {loadStatus === "success" && analytics
                ? `Reporting period: ${monthLabel} (UTC)`
                : "Loading reporting period…"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8"
              onClick={handleRefresh}
              disabled={loadStatus === "loading"}
            >
              <RefreshCwIcon
                aria-hidden="true"
                className={cn(loadStatus === "loading" && "animate-spin")}
              />
              Refresh
            </Button>
          </div>
        </div>

        <div className="mt-6">
          {loadStatus === "loading" ? <AnalyticsSkeleton /> : null}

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
                We couldn&apos;t load platform analytics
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

          {loadStatus === "success" && analytics ? (
            <div className="space-y-6">
              <section aria-label="Platform metrics">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    label="All-time paid revenue"
                    value={revenueLabel}
                    hint={`From ${paidInvoicesLabel} settled through Stripe.`}
                    icon={WalletIcon}
                    iconClassName="bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                  />
                  <StatCard
                    label="Revenue this month"
                    value={monthRevenueLabel}
                    hint={`Paid payments recorded in ${monthLabel} (UTC).`}
                    icon={TrendingUpIcon}
                    iconClassName="bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"
                  />
                  <StatCard
                    label="Total users"
                    value={usersLabel}
                    hint="Patients, operators, and admins with CareSync accounts."
                    icon={UsersIcon}
                    iconClassName="bg-amber-500/15 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
                  >
                    <dl className="grid grid-cols-3 gap-1.5">
                      {ROLE_BREAKDOWN.map((role) => (
                        <div
                          key={role.key}
                          className="rounded-lg border border-border/60 bg-muted/30 px-2 py-1.5"
                        >
                          <dt className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                            {role.label}
                          </dt>
                          <dd className="mt-0.5 text-xs font-semibold">
                            {analytics.usersByRole[role.key].toLocaleString(
                              "en-US",
                            )}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </StatCard>
                  <StatCard
                    label="Active bookings"
                    value={activeBookingsLabel}
                    hint={`Pending, confirmed, or in-progress visits. ${completedAppointmentsLabel} of ${totalAppointmentsLabel} appointment${totalAppointments === 1 ? "" : "s"} completed (${completionRate}%).`}
                    icon={CalendarCheckIcon}
                    iconClassName="bg-violet-500/10 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Completed</span>
                        <span className="font-medium">
                          {completedAppointmentsLabel} / {totalAppointmentsLabel}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label="Appointment completion rate"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={completionRate}
                        className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted"
                      >
                        <div
                          className="h-full rounded-full bg-violet-500"
                          style={{ width: `${completionRate}%` }}
                        />
                      </div>
                    </div>
                  </StatCard>
                </div>
              </section>

              <section
                aria-labelledby="admin-specialties-title"
                className="grid gap-4 lg:grid-cols-3"
              >
                <div className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6 lg:col-span-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2
                        id="admin-specialties-title"
                        className="text-base font-semibold tracking-tight"
                      >
                        Top specialties
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        Most-booked departments across CareSync, comparing total
                        appointments with completed visits.
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                      {analytics.topSpecialties.length} department
                      {analytics.topSpecialties.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  {specialtyData.length > 0 ? (
                    <>
                      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className="size-2.5 rounded-full bg-emerald-500"
                          />
                          Appointments
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className="size-2.5 rounded-full bg-sky-500"
                          />
                          Completed
                        </span>
                      </div>
                      <div className="mt-3 h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={specialtyData}
                            layout="vertical"
                            margin={{ top: 4, right: 12, left: 4, bottom: 0 }}
                          >
                            <CartesianGrid
                              strokeDasharray="3 3"
                              horizontal={false}
                              stroke="var(--border)"
                            />
                            <XAxis
                              type="number"
                              allowDecimals={false}
                              tickLine={false}
                              axisLine={false}
                              tick={{
                                fill: "var(--muted-foreground)",
                                fontSize: 11,
                              }}
                            />
                            <YAxis
                              type="category"
                              dataKey="department"
                              width={112}
                              tickLine={false}
                              axisLine={false}
                              tick={{
                                fill: "var(--muted-foreground)",
                                fontSize: 11,
                              }}
                              tickFormatter={(value) => {
                                const text = String(value);
                                return text.length > 16
                                  ? `${text.slice(0, 15)}…`
                                  : text;
                              }}
                            />
                            <Tooltip
                              cursor={{ fill: "var(--muted)", opacity: 0.4 }}
                              contentStyle={TOOLTIP_STYLE}
                              labelStyle={{
                                color: "var(--foreground)",
                                fontWeight: 600,
                              }}
                              itemStyle={{ color: "var(--muted-foreground)" }}
                              formatter={(value, name) => [
                                Number(value).toLocaleString("en-US"),
                                String(name),
                              ]}
                            />
                            <Bar
                              dataKey="appointments"
                              name="Appointments"
                              fill="#10b981"
                              radius={[0, 6, 6, 0]}
                              barSize={10}
                            />
                            <Bar
                              dataKey="completed"
                              name="Completed"
                              fill="#0ea5e9"
                              radius={[0, 6, 6, 0]}
                              barSize={10}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </>
                  ) : (
                    <div className="mt-5 flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 text-center">
                      <BarChart3Icon
                        aria-hidden="true"
                        className="size-6 text-muted-foreground"
                      />
                      <p className="mt-2 text-sm font-medium">
                        No specialty data yet
                      </p>
                      <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                        Top departments will appear here once patients book
                        appointments.
                      </p>
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold tracking-tight">
                        Booking outcomes
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        Completed visits compared with active and other
                        appointments.
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                      {totalAppointmentsLabel} total
                    </span>
                  </div>

                  {totalAppointments > 0 ? (
                    <>
                      <div className="relative mx-auto mt-4 h-44 w-full max-w-52">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={outcomeChartData}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={58}
                              outerRadius={82}
                              paddingAngle={
                                outcomeChartData.length > 1 ? 3 : 0
                              }
                              stroke="none"
                            >
                              {outcomeChartData.map((entry) => (
                                <Cell key={entry.name} fill={entry.fill} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={TOOLTIP_STYLE}
                              labelStyle={{
                                color: "var(--foreground)",
                                fontWeight: 600,
                              }}
                              itemStyle={{ color: "var(--muted-foreground)" }}
                              formatter={(value, name) => [
                                `${Number(value).toLocaleString("en-US")} appointment${Number(value) === 1 ? "" : "s"}`,
                                String(name),
                              ]}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-2xl font-semibold tracking-tight">
                            {completionRate}%
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            completed
                          </span>
                        </div>
                      </div>
                      <ul className="mt-3 grid gap-2 text-xs">
                        {outcomeData.map((entry) => (
                          <li
                            key={entry.name}
                            className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/20 px-3 py-2"
                          >
                            <span className="flex items-center gap-2 text-muted-foreground">
                              <span
                                aria-hidden="true"
                                className="size-2.5 rounded-full"
                                style={{ backgroundColor: entry.fill }}
                              />
                              {entry.name}
                            </span>
                            <span className="font-medium">
                              {entry.value.toLocaleString("en-US")}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <div className="mt-5 flex h-52 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 text-center">
                      <CheckCircle2Icon
                        aria-hidden="true"
                        className="size-6 text-muted-foreground"
                      />
                      <p className="mt-2 text-sm font-medium">
                        No bookings to summarize
                      </p>
                      <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                        Booking outcomes will appear once patients reserve
                        appointments.
                      </p>
                    </div>
                  )}
                </div>
              </section>
            </div>
          ) : null}
        </div>

        <AdminTransactionsTable />
      </div>
    </div>
  );
}
