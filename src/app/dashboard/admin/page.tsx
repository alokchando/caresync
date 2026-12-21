import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardHome } from "@/components/dashboard/dashboard-home";

export const metadata: Metadata = {
  title: "Admin dashboard",
  description:
    "Your CareSync admin workspace for users, clinic analytics, and platform oversight.",
  robots: { index: false, follow: false },
};

export default function AdminDashboardPage() {
  return (
    <AuthGuard>
      <RoleGuard allowedRoles={["admin"]}>
        <DashboardHome role="admin" />
      </RoleGuard>
    </AuthGuard>
  );
}
