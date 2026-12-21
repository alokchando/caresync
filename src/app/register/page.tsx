import type { Metadata } from "next";
import { Suspense } from "react";

import {
  AuthPageGate,
  AuthPageLoadingCard,
} from "@/components/auth/auth-page-gate";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create account",
  description:
    "Create a CareSync account as a patient or operator to book and manage care.",
};

export default function RegisterPage() {
  return (
    <AuthShell>
      <Suspense fallback={<AuthPageLoadingCard />}>
        <AuthPageGate>
          <RegisterForm />
        </AuthPageGate>
      </Suspense>
    </AuthShell>
  );
}
