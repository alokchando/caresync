import type { Metadata } from "next";

import { PatientAppointments } from "@/components/appointments/patient-appointments";
import { AuthGuard } from "@/components/auth/auth-guard";
import { RoleGuard } from "@/components/auth/role-guard";

export const metadata: Metadata = {
  title: "My appointments",
  description:
    "Track pending, confirmed, completed, and cancelled CareSync appointments and cancel pending bookings.",
  robots: { index: false, follow: false },
};

export default function PatientAppointmentsPage() {
  return (
    <AuthGuard>
      <RoleGuard allowedRoles={["user"]}>
        <PatientAppointments />
      </RoleGuard>
    </AuthGuard>
  );
}
