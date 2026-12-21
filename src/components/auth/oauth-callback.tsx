"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleAlertIcon, Loader2Icon, LogInIcon } from "lucide-react";

import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { getDashboardHref, useAuth } from "@/lib/auth-client";

const SESSION_TIMEOUT_MS = 10_000;

/**
 * Landing point after Google OAuth. Better Auth has already created the
 * session cookie; this page waits for the client session and sends the user
 * to the dashboard that matches their role.
 */
export function OAuthCallback() {
  const router = useRouter();
  const { user, isPending } = useAuth();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!isPending && user) {
      router.replace(getDashboardHref(user.role));
      router.refresh();
    }
  }, [isPending, router, user]);

  useEffect(() => {
    const timer = window.setTimeout(() => setTimedOut(true), SESSION_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const hasFailed = timedOut || (!isPending && !user);

  if (hasFailed) {
    return (
      <AuthCard className="p-6 sm:p-8">
        <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <CircleAlertIcon aria-hidden="true" className="size-5" />
          </span>
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight">
              We couldn&apos;t finish signing you in
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Your Google sign-in may have expired, or the session cookie
              couldn&apos;t be set. Go back to login and try again.
            </p>
          </div>
          <Button asChild className="h-10 w-full">
            <Link href="/login">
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
