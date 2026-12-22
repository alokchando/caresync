import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { RoleGuard } from "@/components/auth/role-guard";
import { PatientDashboard } from "@/components/dashboard/patient-dashboard";

export const metadata: Metadata = {
  title: "Patient dashboard",
  description:
    "Your CareSync patient workspace for appointments, payment history, invoices, and saved specialists.",
  robots: { index: false, follow: false },
};

export default function PatientDashboardPage() {
  return (
    <AuthGuard>
      <RoleGuard allowedRoles={["user"]}>
        <PatientDashboard />
      </RoleGuard>
    </AuthGuard>
  );
}
