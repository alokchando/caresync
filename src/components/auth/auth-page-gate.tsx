"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutDashboardIcon, Loader2Icon } from "lucide-react";

import { AuthCard } from "@/components/auth/auth-card";
import { RoleBadge } from "@/components/layout/role-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  getDashboardHref,
  getInitials,
  useAuth,
} from "@/lib/auth-client";

export function AuthPageLoadingCard() {
  return (
    <AuthCard
      role="status"
      aria-live="polite"
      className="flex min-h-[360px] flex-col items-center justify-center gap-3 p-6 text-center sm:p-8"
    >
      <Loader2Icon
        aria-hidden="true"
        className="size-5 animate-spin text-muted-foreground"
      />
      <div className="space-y-1">
        <p className="text-sm font-medium">Checking your session…</p>
        <p className="text-xs text-muted-foreground">
          Just a moment while we see if you are already signed in.
        </p>
      </div>
    </AuthCard>
  );
}

/**
 * Wraps the login/register forms:
 * - shows a small status card while the Better Auth session is checked
 * - redirects visitors who are already signed in to their role dashboard
 */
export function AuthPageGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, isPending } = useAuth();

  useEffect(() => {
    if (!isPending && user) {
      router.replace(getDashboardHref(user.role));
    }
  }, [isPending, router, user]);

  if (isPending) {
    return <AuthPageLoadingCard />;
  }

  if (user) {
    const dashboardHref = getDashboardHref(user.role);

    return (
      <AuthCard className="p-6 sm:p-8">
        <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 text-center">
          <Avatar size="lg" className="size-14">
            <AvatarImage src={user.image ?? undefined} alt="" />
            <AvatarFallback className="text-base font-medium">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>

          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight">
              You&apos;re already signed in
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Signed in as{" "}
              <span className="font-medium text-foreground">{user.name}</span>
              {user.email ? ` (${user.email})` : ""}.
            </p>
          </div>

          <RoleBadge role={user.role} />

          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2Icon
              aria-hidden="true"
              className="size-3.5 animate-spin"
            />
            Taking you to your dashboard…
          </p>

          <Button asChild className="h-10 w-full">
            <Link href={dashboardHref}>
              <LayoutDashboardIcon aria-hidden="true" />
              Go to dashboard
            </Link>
          </Button>

          <p className="text-xs leading-relaxed text-muted-foreground">
            Need a different account? Use Logout in the account menu, then log
            in again.
          </p>
        </div>
      </AuthCard>
    );
  }

  return <>{children}</>;
}
