import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { CheckoutRedirect } from "@/components/payments/checkout-redirect";

export const metadata: Metadata = {
  title: "Secure checkout",
  description:
    "Redirecting you to Stripe Checkout to complete payment for your CareSync appointment.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ appointmentId: string }>;
}) {
  const { appointmentId } = await params;

  return (
    <AuthGuard>
      <CheckoutRedirect key={appointmentId} appointmentId={appointmentId} />
    </AuthGuard>
  );
}
