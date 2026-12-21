import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardHome } from "@/components/dashboard/dashboard-home";

export const metadata: Metadata = {
  title: "Operator dashboard",
  description:
    "Your CareSync operator workspace for schedules, patient support, and daily operations.",
  robots: { index: false, follow: false },
};

export default function OperatorDashboardPage() {
  return (
    <AuthGuard>
      <RoleGuard allowedRoles={["operator"]}>
        <DashboardHome role="operator" />
      </RoleGuard>
    </AuthGuard>
  );
}
