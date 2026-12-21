/**
 * Shared constants and URL helpers for specialist search.
 *
 * The home hero search bar routes to `/specialists?q=<specialty>&city=<city>`.
 * Both parameters are always present (empty when not provided) so the
 * specialists page can treat them uniformly.
 */

export const SPECIALTY_SUGGESTIONS = [
  "Cardiology",
  "Dermatology",
  "Pediatrics",
  "Orthopedics",
  "Neurology",
  "Gynecology",
  "ENT",
  "Ophthalmology",
  "Dentistry",
  "General Medicine",
] as const;

export const CITY_SUGGESTIONS = [
  "Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Barishal",
  "Rangpur",
  "Mymensingh",
] as const;

export type SpecialistSearchQuery = {
  specialty?: string | null;
  city?: string | null;
};

/**
 * Builds `/specialists?q=<specialty>&city=<city>`. Trims both values and keeps
 * both params in the URL even when they are empty.
 */
export function buildSpecialistsHref({
  specialty,
  city,
}: SpecialistSearchQuery = {}): string {
  const params = new URLSearchParams({
    q: (specialty ?? "").trim(),
    city: (city ?? "").trim(),
  });

  return `/specialists?${params.toString()}`;
}
