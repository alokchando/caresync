import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { PaymentResult } from "@/components/payments/payment-result";
import { getFirstParam, type SearchParamsRecord } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Payment confirmation",
  description:
    "Confirming your CareSync appointment payment with Stripe and our payment server.",
  robots: { index: false, follow: false },
};

export default async function PaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const params = await searchParams;
  const sessionId =
    getFirstParam(params.session_id) ?? getFirstParam(params.sessionId);
  const bookingRef = getFirstParam(params.bookingRef);

  return (
    <AuthGuard>
      <PaymentResult
        key={`${sessionId ?? ""}:${bookingRef ?? ""}`}
        outcome="success"
        sessionId={sessionId}
        bookingRef={bookingRef}
      />
    </AuthGuard>
  );
}
