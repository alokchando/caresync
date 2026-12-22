import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { RoleGuard } from "@/components/auth/role-guard";
import { OperatorSlots } from "@/components/operator/operator-slots";

export const metadata: Metadata = {
  title: "Consultation slots",
  description:
    "Create, edit, and remove consultation slots for your CareSync operator schedule.",
  robots: { index: false, follow: false },
};

export default function OperatorSlotsPage() {
  return (
    <AuthGuard>
      <RoleGuard allowedRoles={["operator"]}>
        <OperatorSlots />
      </RoleGuard>
    </AuthGuard>
  );
}
