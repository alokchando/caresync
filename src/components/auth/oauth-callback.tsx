"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CircleAlertIcon, Loader2Icon, LogInIcon, RefreshCwIcon } from "lucide-react";

import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import {
  buildLoginHref,
  resolvePostAuthRedirect,
  sanitizeNextPath,
  SESSION_UNAVAILABLE_MESSAGE,
  useAuth,
} from "@/lib/auth-client";

const SESSION_TIMEOUT_MS = 10_000;

/**
 * Landing point after Google OAuth. Better Auth has already created the
 * session cookie; this page waits for the hydrated session and sends the user
 * to their intended destination (a safe `?next=` path) or to the dashboard
 * that matches their role.
 */
export function OAuthCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, status, refresh } = useAuth();
  const [timedOut, setTimedOut] = useState(false);

  const safeNext = sanitizeNextPath(searchParams.get("next"));
  const loginHref = buildLoginHref(safeNext);

  useEffect(() => {
    if (status === "authenticated" && user) {
      router.replace(resolvePostAuthRedirect(user.role, safeNext));
      router.refresh();
    }
  }, [router, safeNext, status, user]);

  useEffect(() => {
    const timer = window.setTimeout(() => setTimedOut(true), SESSION_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const hasFailed =
    !user && (timedOut || status === "unauthenticated" || status === "error");
  const sessionUnavailable = status === "error";

  if (hasFailed) {
    return (
      <AuthCard className="p-6 sm:p-8">
        <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <CircleAlertIcon aria-hidden="true" className="size-5" />
          </span>
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight">
              {sessionUnavailable
                ? "We couldn't confirm your sign-in"
                : "We couldn't finish signing you in"}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {sessionUnavailable
                ? SESSION_UNAVAILABLE_MESSAGE
                : "Your Google sign-in may have expired, or the session cookie couldn't be set. Go back to login and try again."}
            </p>
          </div>
          {sessionUnavailable ? (
            <Button
              type="button"
              className="h-10 w-full"
              onClick={() => void refresh()}
            >
              <RefreshCwIcon aria-hidden="true" />
              Try again
            </Button>
          ) : null}
          <Button
            asChild
            variant={sessionUnavailable ? "outline" : "default"}
            className="h-10 w-full"
          >
            <Link href={loginHref}>
              <LogInIcon aria-hidden="true" />
              Back to login
            </Link>
          </Button>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      role="status"
      aria-live="polite"
      className="p-6 sm:p-8"
    >
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
          <Loader2Icon aria-hidden="true" className="size-5 animate-spin" />
        </span>
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold tracking-tight">
            Completing sign-in…
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Hang tight while we confirm your Google account and open your
            dashboard.
          </p>
        </div>
      </div>
    </AuthCard>
  );
}
