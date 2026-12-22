"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  ClockIcon,
  CreditCardIcon,
  DownloadIcon,
  LayoutDashboardIcon,
  Loader2Icon,
  LogInIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
  TriangleAlertIcon,
  XCircleIcon,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { ApiError, getApiErrorCode } from "@/lib/api-client";
import { buildLoginHref } from "@/lib/auth-shared";
import { downloadPaymentInvoice } from "@/lib/invoice";
import {
  recordPaymentOutcome,
  syncPaymentStatus,
  syncPaymentSuccess,
  type PaymentOutcome,
  type PaymentStatus,
  type PublicPayment,
} from "@/lib/payments";
import { cn } from "@/lib/utils";

const POLL_INTERVAL_MS = 3000;
const MAX_POLL_ATTEMPTS = 20;

type Tone = "success" | "danger" | "warning" | "neutral";

type ResultErrorState = {
  title: string;
  description: string;
  tone: "danger" | "warning";
  action: "retry" | "login" | "none";
};

type PaymentResultProps = {
  outcome: PaymentOutcome;
  sessionId: string | null;
  bookingRef: string | null;
};

const TONE_STYLES: Record<Tone, string> = {
  success:
    "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  danger: "bg-destructive/10 text-destructive",
  warning:
    "bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
  neutral: "bg-muted text-muted-foreground",
};

const STATUS_STYLES: Record<PaymentStatus, string> = {
  paid: "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  pending:
    "bg-amber-500/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  failed: "bg-destructive/10 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  expired: "bg-muted text-muted-foreground",
};

const STATUS_LABELS: Record<PaymentStatus, string> = {
  paid: "Paid",
  pending: "Pending",
  failed: "Failed",
  cancelled: "Cancelled",
  expired: "Expired",
};

const LOADING_COPY: Record<
  PaymentOutcome,
  { title: string; description: string }
> = {
  success: {
    title: "Confirming your payment…",
    description:
      "We're checking the latest status with our payment server. Please keep this page open.",
  },
  fail: {
    title: "Checking your payment…",
    description:
      "We're confirming the latest payment status with our payment server. Please keep this page open.",
  },
  cancel: {
    title: "Updating your payment status…",
    description:
      "We're closing the checkout session and confirming that no payment was taken. Please keep this page open.",
  },
};

function formatPaymentTime(time: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return time;
  const hours = Number(match[1]);
  const minutes = match[2];
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes} ${period}`;
}

function formatPaymentDate(date: string): string {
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
    year: "numeric",
    timeZone: "UTC",
  }).format(value);
}

function formatMoney(amountCents: number, currency: string): string {
  const code = currency.toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
    }).format(amountCents / 100);
  } catch {
    return `${(amountCents / 100).toFixed(2)} ${code}`;
  }
}

function describePaymentResultError(
  error: unknown,
  outcome: PaymentOutcome,
): ResultErrorState {
  const code = getApiErrorCode(error);

  if (error instanceof ApiError && error.status === 403) {
    return {
      title: "You don't have access to this payment",
      description:
        "Only the patient, attending doctor, or an admin can view this payment. Sign in with the account that booked the appointment.",
      tone: "danger",
      action: "none",
    };
  }

  if (
    (error instanceof ApiError && error.status === 404) ||
    code === "PAYMENT_NOT_FOUND"
  ) {
    return {
      title: "Payment not found",
      description:
        "We couldn't find a payment for this link. It may belong to another account or the link may be incomplete.",
      tone: "danger",
      action: "none",
    };
  }

  if (error instanceof ApiError && error.status === 400) {
    return {
      title: "Invalid payment link",
      description:
        "This payment link is missing a valid session or booking reference. Open your patient dashboard to review your payments.",
      tone: "danger",
      action: "none",
    };
  }

  return {
    title:
      outcome === "success"
        ? "We couldn't confirm your payment"
        : "We couldn't update your payment status",
    description:
      "Check your connection and try again. If you completed a payment, Stripe will still confirm it in the background.",
    tone: "danger",
    action: "retry",
  };
}

function describeReadyState({
  payment,
  outcome,
  polling,
  timedOut,
  pollError,
}: {
  payment: PublicPayment;
  outcome: PaymentOutcome;
  polling: boolean;
  timedOut: boolean;
  pollError: string | null;
}): {
  tone: Tone;
  icon: LucideIcon;
  title: string;
  description: string;
  spinIcon?: boolean;
} {
  const amount = formatMoney(payment.amount, payment.currency);

  switch (payment.status) {
    case "paid":
      return {
        tone: "success",
        icon: CheckCircle2Icon,
        title: "Payment confirmed",
        description:
          outcome === "success"
            ? `Your payment of ${amount} for ${payment.doctorName} was received. Your consultation is confirmed.`
            : `Good news — Stripe confirmed your payment of ${amount} for ${payment.doctorName}. No further action is needed.`,
      };
    case "pending":
      if (pollError) {
        return {
          tone: "warning",
          icon: TriangleAlertIcon,
          title: "Payment status needs a refresh",
          description: pollError,
        };
      }
      if (timedOut) {
        return {
          tone: "warning",
          icon: ClockIcon,
          title: "Payment is still processing",
          description: `We haven't received final confirmation for ${amount} yet. If you completed payment, it can take a minute to appear. You can check again or review it later from your patient dashboard.`,
        };
      }
      return {
        tone: "warning",
        icon: Loader2Icon,
        title: "Confirming your payment…",
        description: `Stripe is still finalizing your ${amount} payment for ${payment.doctorName}. This page updates automatically as soon as confirmation arrives.`,
        spinIcon: polling,
      };
    case "failed":
      return {
        tone: "danger",
        icon: XCircleIcon,
        title: "Payment failed",
        description:
          outcome === "success"
            ? "Stripe reported that this payment attempt didn't go through. No charge was completed."
            : "Your payment didn't go through and no charge was made. Your appointment is still reserved so you can try again.",
      };
    case "cancelled":
      return {
        tone: "warning",
        icon: XCircleIcon,
        title: "Payment cancelled",
        description:
          "Checkout was cancelled and no payment was taken. Your appointment is still reserved while you decide.",
      };
    case "expired":
      return {
        tone: "warning",
        icon: ClockIcon,
        title: "Checkout session expired",
        description:
          "The secure checkout session expired before payment was completed. No charge was made. You can start a new checkout for this appointment.",
      };
  }
}

function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-emerald-50/60 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
      <section className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
        {children}
      </section>
    </div>
  );
}

function StatusCard({
  tone,
  icon,
  title,
  description,
  role = "status",
  children,
}: {
  tone: Tone;
  icon: ReactNode;
  title: string;
  description: string;
  role?: "status" | "alert";
  children?: ReactNode;
}) {
  return (
    <PageShell>
      <AuthCard
        role={role}
        aria-live={role === "alert" ? "assertive" : "polite"}
        className="w-full p-6 sm:p-8"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <span
            aria-hidden="true"
            className={cn(
              "flex size-12 items-center justify-center rounded-2xl",
              TONE_STYLES[tone],
            )}
          >
            {icon}
          </span>

          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>

          {children}
        </div>
      </AuthCard>
    </PageShell>
  );
}

function PaymentSummary({ payment }: { payment: PublicPayment }) {
  return (
    <dl className="mt-1 w-full space-y-2.5 rounded-xl border border-border/70 bg-background/60 p-4 text-left text-sm">
      <div className="flex items-start justify-between gap-4">
        <dt className="text-muted-foreground">Specialist</dt>
        <dd className="text-right font-medium">{payment.doctorName}</dd>
      </div>
      <div className="flex items-start justify-between gap-4">
        <dt className="text-muted-foreground">Clinic</dt>
        <dd className="text-right font-medium">{payment.clinic}</dd>
      </div>
      <div className="flex items-start justify-between gap-4">
        <dt className="text-muted-foreground">Date</dt>
        <dd className="text-right font-medium">
          {formatPaymentDate(payment.date)}
        </dd>
      </div>
      <div className="flex items-start justify-between gap-4">
        <dt className="text-muted-foreground">Time</dt>
        <dd className="text-right font-medium">
          {formatPaymentTime(payment.startTime)} –{" "}
          {formatPaymentTime(payment.endTime)}
        </dd>
      </div>
      <div className="flex items-start justify-between gap-4">
        <dt className="text-muted-foreground">Amount</dt>
        <dd className="text-right font-medium">
          {formatMoney(payment.amount, payment.currency)}
        </dd>
      </div>
      <div className="flex items-start justify-between gap-4">
        <dt className="text-muted-foreground">Booking reference</dt>
        <dd className="text-right font-mono text-xs font-medium sm:text-sm">
          {payment.bookingRef}
        </dd>
      </div>
      {payment.txId ? (
        <div className="flex items-start justify-between gap-4">
          <dt className="text-muted-foreground">Transaction ID</dt>
          <dd
            className="max-w-[60%] truncate text-right font-mono text-xs font-medium"
            title={payment.txId}
          >
            {payment.txId}
          </dd>
        </div>
      ) : null}
      <div className="flex items-center justify-between gap-4 border-t border-border/60 pt-2.5">
        <dt className="text-muted-foreground">Payment status</dt>
        <dd>
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold",
              STATUS_STYLES[payment.status],
            )}
          >
            {STATUS_LABELS[payment.status]}
          </span>
        </dd>
      </div>
    </dl>
  );
}

/**
 * Handles the post-Stripe landing pages:
 * - `success`: reconciles with Stripe via `GET /api/payments/success`
 * - `fail` / `cancel`: records the outcome via `POST /api/payments/fail|cancel`
 * Then polls `GET /api/payments/status/:bookingRef` until the persisted status
 * settles (or a timeout elapses), so webhook/Stripe delays are reflected in UI.
 */
export function PaymentResult({
  outcome,
  sessionId,
  bookingRef,
}: PaymentResultProps) {
  const router = useRouter();
  const hasRef = Boolean(sessionId || bookingRef);

  const query = new URLSearchParams();
  if (sessionId) query.set("session_id", sessionId);
  if (bookingRef) query.set("bookingRef", bookingRef);
  const search = query.toString();
  const currentPath = `/payment/${outcome}${search ? `?${search}` : ""}`;

  const [phase, setPhase] = useState<"loading" | "ready" | "error" | "invalid">(
    hasRef ? "loading" : "invalid",
  );
  const [payment, setPayment] = useState<PublicPayment | null>(null);
  const [errorState, setErrorState] = useState<ResultErrorState | null>(null);
  const [polling, setPolling] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [pollError, setPollError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [downloadingInvoice, setDownloadingInvoice] = useState(false);
  const initialRequestRef = useRef<{
    key: string;
    promise: Promise<PublicPayment>;
  } | null>(null);

  useEffect(() => {
    if (!hasRef) return;

    let active = true;

    const requestKey = `${outcome}:${sessionId ?? ""}:${bookingRef ?? ""}:${reloadKey}`;
    let entry = initialRequestRef.current;
    if (!entry || entry.key !== requestKey) {
      const ref = { sessionId, bookingRef };
      const promise =
        outcome === "success"
          ? syncPaymentSuccess(ref).then((result) => result.payment)
          : recordPaymentOutcome(outcome, ref).then((result) => result.payment);
      entry = { key: requestKey, promise };
      initialRequestRef.current = entry;
    }

    entry.promise
      .then((resultPayment) => {
        if (!active) return;
        setPayment(resultPayment);
        setPhase("ready");
        const shouldPoll =
          resultPayment.status === "pending" ||
          (outcome !== "success" && resultPayment.status !== "paid");
        setPolling(shouldPoll);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (initialRequestRef.current?.key === requestKey) {
          initialRequestRef.current = null;
        }
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          toast.error("Session expired", {
            description: "Please sign in again to view this payment.",
          });
          setErrorState({
            title: "Session expired",
            description:
              "Sign in again to check the status of this payment. If you were charged, it will still be recorded.",
            tone: "warning",
            action: "login",
          });
          setPhase("error");
          router.replace(buildLoginHref(currentPath));
          return;
        }

        setErrorState(describePaymentResultError(error, outcome));
        setPhase("error");
      });

    return () => {
      active = false;
    };
  }, [bookingRef, currentPath, hasRef, outcome, reloadKey, router, sessionId]);

  const bookingRefForPolling = payment?.bookingRef ?? null;

  useEffect(() => {
    if (!polling || !bookingRefForPolling) return;
    const pollBookingRef = bookingRefForPolling;

    let active = true;
    let attempts = 0;
    let timer: number | undefined;

    function schedule() {
      timer = window.setTimeout(() => {
        void poll();
      }, POLL_INTERVAL_MS);
    }

    async function poll() {
      if (!active) return;
      if (attempts >= MAX_POLL_ATTEMPTS) {
        setPolling(false);
        setTimedOut(true);
        return;
      }

      attempts += 1;
      try {
        const updated = await syncPaymentStatus(pollBookingRef);
        if (!active) return;
        setPayment(updated);
        setPollError(null);

        if (updated.status !== "pending") {
          setPolling(false);
          return;
        }
        schedule();
      } catch (error: unknown) {
        if (!active) return;

        if (error instanceof ApiError && error.status === 401) {
          setPolling(false);
          toast.error("Session expired", {
            description: "Please sign in again to view this payment.",
          });
          router.replace(buildLoginHref(currentPath));
          return;
        }

        if (
          error instanceof ApiError &&
          (error.status === 403 || error.status === 404)
        ) {
          setPolling(false);
          setPollError(
            "We couldn't refresh this payment's status. Open your patient dashboard to review it.",
          );
          return;
        }

        if (attempts >= MAX_POLL_ATTEMPTS) {
          setPolling(false);
          setTimedOut(true);
          return;
        }
        schedule();
      }
    }

    void poll();

    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [bookingRefForPolling, currentPath, polling, router]);

  function handleRetryInitial() {
    initialRequestRef.current = null;
    setPayment(null);
    setErrorState(null);
    setPolling(false);
    setTimedOut(false);
    setPollError(null);
    setPhase("loading");
    setReloadKey((key) => key + 1);
  }

  function handleCheckAgain() {
    setTimedOut(false);
    setPollError(null);
    setPolling(true);
  }

  async function handleDownloadInvoice() {
    if (!payment || downloadingInvoice) return;
    setDownloadingInvoice(true);
    try {
      const fileName = await downloadPaymentInvoice(payment);
      toast.success("Invoice downloaded", { description: fileName });
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      toast.error("Couldn't generate your invoice", {
        description:
          "Please try again. If the problem continues, reload the page and retry.",
      });
    } finally {
      setDownloadingInvoice(false);
    }
  }

  if (!hasRef || phase === "invalid") {
    return (
      <StatusCard
        role="alert"
        tone="danger"
        icon={<CircleAlertIcon className="size-5" />}
        title="Payment reference missing"
        description="This payment link is incomplete. Open your patient dashboard to review your appointments and payment status."
      >
        <div className="flex w-full flex-col gap-2 pt-1">
          <Button asChild className="h-10 w-full">
            <Link href="/dashboard/patient">
              <LayoutDashboardIcon aria-hidden="true" />
              Go to patient dashboard
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-10 w-full">
            <Link href="/specialists">
              <ArrowLeftIcon aria-hidden="true" />
              Back to specialists
            </Link>
          </Button>
        </div>
      </StatusCard>
    );
  }

  if (phase === "loading") {
    const copy = LOADING_COPY[outcome];
    return (
      <StatusCard
        tone="neutral"
        icon={<Loader2Icon className="size-5 animate-spin" />}
        title={copy.title}
        description={copy.description}
      >
        <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <ShieldCheckIcon aria-hidden="true" className="size-3.5" />
          Secured by Stripe. This only takes a moment.
        </p>
      </StatusCard>
    );
  }

  if (phase === "error" && errorState) {
    const Icon =
      errorState.tone === "danger" ? CircleAlertIcon : TriangleAlertIcon;

    return (
      <StatusCard
        role="alert"
        tone={errorState.tone}
        icon={<Icon className="size-5" />}
        title={errorState.title}
        description={errorState.description}
      >
        <div className="flex w-full flex-col gap-2 pt-1">
          {errorState.action === "retry" ? (
            <Button
              type="button"
              onClick={handleRetryInitial}
              className="h-10 w-full"
            >
              <RefreshCwIcon aria-hidden="true" />
              Try again
            </Button>
          ) : null}

          {errorState.action === "login" ? (
            <Button asChild className="h-10 w-full">
              <Link href={buildLoginHref(currentPath)}>
                <LogInIcon aria-hidden="true" />
                Sign in again
              </Link>
            </Button>
          ) : null}

          <Button
            asChild
            variant={errorState.action === "none" ? "default" : "outline"}
            className="h-10 w-full"
          >
            <Link href="/dashboard/patient">
              <LayoutDashboardIcon aria-hidden="true" />
              Go to patient dashboard
            </Link>
          </Button>

          <Button asChild variant="ghost" className="h-10 w-full">
            <Link href="/specialists">
              <ArrowLeftIcon aria-hidden="true" />
              Back to specialists
            </Link>
          </Button>
        </div>
      </StatusCard>
    );
  }

  if (!payment) {
    return (
      <StatusCard
        tone="neutral"
        icon={<Loader2Icon className="size-5 animate-spin" />}
        title="Loading payment status…"
        description="Just a moment while we check your payment."
      />
    );
  }

  const readyCopy = describeReadyState({
    payment,
    outcome,
    polling,
    timedOut,
    pollError,
  });
  const Icon = readyCopy.icon;
  const checkoutHref = `/checkout/${payment.appointmentId}`;
  const showCheckAgain =
    payment.status === "pending" && (timedOut || Boolean(pollError));

  return (
    <StatusCard
      tone={readyCopy.tone}
      icon={
        <Icon
          className={cn(
            "size-5",
            readyCopy.spinIcon === true && "animate-spin",
          )}
        />
      }
      title={readyCopy.title}
      description={readyCopy.description}
    >
      <PaymentSummary payment={payment} />

      <div className="flex w-full flex-col gap-2 pt-1">
        {payment.status === "paid" ? (
          <>
            <Button
              type="button"
              onClick={() => void handleDownloadInvoice()}
              disabled={downloadingInvoice}
              className="h-10 w-full"
            >
              {downloadingInvoice ? (
                <Loader2Icon aria-hidden="true" className="animate-spin" />
              ) : (
                <DownloadIcon aria-hidden="true" />
              )}
              {downloadingInvoice ? "Generating invoice…" : "Download invoice (PDF)"}
            </Button>
            <Button asChild variant="outline" className="h-10 w-full">
              <Link href="/dashboard/patient">
                <LayoutDashboardIcon aria-hidden="true" />
                Go to patient dashboard
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-10 w-full">
              <Link href="/specialists">
                <StethoscopeIcon aria-hidden="true" />
                Browse specialists
              </Link>
            </Button>
          </>
        ) : null}

        {payment.status === "pending" && showCheckAgain ? (
          <>
            <Button
              type="button"
              onClick={handleCheckAgain}
              className="h-10 w-full"
            >
              <RefreshCwIcon aria-hidden="true" />
              Check status again
            </Button>
            <Button asChild variant="outline" className="h-10 w-full">
              <Link href="/dashboard/patient">
                <LayoutDashboardIcon aria-hidden="true" />
                Go to patient dashboard
              </Link>
            </Button>
          </>
        ) : null}

        {payment.status === "pending" && !showCheckAgain ? (
          <Button asChild variant="outline" className="h-10 w-full">
            <Link href="/dashboard/patient">
              <LayoutDashboardIcon aria-hidden="true" />
              Go to patient dashboard
            </Link>
          </Button>
        ) : null}

        {payment.status === "failed" ? (
          <>
            <Button
              asChild
              className="h-10 w-full bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400"
            >
              <Link href={checkoutHref}>
                <CreditCardIcon aria-hidden="true" />
                Try payment again
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-10 w-full">
              <Link href="/dashboard/patient">
                <LayoutDashboardIcon aria-hidden="true" />
                Go to patient dashboard
              </Link>
            </Button>
          </>
        ) : null}

        {payment.status === "cancelled" ? (
          <>
            <Button
              asChild
              className="h-10 w-full bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400"
            >
              <Link href={checkoutHref}>
                <CreditCardIcon aria-hidden="true" />
                Resume payment
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-10 w-full">
              <Link href="/dashboard/patient">
                <LayoutDashboardIcon aria-hidden="true" />
                Go to patient dashboard
              </Link>
            </Button>
          </>
        ) : null}

        {payment.status === "expired" ? (
          <>
            <Button
              asChild
              className="h-10 w-full bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400"
            >
              <Link href={checkoutHref}>
                <CreditCardIcon aria-hidden="true" />
                Start a new checkout
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-10 w-full">
              <Link href="/dashboard/patient">
                <LayoutDashboardIcon aria-hidden="true" />
                Go to patient dashboard
              </Link>
            </Button>
          </>
        ) : null}
      </div>

      <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheckIcon aria-hidden="true" className="size-3.5" />
        Secured by Stripe. CareSync never stores your card details.
      </p>
    </StatusCard>
  );
}
