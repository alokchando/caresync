"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  BarChart3Icon,
  CalendarCheckIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  RefreshCwIcon,
  StarIcon,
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
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api-client";
import {
  fetchOperatorAnalytics,
  type OperatorAnalytics,
} from "@/lib/analytics";
import { buildLoginHref, useAuth } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const ANALYTICS_PATH = "/dashboard/operator/analytics";

type LoadStatus = "loading" | "success" | "error";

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
      return "Your account can't view operator analytics. Sign in with an operator account to continue.";
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "The analytics service is temporarily unavailable. Please try again in a moment.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't load your analytics right now. Please try again.";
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
    <article className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs">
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
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {hint}
      </p>
    </article>
  );
}

function AnalyticsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading operator analytics"
      className="space-y-6"
    >
      <span role="status" className="sr-only">
        Loading operator analytics…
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
            <div className="mt-4 h-3 w-32 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div
          aria-hidden="true"
          className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs lg:col-span-2 sm:p-6"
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
      <div className="grid gap-4 lg:grid-cols-3">
        <div
          aria-hidden="true"
          className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs sm:p-6"
        >
          <div className="h-4 w-36 animate-pulse rounded bg-muted" />
          <div className="mt-6 h-48 animate-pulse rounded-xl bg-muted/70" />
        </div>
        <div
          aria-hidden="true"
          className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs sm:p-6 lg:col-span-2"
        >
          <div className="h-4 w-40 animate-pulse rounded bg-muted" />
          <div className="mt-6 h-48 animate-pulse rounded-xl bg-muted/70" />
        </div>
      </div>
    </div>
  );
}

function RatingStars({ rating }: { rating: number }) {
  const filled = Math.round(rating);
  return (
    <div
      className="flex items-center gap-0.5"
      aria-label={`Rated ${rating.toFixed(1)} out of 5`}
    >
      {[0, 1, 2, 3, 4].map((index) => (
        <StarIcon
          key={index}
          aria-hidden="true"
          className={cn(
            "size-3.5",
            index < filled
              ? "fill-amber-400 text-amber-400"
              : "text-muted-foreground/30",
          )}
        />
      ))}
    </div>
  );
}

/**
 * Operator analytics dashboard backed by `GET /api/analytics/operator`.
 * Shows revenue, monthly appointment volume, average rating, and visit
 * completion with KPI cards plus Recharts visualizations.
 */
export function OperatorAnalyticsView() {
  const router = useRouter();
  const { clearSession } = useAuth();

  const [analytics, setAnalytics] = useState<OperatorAnalytics | null>(null);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchOperatorAnalytics(controller.signal)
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
            description: "Please sign in again to view your analytics.",
          });
          clearSession();
          router.replace(buildLoginHref(ANALYTICS_PATH));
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
    ? formatMoney(analytics.totalRevenue, analytics.currency)
    : "";
  const paidInvoicesLabel = analytics
    ? `${analytics.paidCount.toLocaleString("en-US")} paid invoice${analytics.paidCount === 1 ? "" : "s"}`
    : "";
  const ratingCountLabel = analytics
    ? `${analytics.ratingCount.toLocaleString("en-US")} rating${analytics.ratingCount === 1 ? "" : "s"}`
    : "";
  const completionRate =
    analytics && analytics.totalAppointments > 0
      ? Math.round(
          (Math.min(analytics.completedCount, analytics.totalAppointments) /
            analytics.totalAppointments) *
            100,
        )
      : 0;
  const averagePaidInvoice =
    analytics && analytics.paidCount > 0
      ? analytics.totalRevenue / analytics.paidCount
      : null;
  const volumeData = analytics
    ? [
        { label: "This month", appointments: analytics.monthlyAppointments },
        { label: "All time", appointments: analytics.totalAppointments },
      ]
    : [];
  const hasVolume = analytics
    ? analytics.monthlyAppointments > 0 || analytics.totalAppointments > 0
    : false;
  const ratingData = analytics
    ? [
        {
          name: "Average rating",
          value: analytics.avgRating ?? 0,
          fill: "#f59e0b",
        },
      ]
    : [];
  const completedVisits = analytics
    ? Math.min(analytics.completedCount, analytics.totalAppointments)
    : 0;
  const remainingVisits = analytics
    ? Math.max(0, analytics.totalAppointments - completedVisits)
    : 0;
  const outcomeData = analytics
    ? [
        { name: "Completed", value: completedVisits, fill: "#10b981" },
        { name: "Not completed", value: remainingVisits, fill: "#94a3b8" },
      ]
    : [];

  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-emerald-50/60 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:bg-emerald-400/10 dark:text-emerald-300">
              <BarChart3Icon aria-hidden="true" className="size-3.5" />
              Operator analytics
            </span>
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Practice analytics
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Revenue, appointment volume, and patient ratings for your clinic.
              Metrics are calculated from your paid invoices, scheduled
              appointments, and submitted reviews.
            </p>
          </div>

          <div className="flex w-fit shrink-0 flex-wrap gap-2">
            <Button asChild variant="outline" className="h-9">
              <Link href="/dashboard/operator">
                <ArrowLeftIcon aria-hidden="true" />
                Dashboard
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
                We couldn&apos;t load your analytics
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
              <section aria-label="Key metrics">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    label="Total revenue"
                    value={revenueLabel}
                    hint={`From ${paidInvoicesLabel} settled through Stripe.`}
                    icon={WalletIcon}
                    iconClassName="bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                  />
                  <StatCard
                    label="Monthly volume"
                    value={analytics.monthlyAppointments.toLocaleString("en-US")}
                    hint={`Appointment${analytics.monthlyAppointments === 1 ? "" : "s"} scheduled in ${monthLabel}.`}
                    icon={CalendarCheckIcon}
                    iconClassName="bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"
                  />
                  <StatCard
                    label="Average rating"
                    value={
                      analytics.avgRating !== null
                        ? `${analytics.avgRating.toFixed(1)} / 5`
                        : "No ratings"
                    }
                    hint={
                      analytics.avgRating !== null
                        ? `Based on ${ratingCountLabel} from patient reviews.`
                        : "Patient ratings will appear here once reviews are submitted."
                    }
                    icon={StarIcon}
                    iconClassName="bg-amber-500/15 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300"
                  >
                    {analytics.avgRating !== null ? (
                      <RatingStars rating={analytics.avgRating} />
                    ) : null}
                  </StatCard>
                  <StatCard
                    label="Completed visits"
                    value={analytics.completedCount.toLocaleString("en-US")}
                    hint={`${completionRate}% of ${analytics.totalAppointments.toLocaleString("en-US")} all-time appointment${analytics.totalAppointments === 1 ? "" : "s"}.`}
                    icon={CheckCircle2Icon}
                    iconClassName="bg-violet-500/10 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300"
                  />
                </div>
              </section>

              <section
                aria-labelledby="analytics-volume-title"
                className="grid gap-4 lg:grid-cols-3"
              >
                <div className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6 lg:col-span-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2
                        id="analytics-volume-title"
                        className="text-base font-semibold tracking-tight"
                      >
                        Appointment volume
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        Compare appointments scheduled in {monthLabel} with your
                        all-time visit volume.
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                      {analytics.totalAppointments.toLocaleString("en-US")} total
                    </span>
                  </div>

                  {hasVolume ? (
                    <div className="mt-5 h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={volumeData}
                          margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="var(--border)"
                          />
                          <XAxis
                            dataKey="label"
                            tickLine={false}
                            axisLine={false}
                            tick={{
                              fill: "var(--muted-foreground)",
                              fontSize: 12,
                            }}
                          />
                          <YAxis
                            allowDecimals={false}
                            tickLine={false}
                            axisLine={false}
                            tick={{
                              fill: "var(--muted-foreground)",
                              fontSize: 12,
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
                            formatter={(value) => [
                              Number(value).toLocaleString("en-US"),
                              "Appointments",
                            ]}
                          />
                          <Bar
                            dataKey="appointments"
                            name="Appointments"
                            radius={[8, 8, 0, 0]}
                            maxBarSize={80}
                          >
                            {volumeData.map((entry, index) => (
                              <Cell
                                key={entry.label}
                                fill={index === 0 ? "#10b981" : "#0ea5e9"}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="mt-5 flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 text-center">
                      <CalendarCheckIcon
                        aria-hidden="true"
                        className="size-6 text-muted-foreground"
                      />
                      <p className="mt-2 text-sm font-medium">
                        No appointments yet
                      </p>
                      <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                        Once patients book your consultation slots, your monthly
                        and all-time visit volume will appear here.
                      </p>
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6">
                  <h2 className="text-base font-semibold tracking-tight">
                    Patient rating
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Average score across submitted patient reviews.
                  </p>

                  {analytics.avgRating !== null ? (
                    <>
                      <div className="relative mx-auto mt-4 h-44 w-full max-w-52">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadialBarChart
                            cx="50%"
                            cy="50%"
                            innerRadius="72%"
                            outerRadius="100%"
                            barSize={14}
                            data={ratingData}
                            startAngle={90}
                            endAngle={-270}
                          >
                            <PolarAngleAxis
                              type="number"
                              domain={[0, 5]}
                              angleAxisId={0}
                              tick={false}
                            />
                            <RadialBar
                              background={{ fill: "var(--muted)" }}
                              dataKey="value"
                              cornerRadius={12}
                              angleAxisId={0}
                            />
                          </RadialBarChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-3xl font-semibold tracking-tight">
                            {analytics.avgRating.toFixed(1)}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            out of 5
                          </span>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-col items-center gap-1.5">
                        <RatingStars rating={analytics.avgRating} />
                        <p className="text-xs text-muted-foreground">
                          {ratingCountLabel}
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="mt-5 flex h-52 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 text-center">
                      <StarIcon
                        aria-hidden="true"
                        className="size-6 text-muted-foreground"
                      />
                      <p className="mt-2 text-sm font-medium">
                        No ratings yet
                      </p>
                      <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                        Ratings will appear here after patients review their
                        completed consultations.
                      </p>
                    </div>
                  )}
                </div>
              </section>

              <section
                aria-labelledby="analytics-outcomes-title"
                className="grid gap-4 lg:grid-cols-3"
              >
                <div className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6">
                  <h2
                    id="analytics-outcomes-title"
                    className="text-base font-semibold tracking-tight"
                  >
                    Visit outcomes
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Completed consultations compared with all other bookings.
                  </p>

                  {analytics.totalAppointments > 0 ? (
                    <>
                      <div className="relative mx-auto mt-4 h-44 w-full max-w-52">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={outcomeData}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={58}
                              outerRadius={82}
                              paddingAngle={remainingVisits > 0 ? 3 : 0}
                              stroke="none"
                            >
                              {outcomeData.map((entry) => (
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
                        No visits to summarize
                      </p>
                      <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                        Visit outcomes will appear once appointments are booked.
                      </p>
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6 lg:col-span-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-semibold tracking-tight">
                        Revenue & billing summary
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        Paid consultations settled through Stripe for your
                        operator account.
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                      <WalletIcon aria-hidden="true" className="size-3" />
                      {(analytics.currency || "usd").toUpperCase()}
                    </span>
                  </div>

                  <div className="mt-5 rounded-2xl border border-emerald-500/25 bg-emerald-50/70 p-5 dark:border-emerald-400/20 dark:bg-emerald-950/25">
                    <p className="text-xs font-medium tracking-wide text-emerald-800 uppercase dark:text-emerald-200">
                      All-time paid revenue
                    </p>
                    <p className="mt-1.5 text-3xl font-semibold tracking-tight break-words sm:text-4xl">
                      {revenueLabel}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-emerald-900/80 dark:text-emerald-100/80">
                      {analytics.paidCount > 0
                        ? `${paidInvoicesLabel} marked as paid in CareSync.`
                        : "No paid invoices have been recorded for your account yet."}
                    </p>
                  </div>

                  <dl className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5">
                      <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                        Paid invoices
                      </dt>
                      <dd className="mt-1 text-lg font-semibold tracking-tight">
                        {analytics.paidCount.toLocaleString("en-US")}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5">
                      <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                        Avg. per paid invoice
                      </dt>
                      <dd className="mt-1 text-lg font-semibold tracking-tight">
                        {averagePaidInvoice !== null
                          ? formatMoney(averagePaidInvoice, analytics.currency)
                          : "—"}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-border/60 bg-muted/30 p-3.5">
                      <dt className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                        Completion rate
                      </dt>
                      <dd className="mt-1 text-lg font-semibold tracking-tight">
                        {completionRate}%
                      </dd>
                    </div>
                  </dl>

                  <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                    Revenue includes payments with a{" "}
                    <span className="font-medium text-foreground">paid</span>{" "}
                    status. Monthly volume counts appointments scheduled in{" "}
                    {monthLabel} (UTC).
                  </p>
                </div>
              </section>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
