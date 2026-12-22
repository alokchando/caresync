import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  Building2Icon,
  ClockIcon,
  CreditCardIcon,
  ExternalLinkIcon,
  HeadsetIcon,
  HeartPulseIcon,
  MailIcon,
  MapPinIcon,
  MessageSquareIcon,
  PhoneCallIcon,
  ShieldAlertIcon,
  SirenIcon,
  StethoscopeIcon,
  type LucideIcon,
} from "lucide-react";

import { ContactForm } from "@/components/contact/contact-form";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Contact & support",
  description:
    "Reach CareSync support hotlines, find emergency contact information, send a message, and locate our care coordination office in Dhaka.",
};

type Hotline = {
  label: string;
  number: string;
  href: string;
  hours: string;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
};

const HOTLINES: Hotline[] = [
  {
    label: "Appointment & booking helpline",
    number: "+880 1700-112233",
    href: "tel:+8801700112233",
    hours: "Saturday–Thursday · 8:00 AM – 10:00 PM",
    description:
      "New bookings, rescheduling, slot availability, and help choosing a specialist.",
    icon: HeadsetIcon,
    iconClassName:
      "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  },
  {
    label: "Billing & payments line",
    number: "+880 1700-445566",
    href: "tel:+8801700445566",
    hours: "Saturday–Thursday · 9:00 AM – 8:00 PM",
    description:
      "Payment status, invoice copies, refund questions, and Stripe checkout support.",
    icon: CreditCardIcon,
    iconClassName:
      "bg-teal-500/10 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300",
  },
  {
    label: "Clinic & operator desk",
    number: "+880 2-5566-7788",
    href: "tel:+880255667788",
    hours: "Saturday–Thursday · 9:00 AM – 6:00 PM",
    description:
      "For partner clinics, operator accounts, schedule coordination, and onboarding.",
    icon: Building2Icon,
    iconClassName:
      "bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
  },
];

const EMERGENCY_LINES = [
  {
    service: "National Emergency Service",
    number: "999",
    href: "tel:999",
    description:
      "Police, fire, and ambulance dispatch across Bangladesh for life-threatening emergencies.",
  },
  {
    service: "Health Helpline (Shastho Batayon)",
    number: "16263",
    href: "tel:16263",
    description:
      "Government health information and telephone guidance service.",
  },
];

export default function ContactPage() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Hero */}
      <section
        aria-labelledby="contact-title"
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
              <PhoneCallIcon aria-hidden="true" className="size-3.5" />
              Contact &amp; support
            </span>
            <h1
              id="contact-title"
              className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-5xl"
            >
              We&apos;re here to help, whenever you need us
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Reach our support hotlines for booking or payment questions, send
              us a message, or find our care coordination office in Dhaka. For
              medical emergencies, call emergency services immediately.
            </p>
          </div>

          <nav
            aria-label="Contact page sections"
            className="mt-8 flex flex-wrap gap-2"
          >
            {[
              { href: "#hotlines", label: "Hotlines" },
              { href: "#emergency", label: "Emergency information" },
              { href: "#contact-form", label: "Send a message" },
              { href: "#location", label: "Location & map" },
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

      {/* Hotlines */}
      <section
        id="hotlines"
        aria-labelledby="hotlines-title"
        className="scroll-mt-20 border-b border-border/60"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
              Talk to a person
            </p>
            <h2
              id="hotlines-title"
              className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
            >
              Hotlines
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Our support lines are staffed Saturday through Thursday. Call the
              line that matches your question for the fastest help.
            </p>
          </div>

          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {HOTLINES.map((hotline) => {
              const Icon = hotline.icon;
              return (
                <li
                  key={hotline.label}
                  className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs"
                >
                  <span
                    aria-hidden="true"
                    className={`flex size-11 items-center justify-center rounded-xl ${hotline.iconClassName}`}
                  >
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold tracking-tight">
                    {hotline.label}
                  </h3>
                  <a
                    href={hotline.href}
                    className="mt-2 inline-flex w-fit items-center gap-2 rounded-lg text-lg font-semibold tracking-tight text-emerald-700 underline-offset-4 transition-colors hover:text-emerald-800 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-emerald-400 dark:hover:text-emerald-300"
                  >
                    <PhoneCallIcon aria-hidden="true" className="size-4" />
                    {hotline.number}
                  </a>
                  <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                    <ClockIcon
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0"
                    />
                    {hotline.hours}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {hotline.description}
                  </p>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border/70 bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-2.5">
              <MailIcon
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400"
              />
              <div>
                <p className="text-sm font-semibold">Prefer email?</p>
                <p className="text-sm text-muted-foreground">
                  Write to{" "}
                  <a
                    href="mailto:support@caresync.health"
                    className="font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400"
                  >
                    support@caresync.health
                  </a>{" "}
                  and we&apos;ll reply within one business day.
                </p>
              </div>
            </div>
            <Button asChild variant="outline" className="h-9 w-fit shrink-0">
              <a href="mailto:support@caresync.health">
                <MailIcon aria-hidden="true" />
                Email support
              </a>
            </Button>
          </div>
        </div>
      </section>

      {/* Emergency information */}
      <section
        id="emergency"
        aria-labelledby="emergency-title"
        className="scroll-mt-20 border-b border-border/60 bg-red-50/50 dark:bg-red-950/10"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="overflow-hidden rounded-2xl border border-red-500/40 bg-card text-card-foreground shadow-xs dark:border-red-400/30">
            <div className="flex flex-col gap-4 border-b border-red-500/25 bg-red-500/10 p-5 sm:flex-row sm:items-start sm:p-6 dark:border-red-400/20">
              <span
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-red-500/15 text-red-700 dark:bg-red-400/15 dark:text-red-300"
              >
                <SirenIcon className="size-6" />
              </span>
              <div className="space-y-2">
                <h2
                  id="emergency-title"
                  className="text-2xl font-semibold tracking-tight text-red-900 dark:text-red-100"
                >
                  Emergency information
                </h2>
                <p className="text-sm leading-relaxed text-red-900/90 sm:text-base dark:text-red-100/90">
                  CareSync is not an emergency service, and our contact form is
                  not monitored 24/7. If you or someone else has severe chest
                  pain, difficulty breathing, sudden weakness or numbness,
                  heavy bleeding, confusion, or another life-threatening
                  symptom,{" "}
                  <strong className="font-semibold">
                    call 999 or go to the nearest emergency department
                    immediately.
                  </strong>
                </p>
              </div>
            </div>

            <div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]">
              <ul className="grid gap-3 sm:grid-cols-2">
                {EMERGENCY_LINES.map((line) => (
                  <li
                    key={line.service}
                    className="flex flex-col rounded-xl border border-red-500/30 bg-red-50/50 p-4 dark:border-red-400/25 dark:bg-red-950/20"
                  >
                    <p className="text-xs font-semibold tracking-wide text-red-700 uppercase dark:text-red-300">
                      {line.service}
                    </p>
                    <a
                      href={line.href}
                      className="mt-1.5 inline-flex w-fit items-center gap-2 text-2xl font-semibold tracking-tight text-red-800 underline-offset-4 transition-colors hover:text-red-900 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-red-200 dark:hover:text-red-100"
                    >
                      <PhoneCallIcon aria-hidden="true" className="size-5" />
                      {line.number}
                    </a>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {line.description}
                    </p>
                  </li>
                ))}
              </ul>

              <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-muted/30 p-4">
                <div className="flex items-start gap-2.5">
                  <ShieldAlertIcon
                    aria-hidden="true"
                    className="mt-0.5 size-5 shrink-0 text-red-600 dark:text-red-400"
                  />
                  <div>
                    <p className="text-sm font-semibold">
                      Outside Bangladesh?
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Call your local emergency number or go to the nearest
                      emergency department.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 border-t border-border/60 pt-3">
                  <HeartPulseIcon
                    aria-hidden="true"
                    className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  />
                  <div>
                    <p className="text-sm font-semibold">
                      Not sure how urgent it is?
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      When in doubt, seek in-person care right away rather than
                      waiting for an online reply.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Form + office details */}
      <section
        id="contact-form"
        aria-labelledby="contact-form-title"
        className="scroll-mt-20 border-b border-border/60"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,0.85fr)]">
            <div className="rounded-2xl border border-border/70 bg-card p-6 text-card-foreground shadow-xs sm:p-8">
              <ContactForm />
            </div>

            <aside
              aria-labelledby="office-details-title"
              className="flex h-full flex-col gap-5"
            >
              <div className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                  >
                    <MapPinIcon className="size-5" />
                  </span>
                  <h2
                    id="office-details-title"
                    className="text-base font-semibold tracking-tight"
                  >
                    CareSync coordination office
                  </h2>
                </div>

                <address className="mt-4 space-y-1 text-sm leading-relaxed text-muted-foreground not-italic">
                  <p className="font-medium text-foreground">
                    House 27, Road 11
                  </p>
                  <p>Banani, Dhaka 1213</p>
                  <p>Bangladesh</p>
                </address>

                <dl className="mt-4 space-y-3 border-t border-border/60 pt-4 text-sm">
                  <div className="flex items-start gap-2.5">
                    <ClockIcon
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    />
                    <div>
                      <dt className="font-medium">Office hours</dt>
                      <dd className="text-xs leading-relaxed text-muted-foreground">
                        Saturday–Thursday · 9:00 AM – 6:00 PM
                        <br />
                        Friday · Closed
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <PhoneCallIcon
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    />
                    <div>
                      <dt className="font-medium">Reception</dt>
                      <dd className="text-xs leading-relaxed text-muted-foreground">
                        <a
                          href="tel:+880255667788"
                          className="underline-offset-4 hover:text-foreground hover:underline"
                        >
                          +880 2-5566-7788
                        </a>
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MailIcon
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    />
                    <div>
                      <dt className="font-medium">Email</dt>
                      <dd className="text-xs leading-relaxed text-muted-foreground">
                        <a
                          href="mailto:support@caresync.health"
                          className="underline-offset-4 hover:text-foreground hover:underline"
                        >
                          support@caresync.health
                        </a>
                      </dd>
                    </div>
                  </div>
                </dl>

                <p className="mt-4 rounded-xl bg-muted/50 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                  Office visits are by appointment only. Please bring a photo ID
                  and any relevant medical records.
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 bg-muted/30 p-5 sm:p-6">
                <div className="flex items-start gap-2.5">
                  <MessageSquareIcon
                    aria-hidden="true"
                    className="mt-0.5 size-4.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  />
                  <div>
                    <p className="text-sm font-semibold">
                      Help us help you faster
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
                      <li>• Include your booking reference for payment queries.</li>
                      <li>• Never send full card numbers or passwords.</li>
                      <li>• Describe dates, times, and what went wrong.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Embedded map */}
      <section
        id="location"
        aria-labelledby="location-title"
        className="scroll-mt-20 border-b border-border/60 bg-muted/20"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
                Visit us
              </p>
              <h2
                id="location-title"
                className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
              >
                Find our office
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                Our coordination office is in Banani, Dhaka, close to the
                Gulshan–Banani business district and partner clinics.
              </p>
            </div>
            <Button asChild variant="outline" className="h-9 w-fit shrink-0">
              <a
                href="https://www.openstreetmap.org/?mlat=23.7936&mlon=90.4066#map=15/23.7936/90.4066"
                target="_blank"
                rel="noopener noreferrer"
              >
                Open larger map
                <ExternalLinkIcon aria-hidden="true" />
              </a>
            </Button>
          </div>

          <div className="mt-8 overflow-hidden rounded-2xl border border-border/70 bg-card shadow-xs">
            <div className="flex flex-col gap-2 border-b border-border/60 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="flex items-start gap-2 text-sm">
                <MapPinIcon
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                />
                <span>
                  <span className="font-medium">CareSync coordination office</span>
                  {" · "}
                  <span className="text-muted-foreground">
                    House 27, Road 11, Banani, Dhaka 1213
                  </span>
                </span>
              </p>
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                <StethoscopeIcon aria-hidden="true" className="size-3" />
                Care coordination office
              </span>
            </div>
            <iframe
              title="Map showing the CareSync coordination office in Banani, Dhaka"
              src="https://www.openstreetmap.org/export/embed.html?bbox=90.3760%2C23.7780%2C90.4360%2C23.8090&layer=mapnik&marker=23.7936%2C90.4066"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="h-80 w-full border-0 sm:h-96"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card p-4 text-xs text-muted-foreground sm:px-5">
            <p className="leading-relaxed">
              Map data © OpenStreetMap contributors. Travel time varies with
              traffic — allow extra time for in-person visits.
            </p>
            <Link
              href="/specialists"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400"
            >
              <ArrowRightIcon aria-hidden="true" className="size-3.5" />
              Find a specialist
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
