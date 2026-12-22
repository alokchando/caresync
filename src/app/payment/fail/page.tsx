import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth/auth-guard";
import { PaymentResult } from "@/components/payments/payment-result";
import { getFirstParam, type SearchParamsRecord } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Payment failed",
  description:
    "Review the failed CareSync appointment payment and retry secure checkout.",
  robots: { index: false, follow: false },
};

export default async function PaymentFailPage({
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
        outcome="fail"
        sessionId={sessionId}
        bookingRef={bookingRef}
      />
    </AuthGuard>
  );
}
