"use client";

import Link from "next/link";
import {
  MotionConfig,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import {
  ArrowRightIcon,
  BadgeCheckIcon,
  CalendarCheckIcon,
  CalendarDaysIcon,
  HeartPulseIcon,
  MapPinIcon,
  SearchIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
} from "lucide-react";

import { SpecialtySearchForm } from "@/components/home/specialty-search-form";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  CITY_SUGGESTIONS,
  buildSpecialistsHref,
} from "@/lib/specialists";

const POPULAR_SEARCHES = [
  { specialty: "Cardiology", city: "Dhaka" },
  { specialty: "Dermatology", city: "Chattogram" },
  { specialty: "Pediatrics", city: "Sylhet" },
];

const TRUST_POINTS = [
  { icon: BadgeCheckIcon, label: "Verified specialists" },
  { icon: CalendarCheckIcon, label: "Flexible scheduling" },
  { icon: ShieldCheckIcon, label: "Private & secure" },
];

/**
 * Variants are generated from the reduced-motion preference so the transition
 * can be shortened to zero. The hidden state stays identical on the server and
 * the client (it is what gets serialized into the SSR inline styles), which
 * avoids hydration mismatches; only the transition timing differs.
 */
function getContainerVariants(reduceMotion: boolean): Variants {
  return {
    hidden: {},
    visible: {
      transition: reduceMotion
        ? { duration: 0 }
        : { staggerChildren: 0.09, delayChildren: 0.05 },
    },
  };
}

function getItemVariants(reduceMotion: boolean): Variants {
  return {
    hidden: { opacity: 0, y: 18 },
    visible: {
      opacity: 1,
      y: 0,
      transition: reduceMotion
        ? { duration: 0 }
        : { duration: 0.55, ease: "easeOut" },
    },
  };
}

export function HomeHero() {
  const shouldReduceMotion = useReducedMotion();
  const reduceMotion = Boolean(shouldReduceMotion);
  const containerVariants = getContainerVariants(reduceMotion);
  const itemVariants = getItemVariants(reduceMotion);

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-labelledby="hero-title"
        className="relative isolate overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
        >
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/80 via-background to-background dark:from-emerald-950/25 dark:via-background dark:to-background" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:48px_48px] opacity-40 [mask-image:radial-gradient(ellipse_75%_60%_at_50%_0%,black,transparent)]" />
          <motion.div
            className="absolute -top-28 -left-24 size-[26rem] rounded-full bg-emerald-400/20 blur-3xl dark:bg-emerald-500/10"
            animate={
              shouldReduceMotion
                ? undefined
                : { x: [0, 26, 0], y: [0, 18, 0], scale: [1, 1.06, 1] }
            }
            transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute top-24 -right-28 size-[24rem] rounded-full bg-teal-400/20 blur-3xl dark:bg-teal-500/10"
            animate={
              shouldReduceMotion
                ? undefined
                : { x: [0, -22, 0], y: [0, 16, 0], scale: [1, 1.08, 1] }
            }
            transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>

        <div className="mx-auto grid w-full max-w-6xl gap-14 px-4 pt-14 pb-16 sm:px-6 sm:pt-20 sm:pb-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12 lg:pt-24 lg:pb-28">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.div
              variants={itemVariants}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-600/20 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-300"
            >
              <HeartPulseIcon aria-hidden="true" className="size-3.5" />
              Care that fits your life
            </motion.div>

            <motion.h1
              id="hero-title"
              variants={itemVariants}
              className="mt-5 max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem] lg:leading-[1.05]"
            >
              Find the right specialist,{" "}
              <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 bg-clip-text text-transparent dark:from-emerald-400 dark:via-teal-300 dark:to-cyan-300">
                closer to home.
              </span>
            </motion.h1>

            <motion.p
              variants={itemVariants}
              className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Search trusted doctors and clinics by specialty and city, then book a
              time that fits your schedule — all in one calm, secure place.
            </motion.p>

            <motion.div variants={itemVariants} className="mt-8 max-w-2xl">
              <SpecialtySearchForm />
            </motion.div>

            <motion.div
              variants={itemVariants}
              data-slot="popular-searches"
              className="mt-4 flex max-w-2xl flex-wrap items-center gap-2"
            >
              <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                Popular
              </span>
              {POPULAR_SEARCHES.map((item) => (
                <Link
                  key={`${item.specialty}-${item.city}`}
                  href={buildSpecialistsHref(item)}
                  className="rounded-full border border-border/80 bg-background/70 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-emerald-600/30 hover:bg-emerald-500/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {item.specialty} in {item.city}
                </Link>
              ))}
            </motion.div>

            <motion.ul
              variants={itemVariants}
              className="mt-8 flex max-w-2xl flex-wrap gap-x-6 gap-y-2.5 text-sm text-muted-foreground"
            >
              {TRUST_POINTS.map(({ icon: Icon, label }) => (
                <li key={label} className="inline-flex items-center gap-2">
                  <Icon
                    aria-hidden="true"
                    className="size-4 text-emerald-600 dark:text-emerald-400"
                  />
                  {label}
                </li>
              ))}
            </motion.ul>
          </motion.div>

          <HeroPreview shouldReduceMotion={reduceMotion} />
        </div>
      </section>
      </MotionConfig>
  );
}

function HeroPreview({
  shouldReduceMotion,
}: {
  shouldReduceMotion: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : { duration: 0.7, delay: 0.18, ease: "easeOut" }
      }
      className="relative mx-auto w-full max-w-md lg:max-w-none"
    >
      <div
        aria-hidden="true"
        className="absolute -inset-3 -z-10 rounded-[2.25rem] bg-gradient-to-br from-emerald-500/20 via-teal-500/10 to-transparent blur-2xl"
      />

      {/* The preview card stays still after its entrance animation so its
          link remains easy to click and read. Only the decorative pills and
          background blobs loop. */}
      <div className="relative rounded-[1.75rem] border border-border/70 bg-card/90 p-5 shadow-2xl shadow-emerald-950/10 backdrop-blur sm:p-6 dark:shadow-black/40">
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-sm font-semibold">
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <HeartPulseIcon aria-hidden="true" className="size-4" />
            </span>
            CareSync search
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
            <BadgeCheckIcon aria-hidden="true" className="size-3.5" />
            Verified
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-muted/40 px-3 py-2.5 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <SearchIcon
              aria-hidden="true"
              className="size-3.5 text-muted-foreground"
            />
            Cardiology
          </span>
          <span aria-hidden="true" className="h-3.5 w-px bg-border" />
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <MapPinIcon
              aria-hidden="true"
              className="size-3.5 text-muted-foreground"
            />
            Dhaka
          </span>
        </div>

        <div className="mt-3 rounded-2xl border border-border/70 bg-background/80 p-4">
          <div className="flex items-start gap-3.5">
            <Avatar size="lg" className="size-12">
              <AvatarFallback className="bg-emerald-500/10 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                FR
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold tracking-tight">
                Dr. Farhana Rahman
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Cardiologist · Dhanmondi, Dhaka
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                  <CalendarDaysIcon aria-hidden="true" className="size-3.5" />
                  Today, 4:30 PM
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                  <StethoscopeIcon aria-hidden="true" className="size-3.5" />
                  In-person visit
                </span>
              </div>
            </div>
          </div>

          <Link
            href={buildSpecialistsHref({
              specialty: "Cardiology",
              city: "Dhaka",
            })}
            className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            See cardiologists in Dhaka
            <ArrowRightIcon aria-hidden="true" className="size-4" />
          </Link>
        </div>

        <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <ShieldCheckIcon aria-hidden="true" className="size-3.5" />
          Preview of a specialist match
        </p>
      </div>

      <motion.div
        aria-hidden="true"
        animate={
          shouldReduceMotion ? undefined : { y: [0, -10, 0] }
        }
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.6,
        }}
        className="absolute -top-8 -right-3 hidden items-center gap-2 rounded-2xl border border-border/70 bg-card/95 px-3.5 py-2.5 text-xs font-medium shadow-lg shadow-emerald-950/5 backdrop-blur sm:flex lg:-right-5 dark:shadow-black/30"
      >
        <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
          <CalendarCheckIcon className="size-4" />
        </span>
        Same-day slots
      </motion.div>

      <motion.div
        aria-hidden="true"
        animate={
          shouldReduceMotion ? undefined : { y: [0, 9, 0] }
        }
        transition={{
          duration: 5.5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 0.3,
        }}
        className="absolute -bottom-9 -left-2 hidden items-center gap-2 rounded-2xl border border-border/70 bg-card/95 px-3.5 py-2.5 text-xs font-medium shadow-lg shadow-emerald-950/5 backdrop-blur sm:flex lg:-left-6 dark:shadow-black/30"
      >
        <span className="flex size-7 items-center justify-center rounded-lg bg-teal-500/10 text-teal-700 dark:text-teal-300">
          <MapPinIcon className="size-4" />
        </span>
        {CITY_SUGGESTIONS.length} cities across Bangladesh
      </motion.div>
    </motion.div>
  );
}
