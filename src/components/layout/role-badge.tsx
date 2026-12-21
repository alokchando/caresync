import { Badge } from "@/components/ui/badge";
import { getRoleLabel, type UserRole } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  admin: "bg-primary text-primary-foreground",
  operator:
    "bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
  user: "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
};

type RoleBadgeProps = {
  role: UserRole;
  className?: string;
};

export function RoleBadge({ role, className }: RoleBadgeProps) {
  return (
    <Badge
      variant="secondary"
      data-role={role}
      className={cn(
        "h-5 px-2 text-[11px] font-semibold tracking-wide uppercase",
        ROLE_BADGE_STYLES[role],
        className,
      )}
    >
      {getRoleLabel(role)}
    </Badge>
  );
}
