import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";

import {
  DEPARTMENT_DETAILS,
  HOME_DEPARTMENT_NAMES,
  type DepartmentSummary,
} from "@/lib/care-directory";
import { buildSpecialistsHref } from "@/lib/specialists";
import { cn } from "@/lib/utils";

export const HOME_DEPARTMENTS: DepartmentSummary[] =
  HOME_DEPARTMENT_NAMES.map((name) => ({
    name,
    ...DEPARTMENT_DETAILS[name],
  }));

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
