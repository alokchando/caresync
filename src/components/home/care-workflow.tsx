import {
  CalendarClockIcon,
  CreditCardIcon,
  SearchIcon,
  StethoscopeIcon,
  type LucideIcon,
} from "lucide-react";

type WorkflowStep = {
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
  iconClassName: string;
};

const STEPS: WorkflowStep[] = [
  {
    number: "01",
    title: "Find Doctor",
    description:
      "Search by specialty and city, then compare verified doctors by experience, consultation fee, and location.",
    icon: SearchIcon,
    iconClassName:
      "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  },
  {
    number: "02",
    title: "Pick Slot",
    description:
      "Choose an available date and time that fits your schedule and confirm the visit in a few taps.",
    icon: CalendarClockIcon,
    iconClassName:
      "bg-teal-500/10 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300",
  },
  {
    number: "03",
    title: "Instant Payment",
    description:
      "Pay securely through Stripe Checkout. Your appointment is confirmed as soon as the payment succeeds.",
    icon: CreditCardIcon,
    iconClassName:
      "bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
  },
  {
    number: "04",
    title: "Get Consultation",
    description:
      "Meet your doctor for the visit, with notes, prescriptions, and follow-up details saved to your account.",
    icon: StethoscopeIcon,
    iconClassName:
      "bg-violet-500/10 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
  },
];

export function CareWorkflow() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="care-workflow-title"
      className="scroll-mt-20 border-t border-border/60"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
            How it works
          </p>
          <h2
            id="care-workflow-title"
            className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
          >
            From search to consultation in four simple steps
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Every visit follows the same clear path, so you always know what
            happens next and what you have booked.
          </p>
        </div>

        <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(
            ({ number, title, description, icon: Icon, iconClassName }) => (
              <li key={number} className="relative">
                <div className="flex h-full flex-col rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs transition-all hover:-translate-y-0.5 hover:border-emerald-600/30 hover:shadow-md">
                  <div className="flex items-center justify-between gap-3">
                    <span
                      aria-hidden="true"
                      className={`flex size-11 items-center justify-center rounded-xl ${iconClassName}`}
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
                </div>
              </li>
            ),
          )}
        </ol>
      </div>
    </section>
  );
}
