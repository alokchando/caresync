import type { ReactNode } from "react";
import {
  CalendarCheckIcon,
  HeartPulseIcon,
  ShieldCheckIcon,
  StethoscopeIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

type Highlight = {
  icon: LucideIcon;
  title: string;
  description: string;
};

const HIGHLIGHTS: Highlight[] = [
  {
    icon: StethoscopeIcon,
    title: "Specialist search",
    description: "Browse doctors, clinics, and departments by what you need.",
  },
  {
    icon: CalendarCheckIcon,
    title: "Scheduling that fits",
    description:
      "Book available slots and keep upcoming visits easy to find.",
  },
  {
    icon: UsersIcon,
    title: "A workspace for your role",
    description:
      "Patients, operators, and admins each get the tools they need.",
  },
];

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <section className="relative flex w-full flex-1 items-center overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
      >
        <div className="absolute -top-28 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl dark:bg-emerald-400/10" />
        <div className="absolute -bottom-24 right-0 h-72 w-96 rounded-full bg-teal-500/10 blur-3xl dark:bg-teal-400/10" />
      </div>

      <div className="mx-auto grid w-full max-w-6xl items-stretch gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-12 lg:py-16">
        <aside className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden rounded-3xl bg-emerald-950 p-10 text-emerald-50 lg:flex">
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 15% 15%, rgba(52, 211, 153, 0.24), transparent 45%), radial-gradient(circle at 85% 85%, rgba(45, 212, 191, 0.18), transparent 42%)",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.08]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, white 1px, transparent 0)",
              backgroundSize: "22px 22px",
            }}
          />

          <div className="relative">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-950 shadow-sm">
                <HeartPulseIcon aria-hidden="true" className="size-5" />
              </span>
              <span className="text-base font-semibold tracking-tight text-white">
                CareSync
              </span>
            </div>

            <div className="mt-14 max-w-md space-y-4">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-100/15 bg-emerald-100/10 px-3 py-1 text-[11px] font-medium tracking-wide text-emerald-100 uppercase">
                <ShieldCheckIcon aria-hidden="true" className="size-3.5" />
                One account, every care step
              </span>
              <h2 className="text-3xl font-semibold tracking-tight text-balance text-white xl:text-4xl">
                Care that stays in sync with your life.
              </h2>
              <p className="text-sm leading-relaxed text-emerald-100/75 sm:text-base">
                Find the right specialist, book visits around your schedule,
                and keep every appointment organized in one calm place.
              </p>
            </div>
          </div>

          <ul className="relative mt-10 space-y-5">
            {HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex gap-3.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-emerald-100/15 bg-emerald-100/10 text-emerald-100">
                  <Icon aria-hidden="true" className="size-4.5" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-white">{title}</p>
                  <p className="text-sm leading-relaxed text-emerald-100/70">
                    {description}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <p className="relative mt-10 flex items-center gap-2 border-t border-emerald-100/10 pt-6 text-xs text-emerald-100/60">
            <ShieldCheckIcon aria-hidden="true" className="size-3.5" />
            Role-based workspaces for patients, operators, and administrators.
          </p>
        </aside>

        <div className="mx-auto flex w-full max-w-[460px] items-center lg:mx-0 lg:justify-self-end">
          <div className="w-full">{children}</div>
        </div>
      </div>
    </section>
  );
}
