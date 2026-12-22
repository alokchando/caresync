import Link from "next/link";
import {
  ArrowUpRightIcon,
  BabyIcon,
  BoneIcon,
  BrainIcon,
  HeartPulseIcon,
  SparklesIcon,
  StethoscopeIcon,
  type LucideIcon,
} from "lucide-react";

import { buildSpecialistsHref } from "@/lib/specialists";
import { cn } from "@/lib/utils";

type DepartmentCard = {
  name: string;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
};

export const HOME_DEPARTMENTS: DepartmentCard[] = [
  {
    name: "Cardiology",
    description:
      "Heart rhythm, blood pressure, and preventive cardiac care from experienced cardiologists.",
    icon: HeartPulseIcon,
    iconClassName:
      "bg-rose-500/10 text-rose-700 dark:bg-rose-400/10 dark:text-rose-300",
  },
  {
    name: "Neurology",
    description:
      "Evaluation and follow-up for migraine, epilepsy, stroke recovery, and nerve disorders.",
    icon: BrainIcon,
    iconClassName:
      "bg-violet-500/10 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
  },
  {
    name: "Pediatrics",
    description:
      "Newborn, child, and adolescent health, growth checks, and vaccination schedules.",
    icon: BabyIcon,
    iconClassName:
      "bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
  },
  {
    name: "Dermatology",
    description:
      "Evidence-based care for acne, eczema, psoriasis, skin infections, and hair loss.",
    icon: SparklesIcon,
    iconClassName:
      "bg-amber-500/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  },
  {
    name: "Orthopedics",
    description:
      "Bone, joint, and spine care, including sports injuries, arthritis, and fracture recovery.",
    icon: BoneIcon,
    iconClassName:
      "bg-orange-500/10 text-orange-700 dark:bg-orange-400/10 dark:text-orange-300",
  },
  {
    name: "General Medicine",
    description:
      "Everyday illness, chronic condition management, and routine health checkups.",
    icon: StethoscopeIcon,
    iconClassName:
      "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  },
];

export function DepartmentGrid() {
  return (
    <section
      id="departments"
      aria-labelledby="departments-title"
      className="border-t border-border/60"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
            Care departments
          </p>
          <h2
            id="departments-title"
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
          {HOME_DEPARTMENTS.map(
            ({ name, description, icon: Icon, iconClassName }) => (
              <li key={name}>
                <Link
                  href={buildSpecialistsHref({ specialty: name })}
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
  );
}
