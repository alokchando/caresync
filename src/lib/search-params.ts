/** Helpers for reading and forwarding Next.js page `searchParams`. */

export type SearchParamsRecord = Record<string, string | string[] | undefined>;

/** Returns the first non-empty string value for a query parameter. */
export function getFirstParam(
  value: string | string[] | undefined,
): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed ? trimmed : null;
}

/** Serializes a `searchParams` record back into `?a=1&b=2` (or `""`). */
export function toSearchString(params: SearchParamsRecord): string {
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") {
      query.set(key, value);
    } else if (Array.isArray(value)) {
      for (const item of value) query.append(key, item);
    }
  }

  const search = query.toString();
  return search ? `?${search}` : "";
}
