import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { RoleGuard } from "@/components/auth/role-guard";
import { OperatorAnalyticsView } from "@/components/operator/operator-analytics";

export const metadata: Metadata = {
  title: "Operator analytics",
  description:
    "Track your clinic's revenue, monthly appointment volume, and patient rating.",
  robots: { index: false, follow: false },
};

export default function OperatorAnalyticsPage() {
  return (
    <AuthGuard>
      <RoleGuard allowedRoles={["operator"]}>
        <OperatorAnalyticsView />
      </RoleGuard>
    </AuthGuard>
  );
}
