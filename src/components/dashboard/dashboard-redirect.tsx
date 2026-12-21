"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2Icon } from "lucide-react";

import { AuthGuard } from "@/components/auth/auth-guard";
import { GuardStatusCard } from "@/components/auth/guard-status-card";
import { getDashboardHref, useAuth } from "@/lib/auth-client";

/**
 * `/dashboard` has no content of its own: authenticated visitors are sent to
 * the dashboard that matches their role. Unauthenticated visitors are handled
 * by `AuthGuard` (redirect to `/login?next=/dashboard`).
 */
export function DashboardRedirect() {
  return (
    <AuthGuard>
      <RedirectToRoleDashboard />
    </AuthGuard>
  );
}

function RedirectToRoleDashboard() {
  const router = useRouter();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      router.replace(getDashboardHref(user.role));
    }
  }, [router, user]);

  return (
    <GuardStatusCard
      slot="dashboard-redirect"
      state="redirecting"
      icon={<Loader2Icon className="size-5 animate-spin" />}
      title="Opening your dashboard…"
      description="Taking you to the workspace that matches your role."
    />
  );
}
