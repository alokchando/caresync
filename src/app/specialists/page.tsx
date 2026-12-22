import type { Metadata } from "next";
import { Suspense } from "react";

import { SpecialistsDirectory } from "@/components/specialists/specialists-directory";

export const metadata: Metadata = {
  title: "Find specialists",
  description:
    "Browse verified doctors by department, consultation fee, city, and experience. Compare profiles and bookmark specialists for later.",
};

export default function SpecialistsPage() {
  return (
    <Suspense fallback={<SpecialistsFallback />}>
      <SpecialistsDirectory />
    </Suspense>
  );
}

function SpecialistsFallback() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="border-b border-border/60 bg-gradient-to-b from-emerald-50/70 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="h-3 w-32 animate-pulse rounded bg-muted" />
          <div className="mt-4 h-9 w-full max-w-xl animate-pulse rounded bg-muted" />
          <div className="mt-4 h-4 w-full max-w-2xl animate-pulse rounded bg-muted" />
        </div>
      </section>
      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className="h-[28rem] animate-pulse rounded-2xl border border-border/70 bg-card" />
          <div className="grid gap-4 xl:grid-cols-2">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-64 animate-pulse rounded-2xl border border-border/70 bg-card"
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
