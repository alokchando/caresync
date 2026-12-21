"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { MapPinIcon, SearchIcon, StethoscopeIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  CITY_SUGGESTIONS,
  SPECIALTY_SUGGESTIONS,
  buildSpecialistsHref,
} from "@/lib/specialists";

/**
 * Specialty + city search bar.
 *
 * Submits to `/specialists?q=<specialty>&city=<city>` through the Next router.
 * The form keeps a native GET `action` so it still works without JavaScript.
 */
export function SpecialtySearchForm() {
  const router = useRouter();
  const [specialty, setSpecialty] = useState("");
  const [city, setCity] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push(buildSpecialistsHref({ specialty, city }));
  }

  return (
    <form
      action="/specialists"
      method="get"
      role="search"
      aria-label="Find a specialist by specialty and city"
      onSubmit={handleSubmit}
      className="rounded-3xl border border-border/70 bg-card/90 p-2 shadow-xl shadow-emerald-950/5 backdrop-blur supports-[backdrop-filter]:bg-card/80 dark:shadow-black/30"
    >
      <div className="grid gap-1.5 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)_auto] sm:items-stretch">
        <div className="flex items-center gap-3 rounded-2xl px-3.5 py-2.5 transition-colors focus-within:bg-muted/50 sm:py-3">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
          >
            <StethoscopeIcon className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <label
              htmlFor="hero-specialty"
              className="block cursor-pointer text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"
            >
              Specialty
            </label>
            <input
              id="hero-specialty"
              name="q"
              type="text"
              value={specialty}
              onChange={(event) => setSpecialty(event.target.value)}
              list="hero-specialty-options"
              placeholder="Cardiology"
              autoComplete="off"
              enterKeyHint="search"
              className="mt-0.5 h-6 w-full border-0 bg-transparent p-0 text-sm font-medium text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground"
            />
          </div>
          <datalist id="hero-specialty-options">
            {SPECIALTY_SUGGESTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </div>

        <div className="flex items-center gap-3 rounded-2xl border-t border-border/60 px-3.5 py-2.5 transition-colors focus-within:bg-muted/50 sm:border-t-0 sm:border-l sm:py-3">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/10 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300"
          >
            <MapPinIcon className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <label
              htmlFor="hero-city"
              className="block cursor-pointer text-[11px] font-semibold tracking-wide text-muted-foreground uppercase"
            >
              City
            </label>
            <input
              id="hero-city"
              name="city"
              type="text"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              list="hero-city-options"
              placeholder="Dhaka"
              autoComplete="off"
              enterKeyHint="search"
              className="mt-0.5 h-6 w-full border-0 bg-transparent p-0 text-sm font-medium text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground"
            />
          </div>
          <datalist id="hero-city-options">
            {CITY_SUGGESTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </div>

        <Button
          type="submit"
          size="lg"
          className="h-12 rounded-2xl px-5 text-sm font-semibold sm:h-auto sm:min-h-14"
        >
          <SearchIcon aria-hidden="true" />
          Search
        </Button>
      </div>
    </form>
  );
}
