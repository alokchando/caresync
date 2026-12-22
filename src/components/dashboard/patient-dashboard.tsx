"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import {
  BookmarkIcon,
  CalendarDaysIcon,
  HomeIcon,
  ReceiptTextIcon,
  StethoscopeIcon,
  UserIcon,
  type LucideIcon,
} from "lucide-react";

import { PaymentHistory } from "@/components/dashboard/payment-history";
import { SavedSpecialists } from "@/components/dashboard/saved-specialists";
import { RoleBadge } from "@/components/layout/role-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getInitials, useAuth } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

type TabId = "payments" | "specialists";

const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: "payments", label: "Payment history", icon: ReceiptTextIcon },
  { id: "specialists", label: "Saved specialists", icon: BookmarkIcon },
];

/**
 * Patient dashboard workspace.
 *
 * Tabs lazy-load their data the first time they are opened and stay mounted
 * afterwards (`hidden` panel), so switching back is instant and preserves
 * filters/pagination. Each tab is backed by its own API:
 * - Payment history: `GET /api/payments` + PDF invoice download for paid rows
 * - Saved specialists: `GET /api/wishlist` joined with `GET /api/doctors/:id`
 */
export function PatientDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>("payments");
  const [visitedTabs, setVisitedTabs] = useState<Set<TabId>>(
    () => new Set<TabId>(["payments"]),
  );
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});

  if (!user) return null;

  function selectTab(tab: TabId) {
    setActiveTab(tab);
    setVisitedTabs((previous) => {
      if (previous.has(tab)) return previous;
      const next = new Set(previous);
      next.add(tab);
      return next;
    });
  }

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft")
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = TABS.length - 1;

    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = TABS[nextIndex];
    if (!nextTab) return;
    selectTab(nextTab.id);
    tabRefs.current[nextTab.id]?.focus();
  }

  return (
    <section
      data-slot="patient-dashboard"
      aria-labelledby="patient-dashboard-title"
      className="flex w-full flex-1 flex-col bg-gradient-to-b from-emerald-50/60 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background"
    >
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <RoleBadge role={user.role} />
              <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                Patient workspace
              </span>
            </div>
            <h1
              id="patient-dashboard-title"
              className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl"
            >
              Welcome back, {user.name}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Keep your care organized — manage appointments, review payment
              history and download invoices, and revisit your saved specialists.
            </p>
          </div>

          <div className="flex w-fit shrink-0 items-center gap-3 rounded-2xl border border-border/70 bg-card px-4 py-3 text-card-foreground shadow-xs">
            <Avatar size="lg">
              <AvatarImage src={user.image ?? undefined} alt="" />
              <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              {user.email ? (
                <p className="truncate text-xs text-muted-foreground">
                  {user.email}
                </p>
              ) : null}
            </div>
          </div>
        </header>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <Button asChild className="h-10">
            <Link href="/dashboard/patient/appointments">
              <CalendarDaysIcon aria-hidden="true" />
              My appointments
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-10">
            <Link href="/specialists">
              <StethoscopeIcon aria-hidden="true" />
              Find a specialist
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-10">
            <Link href="/profile">
              <UserIcon aria-hidden="true" />
              Edit profile
            </Link>
          </Button>
          <Button asChild variant="ghost" className="h-10">
            <Link href="/">
              <HomeIcon aria-hidden="true" />
              CareSync home
            </Link>
          </Button>
        </div>

        <div className="mt-8">
          <div
            role="tablist"
            aria-label="Patient dashboard sections"
            className="inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-border/70 bg-card p-1 shadow-xs"
          >
            {TABS.map((tab, index) => {
              const Icon = tab.icon;
              const active = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  ref={(node) => {
                    tabRefs.current[tab.id] = node;
                  }}
                  type="button"
                  role="tab"
                  id={`patient-tab-${tab.id}`}
                  aria-selected={active}
                  aria-controls={`patient-panel-${tab.id}`}
                  tabIndex={active ? 0 : -1}
                  onClick={() => selectTab(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {visitedTabs.has("payments") ? (
            <div
              role="tabpanel"
              id="patient-panel-payments"
              aria-labelledby="patient-tab-payments"
              hidden={activeTab !== "payments"}
              className="mt-5"
            >
              <PaymentHistory />
            </div>
          ) : null}

          {visitedTabs.has("specialists") ? (
            <div
              role="tabpanel"
              id="patient-panel-specialists"
              aria-labelledby="patient-tab-specialists"
              hidden={activeTab !== "specialists"}
              className="mt-5"
            >
              <SavedSpecialists />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
