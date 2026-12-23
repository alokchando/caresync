import type { Metadata } from "next";

import { AdminDoctors } from "@/components/admin/admin-doctors";
import { AuthGuard } from "@/components/auth/auth-guard";
import { RoleGuard } from "@/components/auth/role-guard";

export const metadata: Metadata = {
  title: "Doctor management",
  description:
    "Review doctor credentials, approve or reject profiles, manage badges, suspensions, and linked account roles.",
  robots: { index: false, follow: false },
};

export default function AdminDoctorsPage() {
  return (
    <AuthGuard>
      <RoleGuard allowedRoles={["admin"]}>
        <AdminDoctors />
      </RoleGuard>
    </AuthGuard>
  );
}
