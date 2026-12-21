import type { Metadata } from "next";
import { Suspense } from "react";

import {
  AuthPageGate,
  AuthPageLoadingCard,
} from "@/components/auth/auth-page-gate";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Log in",
  description:
    "Log in to your CareSync account to manage appointments, schedules, and care.",
};

export default function LoginPage() {
  return (
    <AuthShell>
      <Suspense fallback={<AuthPageLoadingCard />}>
        <AuthPageGate>
          <LoginForm />
        </AuthPageGate>
      </Suspense>
    </AuthShell>
  );
}
