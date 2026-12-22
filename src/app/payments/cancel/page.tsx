import { redirect } from "next/navigation";

import {
  toSearchString,
  type SearchParamsRecord,
} from "@/lib/search-params";

/**
 * Alias for the backend's default `STRIPE_CANCEL_URL`
 * (`<CLIENT_URL>/payments/cancel?session_id=...`). Forwards to the canonical
 * `/payment/cancel` page with the query string intact.
 */
export default async function PaymentsCancelRedirectPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const params = await searchParams;
  redirect(`/payment/cancel${toSearchString(params)}`);
}
