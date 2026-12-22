"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDaysIcon,
  ChevronRightIcon,
  HeartPulseIcon,
  LayoutDashboardIcon,
  Loader2Icon,
  LogInIcon,
  LogOutIcon,
  MenuIcon,
  UserIcon,
  UserPlusIcon,
  type LucideIcon,
} from "lucide-react";

import { RoleBadge } from "@/components/layout/role-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  getAppointmentsHref,
  getDashboardHref,
  getInitials,
  type SessionUser,
} from "@/lib/auth-client";
import { isNavLinkActive, NAV_LINKS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

type MobileNavProps = {
  user: SessionUser | null;
  isPending: boolean;
  isSigningOut: boolean;
  onSignOut: () => void | Promise<void>;
};

type SheetLinkProps = {
  href: string;
  icon: LucideIcon;
  onNavigate: () => void;
  children: ReactNode;
};

function SheetLink({ href, icon: Icon, onNavigate, children }: SheetLinkProps) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
    >
      <Icon aria-hidden="true" className="size-4" />
      {children}
    </Link>
  );
}

export function MobileNav({
  user,
  isPending,
  isSigningOut,
  onSignOut,
}: MobileNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  function close() {
    setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Open navigation menu">
          <MenuIcon aria-hidden="true" className="size-5" />
        </Button>
      </SheetTrigger>

      <SheetContent side="right" className="gap-0 p-0">
        <SheetHeader className="border-b border-border/70 px-5 py-4 pr-12 text-left">
          <SheetTitle className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <HeartPulseIcon aria-hidden="true" className="size-4.5" />
            </span>
            CareSync
          </SheetTitle>
          <SheetDescription className="sr-only">
            Primary navigation and account options
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          <nav aria-label="Mobile primary">
            <ul className="space-y-1">
              {NAV_LINKS.map((link) => {
                const active = isNavLinkActive(pathname, link.href);
                const Icon = link.icon;

                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={close}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        active
                          ? "bg-muted text-foreground"
                          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                      )}
                    >
                      <Icon
                        aria-hidden="true"
                        className={cn(
                          "size-4.5",
                          active ? "text-primary" : "text-muted-foreground",
                        )}
                      />
                      <span className="flex-1">{link.label}</span>
                      <ChevronRightIcon
                        aria-hidden="true"
                        className="size-4 text-muted-foreground/70"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="my-5 h-px bg-border" />

          {isPending ? (
            <div
              role="status"
              className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground"
            >
              <Loader2Icon aria-hidden="true" className="size-4 animate-spin" />
              Checking your session…
            </div>
          ) : user ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-muted/40 p-3">
                <Avatar size="lg">
                  <AvatarImage src={user.image ?? undefined} alt="" />
                  <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {user.email}
                  </p>
                  <RoleBadge role={user.role} className="mt-1.5" />
                </div>
              </div>

              <div className="grid gap-1">
                <SheetLink
                  href={getDashboardHref(user.role)}
                  icon={LayoutDashboardIcon}
                  onNavigate={close}
                >
                  Dashboard
                </SheetLink>
                <SheetLink
                  href={getAppointmentsHref(user.role)}
                  icon={CalendarDaysIcon}
                  onNavigate={close}
                >
                  Appointments
                </SheetLink>
                <SheetLink href="/profile" icon={UserIcon} onNavigate={close}>
                  Profile
                </SheetLink>
              </div>

              <Button
                variant="destructive"
                className="h-9 w-full justify-start"
                disabled={isSigningOut}
                onClick={() => {
                  close();
                  void onSignOut();
                }}
              >
                {isSigningOut ? (
                  <Loader2Icon aria-hidden="true" className="animate-spin" />
                ) : (
                  <LogOutIcon aria-hidden="true" />
                )}
                {isSigningOut ? "Signing out…" : "Logout"}
              </Button>
            </div>
          ) : (
            <div className="grid gap-2">
              <Button asChild variant="outline" className="h-9 w-full">
                <Link href="/login" onClick={close}>
                  <LogInIcon aria-hidden="true" />
                  Login
                </Link>
              </Button>
              <Button asChild className="h-9 w-full">
                <Link href="/register" onClick={close}>
                  <UserPlusIcon aria-hidden="true" />
                  Register
                </Link>
              </Button>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
