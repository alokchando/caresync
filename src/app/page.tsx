"use client";

import { useState } from "react";
import {
  CheckIcon,
  Loader2Icon,
  PaletteIcon,
  ServerIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { API_BASE_URL, ApiError, apiClient } from "@/lib/api-client";

type HealthResponse = {
  status?: string;
};

const FOUNDATION = [
  "Next.js App Router with TypeScript",
  "Tailwind CSS v4",
  "shadcn/ui components with Lucide icons",
  "Sonner toasts wired to the active theme",
  "Persisted light, dark, and system themes",
];

export default function Home() {
  const [isChecking, setIsChecking] = useState(false);

  async function handleHealthCheck() {
    setIsChecking(true);
    try {
      const data = await apiClient.get<HealthResponse>("/api/health");
      toast.success("API connection healthy", {
        description: `The CareSync API responded with status "${data?.status ?? "ok"}".`,
      });
    } catch (error) {
      const description =
        error instanceof ApiError
          ? error.message
          : "An unexpected error occurred while contacting the API.";
      toast.error("API connection failed", { description });
    } finally {
      setIsChecking(false);
    }
  }

  function handleToastDemo() {
    toast.info("Sonner is ready", {
      description:
        "Use toast.success(), toast.error(), and toast.info() instead of browser dialogs.",
    });
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-12 px-6 py-16">
      <section className="max-w-2xl space-y-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-medium text-muted-foreground">
          <ShieldCheckIcon aria-hidden="true" className="size-3.5" />
          Patient, operator, and admin workspaces
        </span>
        <div className="space-y-4">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Care, coordinated from one place.
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
            CareSync helps patients book appointments, operators manage
            schedules, and administrators keep the clinic running smoothly.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button size="lg" onClick={handleHealthCheck} disabled={isChecking}>
            {isChecking ? (
              <Loader2Icon aria-hidden="true" className="animate-spin" />
            ) : (
              <ServerIcon aria-hidden="true" />
            )}
            {isChecking ? "Checking API…" : "Check API connection"}
          </Button>
          <Button size="lg" variant="outline" onClick={handleToastDemo}>
            <SparklesIcon aria-hidden="true" />
            Show a toast
          </Button>
        </div>
      </section>

      <section
        aria-label="Project foundation"
        className="grid gap-4 md:grid-cols-3"
      >
        <Card>
          <CardHeader>
            <span className="mb-1 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CheckIcon aria-hidden="true" className="size-4.5" />
            </span>
            <CardTitle>Foundation ready</CardTitle>
            <CardDescription>
              Everything you need to start building CareSync features.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {FOUNDATION.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckIcon
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-primary"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <span className="mb-1 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <PaletteIcon aria-hidden="true" className="size-4.5" />
            </span>
            <CardTitle>Theme that sticks</CardTitle>
            <CardDescription>
              Light, dark, or match the system — saved between visits.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              Open the toggle in the header to switch appearances. Your choice
              is stored in localStorage and applied before the page paints, so
              there is no flash of the wrong theme.
            </p>
            <p>
              Toasts, cards, and menus all follow the active theme
              automatically.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <span className="mb-1 flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ServerIcon aria-hidden="true" className="size-4.5" />
            </span>
            <CardTitle>API client ready</CardTitle>
            <CardDescription>
              Cookie-based auth works across the client and Express API.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>
              Every request made with{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs text-foreground">
                apiClient
              </code>{" "}
              sends the Better Auth session cookie by default.
            </p>
            <div className="rounded-lg border border-border bg-muted/50 p-3">
              <p className="text-xs font-medium text-foreground">
                Configured API base URL
              </p>
              <p className="mt-1 font-mono text-xs break-all text-muted-foreground">
                {API_BASE_URL}
              </p>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
