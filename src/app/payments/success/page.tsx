import { redirect } from "next/navigation";

import {
  toSearchString,
  type SearchParamsRecord,
} from "@/lib/search-params";

/**
 * Alias for the backend's default `STRIPE_SUCCESS_URL`
 * (`<CLIENT_URL>/payments/success?session_id=...`). Forwards to the canonical
 * `/payment/success` page with the query string intact.
 */
export default async function PaymentsSuccessRedirectPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const params = await searchParams;
  redirect(`/payment/success${toSearchString(params)}`);
}
