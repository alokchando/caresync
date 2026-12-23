import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { RoleGuard } from "@/components/auth/role-guard";
import { OperatorPatients } from "@/components/operator/operator-patients";

export const metadata: Metadata = {
  title: "Patient queue",
  description:
    "Review your clinic's patient queue, open charts, progress consultation status, and issue notes and digital prescriptions.",
  robots: { index: false, follow: false },
};

export default function OperatorPatientsPage() {
  return (
    <AuthGuard>
      <RoleGuard allowedRoles={["operator"]}>
        <OperatorPatients />
      </RoleGuard>
    </AuthGuard>
  );
}
