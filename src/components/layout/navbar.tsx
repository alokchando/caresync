"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { HeartPulseIcon } from "lucide-react";
import { toast } from "sonner";

import { MobileNav } from "@/components/layout/mobile-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { authClient, useAuth } from "@/lib/auth-client";
import { isNavLinkActive, NAV_LINKS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isPending, clearSession } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const pendingSignOutRef = useRef(false);

  function announceSignOut() {
    clearSession();
    toast.success("Signed out", {
      description: "You have been signed out of CareSync.",
    });
    router.refresh();
  }

  // After a successful sign-out, wait until the router has left the current
  // page before clearing the client session. Clearing while still on a
  // dashboard would race the navigation home with AuthGuard's redirect to
  // /login?next=... .
  useEffect(() => {
    if (!pendingSignOutRef.current || pathname !== "/") return;

    pendingSignOutRef.current = false;
    clearSession();
    toast.success("Signed out", {
      description: "You have been signed out of CareSync.",
    });
    router.refresh();
  }, [clearSession, pathname, router]);

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);

    try {
      const { error } = await authClient.signOut();
      if (error) {
        throw new Error(error.message || "Unable to sign out. Please try again.");
      }

      if (pathname === "/") {
        announceSignOut();
      } else {
        pendingSignOutRef.current = true;
        router.replace("/");
      }
    } catch (error) {
      toast.error("Couldn't sign you out", {
        description:
          error instanceof Error && error.message
            ? error.message
            : "Please check your connection and try again.",
      });
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="CareSync home"
          className="flex shrink-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <HeartPulseIcon aria-hidden="true" className="size-5" />
          </span>
          <span className="text-base font-semibold tracking-tight">
            CareSync
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden xl:block">
          <ul className="flex items-center gap-0.5">
            {NAV_LINKS.map((link) => {
              const active = isNavLinkActive(pathname, link.href);

              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "inline-flex items-center rounded-lg px-2.5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <div className="hidden items-center gap-1 xl:flex">
            <ThemeToggle />

            {isPending ? (
              <div
                role="status"
                aria-label="Checking session"
                className="ml-1 flex items-center gap-2"
              >
                <div className="size-8 animate-pulse rounded-full bg-muted" />
                <div className="h-4 w-20 animate-pulse rounded bg-muted" />
              </div>
            ) : user ? (
              <UserMenu
                user={user}
                isSigningOut={isSigningOut}
                onSignOut={handleSignOut}
              />
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="ml-1">
                  <Link href="/login">Login</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/register">Register</Link>
                </Button>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 xl:hidden">
            <ThemeToggle />
            <MobileNav
              user={user}
              isPending={isPending}
              isSigningOut={isSigningOut}
              onSignOut={handleSignOut}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
