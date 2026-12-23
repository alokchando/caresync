import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BotIcon,
  CalendarDaysIcon,
  CreditCardIcon,
  StethoscopeIcon,
  UserPlusIcon,
  WorkflowIcon,
  type LucideIcon,
} from "lucide-react";

import { CareWorkflow } from "@/components/home/care-workflow";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "See how CareSync takes you from finding a verified specialist and booking a slot to secure payment and follow-up, with appointments, invoices, and AI guidance in one account.",
};

type CareTool = {
  title: string;
  description: string;
  href: string;
  linkLabel: string;
  icon: LucideIcon;
  iconClassName: string;
};

const PATIENT_TOOLS: CareTool[] = [
  {
    title: "Find a verified specialist",
    description:
      "Search by care department and city, compare experience and consultation fees, and open full profiles before booking.",
    href: "/specialists",
    linkLabel: "Browse specialists",
    icon: StethoscopeIcon,
    iconClassName:
      "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  },
  {
    title: "Track and manage appointments",
    description:
      "See upcoming and past visits, check their status, cancel a pending booking, and book again with the same specialist.",
    href: "/dashboard/patient/appointments",
    linkLabel: "Open appointments",
    icon: CalendarDaysIcon,
    iconClassName:
      "bg-teal-500/10 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300",
  },
  {
    title: "Payments and invoices",
    description:
      "Review payment status and booking references, and download PDF invoices for paid consultations from your patient dashboard.",
    href: "/dashboard/patient",
    linkLabel: "View payment history",
    icon: CreditCardIcon,
    iconClassName:
      "bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
  },
  {
    title: "Ask the AI Health Assistant",
    description:
      "Describe your symptoms for general guidance on the right department. It never diagnoses or prescribes, and points emergencies to urgent care.",
    href: "/ai-assistant",
    linkLabel: "Ask the assistant",
    icon: BotIcon,
    iconClassName:
      "bg-violet-500/10 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Hero */}
      <section
        aria-labelledby="how-it-works-title"
        className="relative isolate overflow-hidden bg-gradient-to-b from-emerald-50/80 via-background to-background dark:from-emerald-950/25 dark:via-background dark:to-background"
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
              <WorkflowIcon aria-hidden="true" className="size-3.5" />
              How CareSync works
            </span>
            <h1
              id="how-it-works-title"
              className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-5xl"
            >
              From first search to follow-up, one clear path
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              CareSync connects specialist discovery, booking, secure payment,
              and your visit records in one place. Here is what to expect at
              every step — whether you are booking your first visit or managing
              ongoing care.
            </p>
          </div>

          <nav
            aria-label="How it works sections"
            className="mt-8 flex flex-wrap gap-2"
          >
            {[
              { href: "#how-it-works", label: "Four simple steps" },
              { href: "#care-tools", label: "Your care tools" },
              { href: "#get-started", label: "Get started" },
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

      <CareWorkflow />

      {/* Patient care tools */}
      <section
        id="care-tools"
        aria-labelledby="care-tools-title"
        className="scroll-mt-20 border-t border-border/60 bg-muted/20"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
              Your care tools
            </p>
            <h2
              id="care-tools-title"
              className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
            >
              Everything after the visit, in one account
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Search is open to everyone. Dashboard tools ask you to sign in
              first, then keep your appointments, payments, and guidance
              together.
            </p>
          </div>

          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {PATIENT_TOOLS.map(
              ({
                title,
                description,
                href,
                linkLabel,
                icon: Icon,
                iconClassName,
              }) => (
                <li key={title}>
                  <Link
                    href={href}
                    className="group flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-600/30 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:p-6"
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
                      {title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {description}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                      {linkLabel}
                    </span>
                  </Link>
                </li>
              ),
            )}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section
        id="get-started"
        aria-labelledby="how-it-works-cta-title"
        className="scroll-mt-20 border-t border-border/60"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="flex flex-col gap-5 rounded-2xl border border-border/70 bg-card p-6 text-card-foreground shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="flex items-start gap-3.5">
              <span
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
              >
                <UserPlusIcon className="size-5" />
              </span>
              <div>
                <h2
                  id="how-it-works-cta-title"
                  className="text-lg font-semibold tracking-tight"
                >
                  Ready to book your visit?
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Find a verified specialist and choose a time that works, or
                  create a free account to manage appointments and payments in
                  one place.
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
                <Link href="/register">Create an account</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
