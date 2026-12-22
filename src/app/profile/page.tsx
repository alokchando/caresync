import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { ProfileEditor } from "@/components/profile/profile-editor";

export const metadata: Metadata = {
  title: "Your profile",
  description:
    "Update your CareSync profile name, bio, phone number, and avatar photo.",
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return (
    <AuthGuard>
      <ProfileEditor />
    </AuthGuard>
  );
}
