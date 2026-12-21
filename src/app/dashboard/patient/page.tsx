import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardHome } from "@/components/dashboard/dashboard-home";

export const metadata: Metadata = {
  title: "Patient dashboard",
  description:
    "Your CareSync patient workspace for appointments, specialists, and care history.",
  robots: { index: false, follow: false },
};

export default function PatientDashboardPage() {
  return (
    <AuthGuard>
      <RoleGuard allowedRoles={["user"]}>
        <DashboardHome role="user" />
      </RoleGuard>
    </AuthGuard>
  );
}
