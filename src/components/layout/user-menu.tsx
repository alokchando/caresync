"use client";

import Link from "next/link";
import {
  CalendarDaysIcon,
  ChevronDownIcon,
  LayoutDashboardIcon,
  Loader2Icon,
  LogOutIcon,
  UserIcon,
} from "lucide-react";

import { RoleBadge } from "@/components/layout/role-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  getAppointmentsHref,
  getDashboardHref,
  getInitials,
  type SessionUser,
} from "@/lib/auth-client";

type UserMenuProps = {
  user: SessionUser;
  isSigningOut: boolean;
  onSignOut: () => void | Promise<void>;
};

export function UserMenu({ user, isSigningOut, onSignOut }: UserMenuProps) {
  const dashboardHref = getDashboardHref(user.role);
  const appointmentsHref = getAppointmentsHref(user.role);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="h-10 gap-2 rounded-lg px-2 data-[state=open]:bg-muted"
          aria-label={`Open account menu for ${user.name}`}
        >
          <Avatar>
            <AvatarImage src={user.image ?? undefined} alt={user.name} />
            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
          </Avatar>
          <span className="hidden max-w-36 truncate text-sm font-medium xl:inline">
            {user.name}
          </span>
          <RoleBadge role={user.role} />
          <ChevronDownIcon
            aria-hidden="true"
            className="size-4 text-muted-foreground"
          />
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64">
        <div className="flex items-center gap-3 px-2 py-2">
          <Avatar size="lg">
            <AvatarImage src={user.image ?? undefined} alt="" />
            <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          </div>
        </div>
        <div className="px-2 pb-2">
          <RoleBadge role={user.role} />
        </div>
        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href={dashboardHref}>
              <LayoutDashboardIcon aria-hidden="true" />
              Dashboard
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={appointmentsHref}>
              <CalendarDaysIcon aria-hidden="true" />
              Appointments
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/profile">
              <UserIcon aria-hidden="true" />
              Profile
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          disabled={isSigningOut}
          onSelect={() => void onSignOut()}
        >
          {isSigningOut ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : (
            <LogOutIcon aria-hidden="true" />
          )}
          {isSigningOut ? "Signing out…" : "Logout"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
