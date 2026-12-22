import { redirect } from "next/navigation";

import {
  toSearchString,
  type SearchParamsRecord,
} from "@/lib/search-params";

/** Alias for `/payment/fail` with the query string intact. */
export default async function PaymentsFailRedirectPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const params = await searchParams;
  redirect(`/payment/fail${toSearchString(params)}`);
}
