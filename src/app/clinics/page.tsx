import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BotIcon,
  Building2Icon,
  MapPinIcon,
  StethoscopeIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { CARE_DEPARTMENTS, PARTNER_CENTERS } from "@/lib/care-directory";
import { buildSpecialistsHref } from "@/lib/specialists";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Clinics & departments",
  description:
    "Browse all 12 CareSync care departments and partner hospitals, clinics, and diagnostic centers across Bangladesh, then find a specialist by department or city.",
};

const PARTNER_CITY_COUNT = new Set(
  PARTNER_CENTERS.map((center) => center.city),
).size;

const CLINIC_FACTS = [
  { value: String(CARE_DEPARTMENTS.length), label: "Care departments" },
  { value: String(PARTNER_CENTERS.length), label: "Partner centers" },
  { value: String(PARTNER_CITY_COUNT), label: "Partner cities" },
];

export default function ClinicsPage() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Hero */}
      <section
        aria-labelledby="clinics-title"
        className="relative isolate overflow-hidden border-b border-border/60 bg-gradient-to-b from-emerald-50/80 via-background to-background dark:from-emerald-950/25 dark:via-background dark:to-background"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
        >
          <div className="absolute -top-24 left-1/2 size-96 -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-400/10" />
          <div className="absolute right-0 bottom-0 size-72 rounded-full bg-teal-500/10 blur-3xl dark:bg-teal-400/10" />
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:bg-emerald-400/10 dark:text-emerald-300">
              <Building2Icon aria-hidden="true" className="size-3.5" />
              Clinics &amp; departments
            </span>
            <h1
              id="clinics-title"
              className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-5xl"
            >
              Specialist care across departments and partner clinics
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Browse every CareSync care department or find a partner hospital,
              clinic, or diagnostic center near you. Every specialist profile is
              reviewed before it appears in search, and consultation fees are
              shown up front.
            </p>
          </div>

          <dl className="mt-10 grid gap-3 sm:grid-cols-3">
            {CLINIC_FACTS.map((fact) => (
              <div
                key={fact.label}
                className="rounded-2xl border border-border/70 bg-card/80 p-4 text-card-foreground shadow-xs backdrop-blur-sm"
              >
                <dt className="text-sm text-muted-foreground">{fact.label}</dt>
                <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-300">
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>

          <nav
            aria-label="Clinics and departments sections"
            className="mt-8 flex flex-wrap gap-2"
          >
            {[
              { href: "#departments", label: "Care departments" },
              { href: "#partner-centers", label: "Partner centers" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full border border-border/70 bg-background px-3.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-emerald-600/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-sm"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </section>

      {/* Departments */}
      <section
        id="departments"
        aria-labelledby="clinics-departments-title"
        className="scroll-mt-20 border-b border-border/60"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
              Care departments
            </p>
            <h2
              id="clinics-departments-title"
              className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
            >
              Browse care by department
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Choose a department to see verified specialists, compare
              consultation fees, and find a time that works for you.
            </p>
          </div>

          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CARE_DEPARTMENTS.map(
              ({ name, description, icon: Icon, iconClassName }) => (
                <li key={name}>
                  <Link
                    href={`/specialists?department=${encodeURIComponent(name)}`}
                    className="group flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-600/30 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-11 items-center justify-center rounded-xl",
                          iconClassName,
                        )}
                      >
                        <Icon className="size-5" />
                      </span>
                      <ArrowUpRightIcon
                        aria-hidden="true"
                        className="size-4 text-muted-foreground transition-colors group-hover:text-emerald-600 dark:group-hover:text-emerald-400"
                      />
                    </div>
                    <h3 className="mt-4 text-base font-semibold tracking-tight">
                      {name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                      Find specialists
                    </span>
                  </Link>
                </li>
              ),
            )}
          </ul>
        </div>
      </section>

      {/* Partner centers */}
      <section
        id="partner-centers"
        aria-labelledby="clinics-partner-title"
        className="scroll-mt-20 border-b border-border/60 bg-muted/20"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
              Care network
            </p>
            <h2
              id="clinics-partner-title"
              className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
            >
              Partner centers
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Our partner hospitals, clinics, and diagnostic centers across
              Bangladesh host in-person consultations and coordinate follow-up
              care with CareSync specialists.
            </p>
          </div>

          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PARTNER_CENTERS.map((center) => (
              <li
                key={center.name}
                className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-600/30 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                  >
                    <Building2Icon className="size-5" />
                  </span>
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                    {center.badge}
                  </span>
                </div>

                <h3 className="mt-4 text-base font-semibold tracking-tight">
                  {center.name}
                </h3>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <MapPinIcon aria-hidden="true" className="size-3.5" />
                    {center.city}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{center.established}</span>
                </p>

                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {center.description}
                </p>

                <ul
                  aria-label={`${center.name} focus areas`}
                  className="mt-4 flex flex-wrap gap-1.5"
                >
                  {center.focusAreas.map((area) => (
                    <li
                      key={area}
                      className="rounded-full border border-border/70 bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                    >
                      {area}
                    </li>
                  ))}
                </ul>

                <div className="mt-auto pt-5">
                  <Link
                    href={buildSpecialistsHref({ city: center.city })}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 underline-offset-4 transition-colors hover:text-emerald-800 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-emerald-400 dark:hover:text-emerald-300"
                  >
                    Find specialists in {center.city}
                    <ArrowRightIcon aria-hidden="true" className="size-3.5" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section aria-labelledby="clinics-cta-title">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="flex flex-col gap-5 rounded-2xl border border-border/70 bg-card p-6 text-card-foreground shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="flex items-start gap-3.5">
              <span
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
              >
                <StethoscopeIcon className="size-5" />
              </span>
              <div>
                <h2
                  id="clinics-cta-title"
                  className="text-lg font-semibold tracking-tight"
                >
                  Not sure which department fits?
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Compare verified specialists across every department, or start
                  with the AI Health Assistant for general guidance on where to
                  seek care.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button asChild className="h-10 px-4">
                <Link href="/specialists">
                  Find a specialist
                  <ArrowRightIcon aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-10 px-4">
                <Link href="/ai-assistant">
                  <BotIcon aria-hidden="true" />
                  AI Health Assistant
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
