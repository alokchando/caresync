const METRICS = [
  {
    value: "12",
    label: "Care departments",
    detail: "Specialist care across major medical fields",
  },
  {
    value: "8",
    label: "Cities covered",
    detail: "Find doctors across Bangladesh",
  },
  {
    value: "4.9/5",
    label: "Patient rating",
    detail: "From post-visit patient feedback",
  },
  {
    value: "24/7",
    label: "Online booking",
    detail: "Reserve a slot whenever it suits you",
  },
];

export function MetricsBanner() {
  return (
    <section
      aria-label="CareSync at a glance"
      className="relative isolate overflow-hidden bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-900 text-white"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:42px_42px] opacity-60 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_50%,black,transparent)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 -z-10 size-72 rounded-full bg-teal-400/20 blur-3xl"
      />

      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wide text-emerald-300 uppercase">
              CareSync at a glance
            </p>
            <h2 className="mt-1.5 text-xl font-semibold tracking-tight sm:text-2xl">
              Trusted care, clearly measured
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-emerald-100/80">
            A simple directory and booking flow built around verified doctors
            and secure payments.
          </p>
        </div>

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {METRICS.map((metric) => (
            <li
              key={metric.label}
              className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm"
            >
              <p className="text-3xl font-semibold tracking-tight text-white tabular-nums sm:text-4xl">
                {metric.value}
              </p>
              <p className="mt-1.5 text-sm font-semibold text-emerald-50">
                {metric.label}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-100/70">
                {metric.detail}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
