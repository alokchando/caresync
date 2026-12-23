"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { HomeIcon, Loader2Icon, ShieldAlertIcon } from "lucide-react";
import { toast } from "sonner";

import { AuthGuard } from "@/components/auth/auth-guard";
import { GuardStatusCard } from "@/components/auth/guard-status-card";
import { Button } from "@/components/ui/button";
import {
  getDashboardHref,
  getRoleLabel,
  useAuth,
  type UserRole,
} from "@/lib/auth-client";

type RoleGuardProps = {
  /** Roles allowed to see the wrapped content. */
  allowedRoles: readonly UserRole[];
  children: ReactNode;
};

function formatRoleList(roles: readonly UserRole[]): string {
  return roles.map((role) => getRoleLabel(role).toLowerCase()).join(" or ");
}

function normalizePathname(pathname: string): string {
  if (pathname.length <= 1) return pathname;
  return pathname.replace(/\/+$/, "");
}

/**
 * Restricts content to the given roles. Wrapped in `AuthGuard`, so it is safe
 * to use on its own or nested inside another `AuthGuard`.
 *
 * Authenticated users with the wrong role get a Sonner toast and are sent to
 * their own dashboard. If they are already on their own dashboard the guard
 * shows a status card instead of redirecting (preventing a redirect loop).
 */
export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  return (
    <AuthGuard>
      <RoleGuardContent allowedRoles={allowedRoles}>
        {children}
      </RoleGuardContent>
    </AuthGuard>
  );
}

function RoleGuardContent({ allowedRoles, children }: RoleGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, status, isPending } = useAuth();
  const notifiedForRef = useRef<string | null>(null);
  const isSessionReady = status === "authenticated" && !isPending;

  const isAllowed = Boolean(
    isSessionReady && user && allowedRoles.includes(user.role),
  );
  const ownDashboardHref =
    isSessionReady && user ? getDashboardHref(user.role) : null;
  const isOnOwnDashboard = Boolean(
    ownDashboardHref && normalizePathname(pathname) === ownDashboardHref,
  );
  const shouldRedirect = Boolean(
    isSessionReady &&
      user &&
      ownDashboardHref &&
      !isAllowed &&
      !isOnOwnDashboard,
  );

  useEffect(() => {
    // Wait for session hydration before deciding to redirect to a dashboard.
    if (!isSessionReady || !user || !ownDashboardHref) return;

    if (!shouldRedirect) {
      if (isAllowed) notifiedForRef.current = null;
      return;
    }

    if (notifiedForRef.current !== ownDashboardHref) {
      notifiedForRef.current = ownDashboardHref;
      toast.warning("You don't have access to that page", {
        id: "role-guard-redirect",
        description: `Taking you to your ${getRoleLabel(user.role)} dashboard.`,
      });
    }

    router.replace(ownDashboardHref);
  }, [
    isAllowed,
    isSessionReady,
    ownDashboardHref,
    router,
    shouldRedirect,
    user,
  ]);

  // AuthGuard above handles unauthenticated, loading, and unavailable states.
  // Never make a role decision until hydration has completed.
  if (!isSessionReady || !user) return null;

  if (isAllowed) {
    return <>{children}</>;
  }

  if (shouldRedirect && ownDashboardHref) {
    return (
      <GuardStatusCard
        slot="role-guard"
        state="redirecting"
        tone="warning"
        icon={<Loader2Icon className="size-5 animate-spin" />}
        title="You don't have access to this page"
        description={`This area is for ${formatRoleList(allowedRoles)} accounts. Taking you to your ${getRoleLabel(user.role)} dashboard…`}
      >
        <Button asChild variant="outline" className="h-10 w-full">
          <Link href={ownDashboardHref}>Go to my dashboard</Link>
        </Button>
      </GuardStatusCard>
    );
  }

  // Loop guard: already on the user's own dashboard but their role still isn't
  // allowed here. Redirecting would target the current URL again, so show a
  // static status card instead.
  return (
    <GuardStatusCard
      slot="role-guard"
      state="restricted"
      tone="warning"
      role="alert"
      icon={<ShieldAlertIcon className="size-5" />}
      title="This page isn't available for your role"
      description={`Your ${getRoleLabel(user.role)} account can't open this dashboard. Head back home to continue exploring CareSync.`}
    >
      <Button asChild variant="outline" className="h-10 w-full">
        <Link href="/">
          <HomeIcon aria-hidden="true" />
          Back to home
        </Link>
      </Button>
    </GuardStatusCard>
  );
}
