import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function AuthCard({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="auth-card"
      className={cn(
        "w-full rounded-2xl border border-border/80 bg-card text-card-foreground shadow-sm",
        className,
      )}
      {...props}
    />
  );
}
