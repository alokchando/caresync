import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRightIcon,
  BadgeCheckIcon,
  BotIcon,
  Building2Icon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  CompassIcon,
  GraduationCapIcon,
  HeartHandshakeIcon,
  HeartPulseIcon,
  LockKeyholeIcon,
  MapPinIcon,
  ScaleIcon,
  ShieldCheckIcon,
  SirenIcon,
  SparklesIcon,
  StethoscopeIcon,
  TargetIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { buildSpecialistsHref } from "@/lib/specialists";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About CareSync",
  description:
    "Learn about CareSync's vision, mission, advisory board, partner centers, and clinical standards for safe, connected specialist care.",
};

type Advisor = {
  name: string;
  initials: string;
  role: string;
  credentials: string;
  focus: string;
  contribution: string;
  toneClass: string;
};

type PartnerCenter = {
  name: string;
  city: string;
  established: string;
  focusAreas: string[];
  description: string;
  badge: string;
};

type ClinicalStandard = {
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
};

type Commitments = {
  title: string;
  description: string;
};

const HERO_FACTS = [
  { value: "12", label: "Care departments" },
  { value: "8", label: "Cities in Bangladesh" },
  { value: "100%", label: "Profiles reviewed before listing" },
  { value: "24/7", label: "Online booking access" },
];

const VISION_PILLARS: Commitments[] = [
  {
    title: "Connected care",
    description:
      "One continuous journey from finding a specialist to booking, paying, and following up.",
  },
  {
    title: "Informed choices",
    description:
      "Clear doctor profiles, verified credentials, and transparent consultation fees.",
  },
  {
    title: "Lasting trust",
    description:
      "Safety-first guidance and clinic partnerships that put patients at the center.",
  },
];

const MISSION_COMMITMENTS: Commitments[] = [
  {
    title: "Verify before listing",
    description:
      "Every clinician profile is reviewed for credentials and specialty before it appears in search.",
  },
  {
    title: "Make costs and availability clear",
    description:
      "Patients see consultation fees, real open slots, and clinic details before they commit.",
  },
  {
    title: "Keep records in one secure place",
    description:
      "Appointments, payment status, and receipts stay together and accessible to the right people.",
  },
];

const ADVISORS: Advisor[] = [
  {
    name: "Dr. Nusrat Jahan",
    initials: "NJ",
    role: "Cardiovascular Medicine",
    credentials: "MBBS, FCPS (Cardiology)",
    focus: "Cardiac triage & referral pathways",
    contribution:
      "Advises on chest-pain red flags and helps review how cardiac symptoms are routed to the right department.",
    toneClass:
      "bg-rose-500/10 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300",
  },
  {
    name: "Prof. Arifur Rahman",
    initials: "AR",
    role: "Neurology",
    credentials: "MBBS, FCPS (Neurology), MD",
    focus: "Neurological safety & escalation",
    contribution:
      "Guides our escalation guidance for stroke-like symptoms, severe headache, and sudden neurological changes.",
    toneClass:
      "bg-violet-500/10 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
  },
  {
    name: "Dr. Farhana Karim",
    initials: "FK",
    role: "Pediatrics",
    credentials: "MBBS, FCPS (Pediatrics)",
    focus: "Child health & family communication",
    contribution:
      "Supports pediatric care standards, vaccination guidance, and clear instructions for parents and caregivers.",
    toneClass:
      "bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
  },
  {
    name: "Dr. Tanvir Ahmed",
    initials: "TA",
    role: "Orthopedic Surgery",
    credentials: "MBBS, MS (Orthopedics)",
    focus: "Musculoskeletal care pathways",
    contribution:
      "Reviews injury triage, post-fracture follow-up, and when joint or spine symptoms need urgent assessment.",
    toneClass:
      "bg-orange-500/10 text-orange-700 dark:bg-orange-400/10 dark:text-orange-300",
  },
  {
    name: "Dr. Shirin Sultana",
    initials: "SS",
    role: "Clinical Governance",
    credentials: "MBBS, MPH",
    focus: "Quality review & patient safety",
    contribution:
      "Chairs our clinical quality reviews and helps turn patient feedback into practical improvements.",
    toneClass:
      "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  },
  {
    name: "Farzana Islam",
    initials: "FI",
    role: "Patient Safety & Ethics",
    credentials: "MPH, Health Policy",
    focus: "Consent, privacy & equitable access",
    contribution:
      "Advises on consent language, privacy safeguards, and making care easier to reach for underserved communities.",
    toneClass:
      "bg-teal-500/10 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300",
  },
];

const PARTNER_CENTERS: PartnerCenter[] = [
  {
    name: "Lakeshore Medical Center",
    city: "Dhaka",
    established: "Est. 2009",
    focusAreas: ["Cardiology", "Internal Medicine", "Diagnostics"],
    description:
      "A multidisciplinary center with outpatient clinics, imaging, and a 24/7 emergency department.",
    badge: "24/7 emergency",
  },
  {
    name: "Meghna Heart & Vascular Centre",
    city: "Dhaka",
    established: "Est. 2014",
    focusAreas: ["Cardiology", "Cardiac Surgery", "Rehabilitation"],
    description:
      "Dedicated cardiovascular care with preventive clinics, diagnostic testing, and recovery programs.",
    badge: "Cardiac care",
  },
  {
    name: "Chattogram Care Hospital",
    city: "Chattogram",
    established: "Est. 2011",
    focusAreas: ["General Medicine", "Orthopedics", "Emergency"],
    description:
      "A regional hospital serving the port city with inpatient wards, surgical suites, and fracture care.",
    badge: "Regional hospital",
  },
  {
    name: "Sylhet Green Health Centre",
    city: "Sylhet",
    established: "Est. 2017",
    focusAreas: ["Pediatrics", "Dermatology", "Family Medicine"],
    description:
      "A community-focused clinic with child health checks, skin care, and preventive family consultations.",
    badge: "Family clinic",
  },
  {
    name: "Rajshahi Family Care Clinic",
    city: "Rajshahi",
    established: "Est. 2013",
    focusAreas: ["General Medicine", "Women's Health", "Preventive Care"],
    description:
      "Neighborhood clinics offering routine checkups, chronic condition follow-up, and maternal health support.",
    badge: "Preventive care",
  },
  {
    name: "Khulna Crescent Diagnostics & Polyclinic",
    city: "Khulna",
    established: "Est. 2016",
    focusAreas: ["Neurology", "Endocrinology", "Laboratory"],
    description:
      "An outpatient polyclinic pairing specialist consultations with same-day pathology and diagnostic reporting.",
    badge: "Diagnostics",
  },
];

const CLINICAL_STANDARDS: ClinicalStandard[] = [
  {
    number: "01",
    title: "Verified clinician profiles",
    description:
      "Doctors are reviewed before their profiles go live. Credentials, specialization, department, verification status, and consultation fee are shown clearly so patients know who they are booking.",
    icon: BadgeCheckIcon,
    iconClassName:
      "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  },
  {
    number: "02",
    title: "Evidence-informed triage",
    description:
      "Our AI Health Assistant summarizes the symptoms a patient reports and recommends a department. It never diagnoses, prescribes medication, or replaces a licensed clinician, and every response carries a safety disclaimer.",
    icon: BotIcon,
    iconClassName:
      "bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
  },
  {
    number: "03",
    title: "Emergency escalation first",
    description:
      "When symptoms suggest immediate danger, the assistant clearly tells patients to contact local emergency services or go to the nearest emergency department instead of waiting for an online visit.",
    icon: SirenIcon,
    iconClassName:
      "bg-red-500/10 text-red-700 dark:bg-red-400/10 dark:text-red-300",
  },
  {
    number: "04",
    title: "Transparent fees & secure payments",
    description:
      "Consultation fees are visible before booking and every paid appointment produces an itemized receipt. Card payments are processed by Stripe Checkout; CareSync never stores card details.",
    icon: LockKeyholeIcon,
    iconClassName:
      "bg-teal-500/10 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300",
  },
  {
    number: "05",
    title: "Privacy and appropriate access",
    description:
      "Appointment and payment records are limited to the patient, their treating doctor, and authorized clinic operators or administrators who need them to coordinate care.",
    icon: ScaleIcon,
    iconClassName:
      "bg-violet-500/10 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
  },
  {
    number: "06",
    title: "Continuous quality review",
    description:
      "Our advisory board and partner clinics review safety signals, patient feedback, and care pathways on a regular schedule. Concerns are logged, investigated, and used to improve the service.",
    icon: ClipboardCheckIcon,
    iconClassName:
      "bg-amber-500/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  },
];

export default function AboutPage() {
  return (
    <div className="flex flex-1 flex-col">
      {/* Hero */}
      <section
        aria-labelledby="about-title"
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
              <HeartPulseIcon aria-hidden="true" className="size-3.5" />
              About CareSync
            </span>
            <h1
              id="about-title"
              className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-5xl"
            >
              Coordinated specialist care, built around trust
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              CareSync brings specialist discovery, appointment booking, secure
              payment, and clinical guidance into one calm experience — so
              patients can focus on getting better, and care teams can focus on
              delivering safe, high-quality care.
            </p>
          </div>

          <dl className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {HERO_FACTS.map((fact) => (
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
            aria-label="About CareSync sections"
            className="mt-8 flex flex-wrap gap-2"
          >
            {[
              { href: "#vision-mission", label: "Vision & mission" },
              { href: "#advisory-board", label: "Advisory board" },
              { href: "#partner-centers", label: "Partner centers" },
              { href: "#clinical-standards", label: "Clinical standards" },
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

      {/* Vision & Mission */}
      <section
        id="vision-mission"
        aria-labelledby="vision-mission-title"
        className="scroll-mt-20 border-b border-border/60"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
              Our direction
            </p>
            <h2
              id="vision-mission-title"
              className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
            >
              Vision and mission
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              We are building a healthcare platform where finding the right
              specialist is straightforward, costs are clear, and every step is
              grounded in patient safety.
            </p>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <article className="flex h-full flex-col rounded-2xl border border-emerald-600/25 bg-gradient-to-br from-emerald-50/80 via-card to-card p-6 text-card-foreground shadow-xs sm:p-7 dark:border-emerald-400/20 dark:from-emerald-950/30">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
                >
                  <CompassIcon className="size-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
                    Our vision
                  </p>
                  <h3 className="text-lg font-semibold tracking-tight">
                    Care within reach, anywhere in Bangladesh
                  </h3>
                </div>
              </div>

              <p className="mt-5 text-base leading-relaxed text-foreground">
                We envision a future where every person can reach trusted
                specialist care without confusion, delays, or guesswork — where
                clear information, verified clinicians, and connected records
                make quality healthcare easier to access.
              </p>

              <ul className="mt-6 space-y-3 border-t border-border/60 pt-5">
                {VISION_PILLARS.map((pillar) => (
                  <li key={pillar.title} className="flex gap-3">
                    <CheckCircle2Icon
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    />
                    <div>
                      <p className="text-sm font-semibold">{pillar.title}</p>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {pillar.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </article>

            <article className="flex h-full flex-col rounded-2xl border border-teal-600/25 bg-gradient-to-br from-teal-50/80 via-card to-card p-6 text-card-foreground shadow-xs sm:p-7 dark:border-teal-400/20 dark:from-teal-950/30">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-11 items-center justify-center rounded-xl bg-teal-500/15 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300"
                >
                  <TargetIcon className="size-5" />
                </span>
                <div>
                  <p className="text-xs font-semibold tracking-wide text-teal-700 uppercase dark:text-teal-400">
                    Our mission
                  </p>
                  <h3 className="text-lg font-semibold tracking-tight">
                    Make specialist care simpler and safer to access
                  </h3>
                </div>
              </div>

              <p className="mt-5 text-base leading-relaxed text-foreground">
                Our mission is to make specialist healthcare easier to
                discover, book, and manage by connecting patients with verified
                clinicians, transparent fees, and secure digital scheduling.
              </p>

              <ul className="mt-6 space-y-3 border-t border-border/60 pt-5">
                {MISSION_COMMITMENTS.map((item) => (
                  <li key={item.title} className="flex gap-3">
                    <CheckCircle2Icon
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-teal-600 dark:text-teal-400"
                    />
                    <div>
                      <p className="text-sm font-semibold">{item.title}</p>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      {/* Advisory board */}
      <section
        id="advisory-board"
        aria-labelledby="advisory-board-title"
        className="scroll-mt-20 border-b border-border/60 bg-muted/20"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
                Clinical guidance
              </p>
              <h2
                id="advisory-board-title"
                className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
              >
                Advisory board
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                A multidisciplinary group of clinicians and patient-safety
                specialists helps us keep care pathways accurate, calm, and
                grounded in real clinical practice.
              </p>
            </div>
            <div className="flex max-w-sm items-start gap-2.5 rounded-xl border border-border/70 bg-background p-3.5 text-xs leading-relaxed text-muted-foreground">
              <UsersIcon
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
              />
              <p>
                Advisors guide platform safety and quality. They do not provide
                individual medical advice through CareSync.
              </p>
            </div>
          </div>

          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ADVISORS.map((advisor) => (
              <li
                key={advisor.name}
                className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs"
              >
                <div className="flex items-start gap-3.5">
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-12 shrink-0 items-center justify-center rounded-2xl text-sm font-semibold",
                      advisor.toneClass,
                    )}
                  >
                    {advisor.initials}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold tracking-tight">
                      {advisor.name}
                    </h3>
                    <p className="mt-0.5 text-sm text-emerald-700 dark:text-emerald-400">
                      {advisor.role}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <GraduationCapIcon
                        aria-hidden="true"
                        className="size-3.5 shrink-0"
                      />
                      {advisor.credentials}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {advisor.contribution}
                </p>

                <p className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  <SparklesIcon aria-hidden="true" className="size-3" />
                  {advisor.focus}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Partner centers */}
      <section
        id="partner-centers"
        aria-labelledby="partner-centers-title"
        className="scroll-mt-20 border-b border-border/60"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
              Care network
            </p>
            <h2
              id="partner-centers-title"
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

      {/* Clinical standards */}
      <section
        id="clinical-standards"
        aria-labelledby="clinical-standards-title"
        className="scroll-mt-20 bg-muted/20"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
              How we protect patients
            </p>
            <h2
              id="clinical-standards-title"
              className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
            >
              Clinical standards
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              These six standards guide how CareSync verifies clinicians,
              presents AI guidance, handles payments, and reviews the quality
              of care on the platform.
            </p>
          </div>

          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CLINICAL_STANDARDS.map(
              ({
                number,
                title,
                description,
                icon: Icon,
                iconClassName,
              }) => (
                <li
                  key={number}
                  className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-11 items-center justify-center rounded-xl",
                        iconClassName,
                      )}
                    >
                      <Icon className="size-5" />
                    </span>
                    <span className="text-xs font-semibold tracking-widest text-muted-foreground">
                      {number}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-semibold tracking-tight">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                </li>
              ),
            )}
          </ol>

          <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-amber-500/40 bg-amber-50/70 p-5 sm:flex-row sm:items-start dark:border-amber-400/30 dark:bg-amber-950/20">
            <ShieldCheckIcon
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-400"
            />
            <div className="space-y-1">
              <p className="text-sm font-semibold">
                A note about emergencies and online care
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground">
                CareSync supports finding and booking care, but it is not an
                emergency service. If you or someone else is experiencing
                severe chest pain, difficulty breathing, sudden weakness,
                heavy bleeding, or another life-threatening symptom, call your
                local emergency number or go to the nearest emergency
                department immediately.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section
        aria-labelledby="about-cta-title"
        className="border-t border-border/60"
      >
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="flex flex-col gap-5 rounded-2xl border border-border/70 bg-card p-6 text-card-foreground shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div className="flex items-start gap-3.5">
              <span
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
              >
                <HeartHandshakeIcon className="size-5" />
              </span>
              <div>
                <h2
                  id="about-cta-title"
                  className="text-lg font-semibold tracking-tight"
                >
                  Care that starts with trust
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Find a verified specialist near you, or start with the AI
                  Health Assistant for general guidance on where to seek care.
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button asChild className="h-10 px-4">
                <Link href="/specialists">
                  <StethoscopeIcon aria-hidden="true" />
                  Find a specialist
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
