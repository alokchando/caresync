import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarCheckIcon,
  HeartPulseIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
  type LucideIcon,
} from "lucide-react";

import { CareWorkflow } from "@/components/home/care-workflow";
import { DepartmentGrid } from "@/components/home/department-grid";
import { FeaturedDoctors } from "@/components/home/featured-doctors";
import { HomeHero } from "@/components/home/home-hero";
import { MetricsBanner } from "@/components/home/metrics-banner";
import { TestimonialSlider } from "@/components/home/testimonial-slider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Find a specialist and book care",
  description:
    "Search trusted specialists and clinics by specialty and city, book appointments, and manage your care in one secure place.",
};

type Highlight = {
  icon: LucideIcon;
  title: string;
  description: string;
  iconClassName: string;
};

const HIGHLIGHTS: Highlight[] = [
  {
    icon: StethoscopeIcon,
    title: "Search by specialty and city",
    description:
      "Find cardiologists, dermatologists, pediatricians, and more in the city where you need care.",
    iconClassName:
      "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  },
  {
    icon: CalendarCheckIcon,
    title: "Book a time that fits",
    description:
      "See available slots and reserve a visit in a few taps, then keep every upcoming appointment in one place.",
    iconClassName:
      "bg-teal-500/10 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300",
  },
  {
    icon: ShieldCheckIcon,
    title: "Built for every care role",
    description:
      "Patients book and track visits, operators coordinate schedules, and admins keep the clinic running smoothly.",
    iconClassName: "bg-primary/10 text-primary",
  },
];

export default function Home() {
  return (
    <>
      <HomeHero />
      <DepartmentGrid />
      <FeaturedDoctors />
      <CareWorkflow />
      <MetricsBanner />
      <TestimonialSlider />

      <section
        aria-labelledby="home-highlights-title"
        className="border-t border-border/60 bg-muted/20"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
              Why CareSync
            </p>
            <h2
              id="home-highlights-title"
              className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
            >
              One place for every step of your care
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              From your first search to follow-up visits, CareSync keeps
              patients, operators, and clinic teams in sync.
            </p>
          </div>

          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {HIGHLIGHTS.map(
              ({ icon: Icon, title, description, iconClassName }) => (
                <li
                  key={title}
                  className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-10 items-center justify-center rounded-xl",
                      iconClassName,
                    )}
                  >
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold tracking-tight">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                </li>
              ),
            )}
          </ul>

          <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-border/70 bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-3">
              <HeartPulseIcon
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400"
              />
              <div>
                <p className="text-sm font-semibold">Ready to find care?</p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Search by specialty and city, or create an account to manage
                  your visits.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild className="h-10 px-4">
                <Link href="/specialists">
                  Find a specialist
                  <ArrowRightIcon aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="h-10 px-4">
                <Link href="/register">Create an account</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
