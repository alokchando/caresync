import type { ReactNode } from "react";

import { AuthCard } from "@/components/auth/auth-card";
import { cn } from "@/lib/utils";

export type GuardStatusTone = "neutral" | "danger" | "warning" | "success";

const TONE_STYLES: Record<GuardStatusTone, string> = {
  neutral: "bg-muted text-muted-foreground",
  danger: "bg-destructive/10 text-destructive",
  warning:
    "bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
  success:
    "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
};

type GuardStatusCardProps = {
  /** `data-slot` marker used to identify the guard state. */
  slot: "auth-guard" | "role-guard" | "dashboard-redirect";
  /** `data-state` marker used to identify the specific guard state. */
  state: string;
  icon: ReactNode;
  title: string;
  description: ReactNode;
  tone?: GuardStatusTone;
  role?: "status" | "alert";
  children?: ReactNode;
};

/**
 * Centered full-page status card shown by the route guards while a session is
 * loading, unavailable, redirecting, or restricted. Protected page content is
 * never rendered alongside this card.
 */
export function GuardStatusCard({
  slot,
  state,
  icon,
  title,
  description,
  tone = "neutral",
  role = "status",
  children,
}: GuardStatusCardProps) {
  return (
    <section
      data-slot={slot}
      data-state={state}
      className="flex w-full flex-1 items-center justify-center px-4 py-12 sm:px-6"
    >
      <AuthCard
        role={role}
        aria-live={role === "alert" ? "assertive" : "polite"}
        className="w-full max-w-md p-6 sm:p-8"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <span
            aria-hidden="true"
            className={cn(
              "flex size-12 items-center justify-center rounded-2xl",
              TONE_STYLES[tone],
            )}
          >
            {icon}
          </span>

          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>

          {children ? (
            <div className="flex w-full flex-col gap-2 pt-1">{children}</div>
          ) : null}
        </div>
      </AuthCard>
    </section>
  );
}
