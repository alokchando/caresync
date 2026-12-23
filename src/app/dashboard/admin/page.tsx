import type { Metadata } from "next";

import { AdminOverview } from "@/components/admin/admin-overview";
import { AuthGuard } from "@/components/auth/auth-guard";
import { RoleGuard } from "@/components/auth/role-guard";

export const metadata: Metadata = {
  title: "Admin overview",
  description:
    "Platform-wide CareSync analytics for administrators: revenue, users, bookings, top specialties, and transaction audit.",
  robots: { index: false, follow: false },
};

export default function AdminDashboardPage() {
  return (
    <AuthGuard>
      <RoleGuard allowedRoles={["admin"]}>
        <AdminOverview />
      </RoleGuard>
    </AuthGuard>
  );
}
