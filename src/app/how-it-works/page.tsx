import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  BotIcon,
  CheckCircle2Icon,
  HeartHandshakeIcon,
  StethoscopeIcon,
  UserPlusIcon,
  WorkflowIcon,
  type LucideIcon,
} from "lucide-react";

import { CareWorkflow } from "@/components/home/care-workflow";
import { FaqAccordion, type FaqItem } from "@/components/how-it-works/faq-accordion";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "See how CareSync takes you from finding a verified specialist and booking a slot to secure payment and follow-up, with appointments, invoices, and AI guidance in one account.",
};

type BenefitGroup = {
  audience: string;
  eyebrow: string;
  summary: string;
  icon: LucideIcon;
  iconClassName: string;
  benefits: {
    title: string;
    description: string;
  }[];
};

const BENEFIT_GROUPS: BenefitGroup[] = [
  {
    audience: "For patients",
    eyebrow: "Patients",
    summary:
      "Clear choices and fewer loose ends from the first search to the follow-up visit.",
    icon: HeartHandshakeIcon,
    iconClassName:
      "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
    benefits: [
      {
        title: "Compare specialists with confidence",
        description:
          "Search by department and city, review experience and consultation fees, and see verified credentials before you book.",
      },
      {
        title: "Book and pay in a few steps",
        description:
          "Pick an open slot, complete secure checkout with Stripe, and get instant confirmation as soon as payment succeeds.",
      },
      {
        title: "Keep every visit organized",
        description:
          "Track upcoming and past appointments, review payment history, and download PDF invoices from your patient dashboard.",
      },
      {
        title: "Get guidance when you're unsure",
        description:
          "Save specialists to your wishlist and ask the AI Health Assistant for general, non-medical guidance on which department fits.",
      },
    ],
  },
  {
    audience: "For doctors",
    eyebrow: "Doctors",
    summary:
      "A straightforward way to reach patients, manage your schedule, and keep bookings committed.",
    icon: StethoscopeIcon,
    iconClassName:
      "bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
    benefits: [
      {
        title: "Reach patients looking for your care",
        description:
          "Your profile appears in department and city searches when patients are comparing specialists for their needs.",
      },
      {
        title: "Control your consultation schedule",
        description:
          "Publish available slots with fees and consultation details, and manage bookings from your operator workspace.",
      },
      {
        title: "Reduce no-shows with upfront payment",
        description:
          "Appointments are confirmed after secure online payment, so your schedule reflects patients who are ready to attend.",
      },
      {
        title: "Credentials reviewed before listing",
        description:
          "The CareSync admin team reviews profiles and credentials before they appear in search, keeping patient trust high.",
      },
    ],
  },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "How do I book a consultation?",
    answer:
      "Find a specialist in the department and city you need, open their profile, and choose an available slot. After you complete payment through Stripe Checkout, your appointment is confirmed and appears in your patient dashboard.",
  },
  {
    question: "When is my appointment confirmed?",
    answer:
      "Your slot is reserved while you are in checkout and is confirmed as soon as the payment succeeds. If you leave checkout without paying, you can return to the appointment and complete payment while the slot is still available.",
  },
  {
    question: "Can I cancel a pending appointment?",
    answer:
      "Yes. You can cancel a pending booking from your patient dashboard, which releases the slot. For paid or confirmed visits, contact the clinic or CareSync support to discuss changes to your appointment.",
  },
  {
    question: "Are the doctors verified?",
    answer:
      "Specialist profiles are reviewed by the CareSync admin team before they appear in the directory. You can also filter search results to show verified doctors only.",
  },
  {
    question: "Does the AI Health Assistant give medical advice?",
    answer:
      "No. The AI Health Assistant offers general, non-medical guidance on which department may fit your symptoms and suggests matching specialists. It never diagnoses or prescribes. For emergencies, contact your local emergency services.",
  },
  {
    question: "How do I join CareSync as a doctor?",
    answer:
      "Register for an operator account and add your professional details to your profile. The CareSync team reviews submitted credentials and practitioner information before a specialist listing is approved.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Hero */}
      <section
        aria-labelledby="how-it-works-title"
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
              <WorkflowIcon aria-hidden="true" className="size-3.5" />
              How CareSync works
            </span>
            <h1
              id="how-it-works-title"
              className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-5xl"
            >
              From first search to consultation in one clear path
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              CareSync brings specialist discovery, slot booking, secure payment,
              and your visit records together in one place. See what happens at
              each step, what patients and doctors get, and answers to common
              questions before you book.
            </p>
          </div>

          <nav
            aria-label="How it works sections"
            className="mt-8 flex flex-wrap gap-2"
          >
            {[
              { href: "#how-it-works", label: "Four simple steps" },
              { href: "#benefits", label: "Benefits" },
              { href: "#faq", label: "FAQ" },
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

      {/* Four-step workflow */}
      <CareWorkflow />

      {/* Patient and doctor benefits */}
      <section
        id="benefits"
        aria-labelledby="benefits-title"
        className="scroll-mt-20 border-t border-border/60 bg-muted/20"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
              Benefits
            </p>
            <h2
              id="benefits-title"
              className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
            >
              Built for patients and doctors alike
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Fewer phone calls and no-shows for clinics, and a clearer care
              journey for patients — all with appointments, payments, and
              records kept in one account.
            </p>
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            {BENEFIT_GROUPS.map(
              ({
                audience,
                eyebrow,
                summary,
                benefits,
                icon: Icon,
                iconClassName,
              }) => (
                <article
                  key={audience}
                  aria-labelledby={`benefits-${eyebrow.toLowerCase()}`}
                  className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-600/30 hover:shadow-md sm:p-6"
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-11 shrink-0 items-center justify-center rounded-xl",
                        iconClassName,
                      )}
                    >
                      <Icon className="size-5" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        {eyebrow}
                      </p>
                      <h3
                        id={`benefits-${eyebrow.toLowerCase()}`}
                        className="mt-0.5 text-lg font-semibold tracking-tight"
                      >
                        {audience}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {summary}
                      </p>
                    </div>
                  </div>

                  <ul className="mt-5 space-y-3.5">
                    {benefits.map((benefit) => (
                      <li key={benefit.title} className="flex gap-2.5">
                        <CheckCircle2Icon
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                        />
                        <div>
                          <p className="text-sm font-medium">
                            {benefit.title}
                          </p>
                          <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                            {benefit.description}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </article>
              ),
            )}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section
        id="faq"
        aria-labelledby="faq-title"
        className="scroll-mt-20 border-t border-border/60"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-12">
            <div>
              <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
                FAQ
              </p>
              <h2
                id="faq-title"
                className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
              >
                Common questions, answered
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Quick answers about booking, payment, verification, and where
                to get help if you are unsure what care you need.
              </p>
            </div>

            <FaqAccordion items={FAQ_ITEMS} />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section
        id="get-started"
        aria-labelledby="how-it-works-cta-title"
        className="scroll-mt-20 border-t border-border/60 bg-muted/20"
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
                  Ready to find the right specialist?
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Browse verified doctors by department and city and pick a
                  slot that suits you, or ask the AI Health Assistant for
                  general guidance on where to start.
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
