"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CircleAlertIcon,
  Loader2Icon,
  LogInIcon,
  RefreshCwIcon,
} from "lucide-react";

import { GuardStatusCard } from "@/components/auth/guard-status-card";
import { Button } from "@/components/ui/button";
import {
  buildLoginHref,
  SESSION_UNAVAILABLE_MESSAGE,
  useAuth,
} from "@/lib/auth-client";

/**
 * Protects a route subtree with the hydrated session.
 *
 * - `loading`: shows a status card; children are not rendered
 * - `error`: shows a retry card (does not bounce to login, because the
 *   session could not be verified rather than being absent)
 * - `unauthenticated`: redirects to `/login?next=<current path>`; children
 *   are not rendered while redirecting
 * - `authenticated`: renders children
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status, isPending, refresh } = useAuth();
  const loginHref = buildLoginHref(pathname);
  const isLoading = isPending || status === "loading";

  useEffect(() => {
    // Never redirect while the initial session hydration is still in flight.
    if (isLoading || status !== "unauthenticated") return;

    const currentPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    router.replace(buildLoginHref(currentPath));
  }, [isLoading, router, status]);

  if (status === "authenticated") {
    return <>{children}</>;
  }

  if (status === "error") {
    return (
      <GuardStatusCard
        slot="auth-guard"
        state="error"
        tone="danger"
        role="alert"
        icon={<CircleAlertIcon className="size-5" />}
        title="We couldn't verify your session"
        description={SESSION_UNAVAILABLE_MESSAGE}
      >
        <Button
          type="button"
          className="h-10 w-full"
          onClick={() => void refresh()}
        >
          <RefreshCwIcon aria-hidden="true" />
          Try again
        </Button>
        <Button asChild variant="outline" className="h-10 w-full">
          <Link href={loginHref}>
            <LogInIcon aria-hidden="true" />
            Go to login
          </Link>
        </Button>
      </GuardStatusCard>
    );
  }

  if (status === "unauthenticated") {
    return (
      <GuardStatusCard
        slot="auth-guard"
        state="redirecting"
        icon={<Loader2Icon className="size-5 animate-spin" />}
        title="Taking you to login…"
        description="Sign in to open this page. You'll come right back here after logging in."
      />
    );
  }

  return (
    <GuardStatusCard
      slot="auth-guard"
      state="loading"
      icon={<Loader2Icon className="size-5 animate-spin" />}
      title="Checking your session…"
      description="Just a moment while we confirm who's signed in."
    />
  );
}
