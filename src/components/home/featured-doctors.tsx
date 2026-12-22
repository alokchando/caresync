"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  BadgeCheckIcon,
  BriefcaseMedicalIcon,
  MapPinIcon,
  RefreshCwIcon,
  SparklesIcon,
  WalletIcon,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/auth-shared";
import { fetchFeaturedVerifiedDoctors, type PublicDoctor } from "@/lib/doctors";
import { buildSpecialistsHref } from "@/lib/specialists";

type FeaturedState =
  | { status: "loading"; doctors: PublicDoctor[] }
  | { status: "success"; doctors: PublicDoctor[] }
  | { status: "error"; doctors: PublicDoctor[] };

const INITIAL_STATE: FeaturedState = { status: "loading", doctors: [] };

export function FeaturedDoctors() {
  const [state, setState] = useState<FeaturedState>(INITIAL_STATE);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    fetchFeaturedVerifiedDoctors(controller.signal)
      .then((doctors) => {
        if (!active) return;
        setState({ status: "success", doctors });
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setState({ status: "error", doctors: [] });
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey]);

  function handleRetry() {
    setState({ status: "loading", doctors: [] });
    setReloadKey((key) => key + 1);
  }

  return (
    <section
      id="featured-doctors"
      aria-labelledby="featured-doctors-title"
      aria-busy={state.status === "loading"}
      className="border-t border-border/60 bg-muted/20"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
              <SparklesIcon aria-hidden="true" className="size-3.5" />
              Featured care
            </p>
            <h2
              id="featured-doctors-title"
              className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
            >
              Featured verified doctors
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Verified specialists highlighted by our care team, ready to see
              new patients.
            </p>
          </div>
          <Button asChild variant="outline" className="h-10 w-fit px-4">
            <Link href="/specialists">
              View all specialists
              <ArrowRightIcon aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <div className="mt-8" aria-live="polite">
          {state.status === "loading" ? <FeaturedDoctorsSkeleton /> : null}

          {state.status === "error" ? (
            <div
              role="alert"
              className="flex flex-col items-start gap-4 rounded-2xl border border-border/70 bg-card p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-semibold">
                  We couldn&apos;t load featured doctors right now.
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Check your connection and try again, or browse the full
                  specialist directory.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 px-4"
                  onClick={handleRetry}
                >
                  <RefreshCwIcon aria-hidden="true" />
                  Try again
                </Button>
                <Button asChild className="h-10 px-4">
                  <Link href="/specialists">Browse specialists</Link>
                </Button>
              </div>
            </div>
          ) : null}

          {state.status === "success" && state.doctors.length === 0 ? (
            <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold">
                  No featured doctors yet
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Our team is reviewing specialist profiles. In the meantime,
                  browse all verified doctors in the directory.
                </p>
              </div>
              <Button asChild variant="outline" className="h-10 px-4">
                <Link href="/specialists">Browse specialists</Link>
              </Button>
            </div>
          ) : null}

          {state.status === "success" && state.doctors.length > 0 ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {state.doctors.map((doctor) => (
                <li key={doctor.id}>
                  <DoctorCard doctor={doctor} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function DoctorCard({ doctor }: { doctor: PublicDoctor }) {
  const doctorHref = buildSpecialistsHref({
    specialty: doctor.department,
    city: doctor.location,
  });

  return (
    <article className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs transition-shadow hover:shadow-md">
      <div className="flex items-start gap-3.5">
        <Avatar size="lg" className="size-12">
          {doctor.avatarUrl ? (
            <AvatarImage src={doctor.avatarUrl} alt={doctor.fullName} />
          ) : null}
          <AvatarFallback className="bg-emerald-500/10 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            {getInitials(doctor.fullName)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="truncate text-sm font-semibold tracking-tight">
              {doctor.fullName}
            </h3>
            <span
              title="Verified doctor"
              className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
            >
              <BadgeCheckIcon aria-hidden="true" className="size-3.5" />
              Verified
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {doctor.specialization} · {doctor.department}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <dt className="sr-only">Location</dt>
          <MapPinIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <dd className="truncate">{doctor.location}</dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="sr-only">Experience</dt>
          <BriefcaseMedicalIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <dd>
            {doctor.experienceYears}{" "}
            {doctor.experienceYears === 1 ? "year" : "years"} experience
          </dd>
        </div>
        <div className="flex items-center gap-2">
          <dt className="sr-only">Consultation fee</dt>
          <WalletIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <dd>${doctor.fee} consultation</dd>
        </div>
      </dl>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-border/60 pt-4">
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
          <SparklesIcon aria-hidden="true" className="size-3.5" />
          Featured
        </span>
        <Link
          href={doctorHref}
          className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 transition-colors hover:text-emerald-800 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-emerald-400 dark:hover:text-emerald-300"
        >
          View times
          <ArrowRightIcon aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </article>
  );
}

function FeaturedDoctorsSkeleton() {
  return (
    <div>
      <span className="sr-only">Loading featured doctors…</span>
      <ul
        aria-hidden="true"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {[0, 1, 2].map((item) => (
          <li
            key={item}
            className="animate-pulse rounded-2xl border border-border/70 bg-card p-5"
          >
            <div className="flex items-start gap-3.5">
              <div className="size-12 shrink-0 rounded-full bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-2/3 rounded bg-muted" />
                <div className="h-3 w-1/2 rounded bg-muted" />
              </div>
            </div>
            <div className="mt-5 space-y-2.5">
              <div className="h-3 w-1/2 rounded bg-muted" />
              <div className="h-3 w-2/5 rounded bg-muted" />
              <div className="h-3 w-1/3 rounded bg-muted" />
            </div>
            <div className="mt-5 h-9 rounded-xl bg-muted" />
          </li>
        ))}
      </ul>
    </div>
  );
}
