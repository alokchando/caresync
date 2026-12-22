import {
  CalendarClockIcon,
  CheckCircle2Icon,
  ClockIcon,
  XCircleIcon,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { AppointmentStatus } from "@/lib/appointments";
import { cn } from "@/lib/utils";

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  "in-progress": "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

const STATUS_STYLES: Record<AppointmentStatus, string> = {
  pending:
    "bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
  confirmed:
    "bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
  "in-progress":
    "bg-violet-500/15 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300",
  completed:
    "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  cancelled: "bg-destructive/10 text-destructive dark:bg-destructive/20",
};

const STATUS_ICONS: Record<AppointmentStatus, LucideIcon> = {
  pending: ClockIcon,
  confirmed: CalendarClockIcon,
  "in-progress": ClockIcon,
  completed: CheckCircle2Icon,
  cancelled: XCircleIcon,
};

type AppointmentStatusBadgeProps = {
  status: AppointmentStatus;
  className?: string;
};

export function AppointmentStatusBadge({
  status,
  className,
}: AppointmentStatusBadgeProps) {
  const Icon = STATUS_ICONS[status];

  return (
    <Badge
      variant="secondary"
      data-status={status}
      className={cn("h-6 gap-1.5 px-2.5 font-semibold", STATUS_STYLES[status], className)}
    >
      <Icon aria-hidden="true" />
      {APPOINTMENT_STATUS_LABELS[status]}
    </Badge>
  );
}
