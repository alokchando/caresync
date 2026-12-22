"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  CircleAlertIcon,
  CreditCardIcon,
  LayoutDashboardIcon,
  Loader2Icon,
  LockIcon,
  LogInIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { toast } from "sonner";

import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { ApiError, getApiErrorCode } from "@/lib/api-client";
import { buildLoginHref } from "@/lib/auth-shared";
import { createCheckoutSession, type CheckoutResponse } from "@/lib/payments";
import { cn } from "@/lib/utils";

const APPOINTMENT_ID_PATTERN = /^[a-f0-9]{24}$/i;

type CheckoutErrorState = {
  title: string;
  description: string;
  tone: "danger" | "warning";
  action: "retry" | "login" | "none";
};

type CheckoutState =
  | { kind: "redirecting"; checkoutUrl?: string }
  | { kind: "error"; error: CheckoutErrorState };

const TONE_STYLES: Record<CheckoutErrorState["tone"], string> = {
  danger: "bg-destructive/10 text-destructive",
  warning:
    "bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
};

const INVALID_ID_ERROR: CheckoutErrorState = {
  title: "Invalid checkout link",
  description:
    "This checkout link doesn't look right. Return to your patient dashboard to review your appointments and try again.",
  tone: "danger",
  action: "none",
};

function describeCheckoutError(error: unknown): CheckoutErrorState {
  const code = getApiErrorCode(error);
  const status = error instanceof ApiError ? error.status : null;

  if (code === "STRIPE_NOT_CONFIGURED" || status === 503) {
    return {
      title: "Online payment isn't available yet",
      description:
        "Your appointment is reserved, but secure online payment isn't configured on this server. Please contact the clinic or try again later from your patient dashboard.",
      tone: "warning",
      action: "none",
    };
  }

  if (code === "STRIPE_ERROR" || status === 502) {
    return {
      title: "Couldn't start secure checkout",
      description:
        "Your appointment is still reserved. We couldn't create the Stripe payment page right now. Please try again.",
      tone: "danger",
      action: "retry",
    };
  }

  if (code === "ALREADY_PAID") {
    return {
      title: "This appointment is already paid",
      description:
        "No further payment is needed for this appointment. You can review it from your patient dashboard.",
      tone: "warning",
      action: "none",
    };
  }

  if (code === "APPOINTMENT_NOT_PAYABLE") {
    return {
      title: "This appointment can't be paid",
      description:
        "Only pending or confirmed appointments can be paid. It may have been cancelled or completed already.",
      tone: "warning",
      action: "none",
    };
  }

  if (code === "CHECKOUT_IN_PROGRESS") {
    return {
      title: "Checkout is already being prepared",
      description:
        "A secure checkout session is being created for this appointment. Please try again in a moment.",
      tone: "warning",
      action: "retry",
    };
  }

  if (code === "FEE_NOT_CONFIGURED") {
    return {
      title: "Consultation fee unavailable",
      description:
        "This appointment can't be paid online because the specialist's consultation fee isn't configured correctly. Please contact the clinic for help.",
      tone: "warning",
      action: "none",
    };
  }

  if (
    code === "APPOINTMENT_NOT_FOUND" ||
    code === "DOCTOR_NOT_FOUND" ||
    status === 404
  ) {
    return {
      title: "Appointment not found",
      description:
        "We couldn't find this appointment or the specialist profile needed for payment. The link may be incorrect, or the appointment may have been removed.",
      tone: "danger",
      action: "none",
    };
  }

  if (code === "FORBIDDEN" || status === 403) {
    return {
      title: "You can't pay for this appointment",
      description:
        "Only the patient who booked this appointment can complete its payment.",
      tone: "danger",
      action: "none",
    };
  }

  if (
    code === "INVALID_ID" ||
    code === "VALIDATION_ERROR" ||
    status === 400
  ) {
    return {
      title: "Invalid checkout link",
      description:
        "This checkout link doesn't look right. Return to your patient dashboard to review your appointments.",
      tone: "danger",
      action: "none",
    };
  }

  return {
    title: "Couldn't start secure checkout",
    description:
      "Your appointment is still reserved. Check your connection and try again, or complete payment later from your patient dashboard.",
    tone: "danger",
    action: "retry",
  };
}

/**
 * Creates (or reuses) a Stripe Checkout Session for an appointment and sends
 * the browser to Stripe. The request is cached across React Strict Mode effect
 * re-runs so the backend only sees one checkout attempt per retry.
 */
export function CheckoutRedirect({ appointmentId }: { appointmentId: string }) {
  const router = useRouter();
  const validId = APPOINTMENT_ID_PATTERN.test(appointmentId);
  const currentPath = `/checkout/${appointmentId}`;

  const [state, setState] = useState<CheckoutState>(() =>
    validId
      ? { kind: "redirecting" }
      : { kind: "error", error: INVALID_ID_ERROR },
  );
  const [reloadKey, setReloadKey] = useState(0);
  const requestRef = useRef<{
    key: string;
    promise: Promise<CheckoutResponse>;
  } | null>(null);

  useEffect(() => {
    if (!validId) return;

    let active = true;

    const requestKey = `${appointmentId}:${reloadKey}`;
    let entry = requestRef.current;
    if (!entry || entry.key !== requestKey) {
      entry = {
        key: requestKey,
        promise: createCheckoutSession(appointmentId),
      };
      requestRef.current = entry;
    }

    entry.promise
      .then((response) => {
        if (!active) return;
        setState({ kind: "redirecting", checkoutUrl: response.checkoutUrl });
        window.location.replace(response.checkoutUrl);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (requestRef.current?.key === requestKey) {
          requestRef.current = null;
        }
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          toast.error("Session expired", {
            description: "Please sign in again to complete your payment.",
          });
          setState({
            kind: "error",
            error: {
              title: "Session expired",
              description:
                "Sign in again to return to secure checkout. Your appointment is still reserved.",
              tone: "warning",
              action: "login",
            },
          });
          router.replace(buildLoginHref(currentPath));
          return;
        }

        setState({ kind: "error", error: describeCheckoutError(error) });
      });

    return () => {
      active = false;
    };
  }, [appointmentId, currentPath, reloadKey, router, validId]);

  function handleRetry() {
    requestRef.current = null;
    setState({ kind: "redirecting" });
    setReloadKey((key) => key + 1);
  }

  if (state.kind === "redirecting") {
    return (
      <div className="flex flex-1 flex-col bg-gradient-to-b from-emerald-50/60 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
        <section className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-12 sm:px-6">
          <AuthCard
            role="status"
            aria-live="polite"
            className="w-full p-6 sm:p-8"
          >
            <div className="flex flex-col items-center gap-4 text-center">
              <span
                aria-hidden="true"
                className="flex size-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
              >
                <Loader2Icon className="size-5 animate-spin" />
              </span>

              <div className="space-y-1.5">
                <h1 className="text-xl font-semibold tracking-tight">
                  {state.checkoutUrl
                    ? "Taking you to secure checkout…"
                    : "Preparing secure checkout…"}
                </h1>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {state.checkoutUrl
                    ? "If you aren't redirected automatically, continue to Stripe below."
                    : "Creating your Stripe Checkout session. You'll pay securely and return here for confirmation."}
                </p>
              </div>

              {state.checkoutUrl ? (
                <Button asChild className="h-10 w-full">
                  <a href={state.checkoutUrl}>
                    <CreditCardIcon aria-hidden="true" />
                    Continue to Stripe checkout
                  </a>
                </Button>
              ) : null}

              <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                <LockIcon aria-hidden="true" className="size-3.5" />
                Payments are processed securely by Stripe. CareSync never
                stores your card details.
              </p>
            </div>
          </AuthCard>
        </section>
      </div>
    );
  }

  const { error } = state;
  const Icon =
    error.tone === "danger" ? CircleAlertIcon : TriangleAlertIcon;

  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-emerald-50/60 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
      <section className="mx-auto flex w-full max-w-2xl flex-1 items-center justify-center px-4 py-12 sm:px-6">
        <AuthCard
          role="alert"
          aria-live="assertive"
          className="w-full p-6 sm:p-8"
        >
          <div className="flex flex-col items-center gap-4 text-center">
            <span
              aria-hidden="true"
              className={cn(
                "flex size-12 items-center justify-center rounded-2xl",
                TONE_STYLES[error.tone],
              )}
            >
              <Icon className="size-5" />
            </span>

            <div className="space-y-1.5">
              <h1 className="text-xl font-semibold tracking-tight">
                {error.title}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {error.description}
              </p>
            </div>

            <div className="flex w-full flex-col gap-2 pt-1">
              {error.action === "retry" ? (
                <Button
                  type="button"
                  onClick={handleRetry}
                  className="h-10 w-full"
                >
                  <RefreshCwIcon aria-hidden="true" />
                  Try again
                </Button>
              ) : null}

              {error.action === "login" ? (
                <Button asChild className="h-10 w-full">
                  <Link href={buildLoginHref(currentPath)}>
                    <LogInIcon aria-hidden="true" />
                    Sign in again
                  </Link>
                </Button>
              ) : null}

              <Button
                asChild
                variant={error.action === "none" ? "default" : "outline"}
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

            <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheckIcon aria-hidden="true" className="size-3.5" />
              Payments are handled securely by Stripe.
            </p>
          </div>
        </AuthCard>
      </section>
    </div>
  );
}
