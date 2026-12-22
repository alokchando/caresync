import type { Metadata } from "next";

import { DoctorProfile } from "@/components/specialists/doctor-profile";

export const metadata: Metadata = {
  title: "Specialist profile",
  description:
    "View a specialist's credentials, consultation fee, In-Person and Online consultation modes, live available slots, and reserve an appointment.",
};

export default async function SpecialistDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <DoctorProfile key={id} doctorId={id} />;
}
