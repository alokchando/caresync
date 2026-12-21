import type { Metadata } from "next";
import { Suspense } from "react";

import { AuthPageLoadingCard } from "@/components/auth/auth-page-gate";
import { AuthShell } from "@/components/auth/auth-shell";
import { OAuthCallback } from "@/components/auth/oauth-callback";

export const metadata: Metadata = {
  title: "Signing in",
  description: "Completing your Google sign-in to CareSync.",
  robots: { index: false, follow: false },
};

export default function AuthCallbackPage() {
  return (
    <AuthShell>
      <Suspense fallback={<AuthPageLoadingCard />}>
        <OAuthCallback />
      </Suspense>
    </AuthShell>
  );
}
