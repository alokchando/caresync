import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { PaymentResult } from "@/components/payments/payment-result";
import { getFirstParam, type SearchParamsRecord } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Payment cancelled",
  description:
    "Your CareSync checkout was cancelled without a charge. Resume payment for your reserved appointment.",
  robots: { index: false, follow: false },
};

export default async function PaymentCancelPage({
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
        outcome="cancel"
        sessionId={sessionId}
        bookingRef={bookingRef}
      />
    </AuthGuard>
  );
}
