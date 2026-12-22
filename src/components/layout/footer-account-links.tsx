"use client";

import Link from "next/link";

import { getAppointmentsHref, getDashboardHref, useAuth } from "@/lib/auth-client";

const LINK_CLASS =
  "text-sm text-muted-foreground transition-colors hover:text-foreground";

export function FooterAccountLinks() {
  const { user, isPending } = useAuth();

  if (isPending) {
    return (
      <ul className="space-y-3" aria-hidden="true">
        <li className="h-4 w-20 animate-pulse rounded bg-muted" />
        <li className="h-4 w-24 animate-pulse rounded bg-muted" />
      </ul>
    );
  }

  const links = user
    ? [
        { href: getDashboardHref(user.role), label: "Dashboard" },
        { href: getAppointmentsHref(user.role), label: "Appointments" },
        { href: "/profile", label: "Profile" },
      ]
    : [
        { href: "/login", label: "Login" },
        { href: "/register", label: "Register" },
      ];

  return (
    <ul className="space-y-2.5">
      {links.map((link) => (
        <li key={link.href}>
          <Link href={link.href} className={LINK_CLASS}>
            {link.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
