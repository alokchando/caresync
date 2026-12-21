import type { Metadata } from "next";

import { DashboardRedirect } from "@/components/dashboard/dashboard-redirect";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Open the CareSync workspace that matches your role.",
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return <DashboardRedirect />;
}
