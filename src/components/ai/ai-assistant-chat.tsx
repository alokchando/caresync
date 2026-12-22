"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  BadgeCheckIcon,
  BotIcon,
  CalendarPlusIcon,
  CircleAlertIcon,
  ClockIcon,
  FlagIcon,
  HeartPulseIcon,
  ListChecksIcon,
  Loader2Icon,
  MapPinIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SendHorizontalIcon,
  ShieldAlertIcon,
  SparklesIcon,
  StethoscopeIcon,
  TriangleAlertIcon,
  WalletIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ApiError, getApiErrorCode } from "@/lib/api-client";
import { getInitials, buildLoginHref } from "@/lib/auth-shared";
import type { PublicDoctor } from "@/lib/doctors";
import {
  runTriage,
  SYMPTOMS_MAX_LENGTH,
  SYMPTOMS_MIN_LENGTH,
  TRIAGE_FALLBACK_DISCLAIMER,
  type TriageInput,
  type TriageResponse,
  type TriageUrgency,
} from "@/lib/triage";
import { cn } from "@/lib/utils";

const AI_ASSISTANT_PATH = "/ai-assistant";

const EXAMPLE_PROMPTS = [
  "I've had a persistent dry cough and mild fever for three days.",
  "Recurring migraine with sensitivity to light for the past two weeks.",
  "Sharp chest pain when climbing stairs and shortness of breath.",
] as const;

type ChatMessage =
  | { id: string; role: "user"; content: string }
  | { id: string; role: "assistant"; result: TriageResponse };

type ErrorAction = "retry" | "login" | "none";

type TriageErrorState = {
  title: string;
  description: string;
  tone: "danger" | "warning";
  action: ErrorAction;
};

const URGENCY_META: Record<
  TriageUrgency,
  { label: string; description: string; badgeClass: string; icon: typeof ClockIcon }
> = {
  emergency: {
    label: "Emergency",
    description: "Seek emergency care immediately",
    badgeClass:
      "bg-red-500/15 text-red-700 dark:bg-red-400/15 dark:text-red-300",
    icon: TriangleAlertIcon,
  },
  urgent: {
    label: "Urgent",
    description: "Arrange prompt or same-day care",
    badgeClass:
      "bg-amber-500/15 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
    icon: ClockIcon,
  },
  routine: {
    label: "Routine",
    description: "Schedule a visit with a specialist",
    badgeClass:
      "bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
    icon: StethoscopeIcon,
  },
  "self-care": {
    label: "Self-care",
    description: "Monitor symptoms and seek care if they worsen",
    badgeClass:
      "bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
    icon: HeartPulseIcon,
  },
};

let messageCounter = 0;

function nextMessageId(prefix: string): string {
  messageCounter += 1;
  return `${prefix}-${messageCounter}`;
}

function formatDoctorFee(fee: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(fee);
}

function describeTriageError(error: unknown): TriageErrorState {
  const code = getApiErrorCode(error);
  const status = error instanceof ApiError ? error.status : null;

  if (status === 401 || code === "UNAUTHORIZED") {
    return {
      title: "Your session expired",
      description:
        "Sign in again to continue your conversation with the AI Health Assistant.",
      tone: "warning",
      action: "login",
    };
  }

  if (code === "GEMINI_NOT_CONFIGURED" || status === 503) {
    return {
      title: "AI triage isn't available right now",
      description:
        "The AI Health Assistant isn't configured on this server. You can still browse verified specialists and book an appointment directly.",
      tone: "warning",
      action: "none",
    };
  }

  if (code === "GEMINI_ERROR" || status === 502) {
    return {
      title: "The AI Health Assistant couldn't respond",
      description:
        "The triage service had a temporary problem. Your description is still here — please try again in a moment.",
      tone: "danger",
      action: "retry",
    };
  }

  if (status === 429) {
    return {
      title: "Too many requests",
      description:
        "Please wait a moment before asking the AI Health Assistant again.",
      tone: "warning",
      action: "retry",
    };
  }

  if (status === 400 || code === "VALIDATION_ERROR") {
    return {
      title: "Please check your symptom description",
      description:
        error instanceof ApiError && error.message
          ? error.message
          : `Describe your symptoms in ${SYMPTOMS_MIN_LENGTH}–${SYMPTOMS_MAX_LENGTH} characters and try again.`,
      tone: "warning",
      action: "retry",
    };
  }

  if (status === 403 || code === "FORBIDDEN") {
    return {
      title: "You don't have access to AI triage",
      description:
        "Your account can't use the AI Health Assistant right now. Please browse specialists for care options.",
      tone: "danger",
      action: "none",
    };
  }

  return {
    title: "Couldn't reach the AI Health Assistant",
    description:
      "Check your connection and try again. If symptoms are severe or worsening, seek medical care immediately instead of waiting.",
    tone: "danger",
    action: "retry",
  };
}

function SafetyDisclaimer({ disclaimer }: { disclaimer: string }) {
  return (
    <aside
      role="note"
      aria-labelledby="safety-disclaimer-title"
      className="flex gap-3.5 rounded-2xl border border-amber-500/50 bg-amber-50 p-4 text-amber-950 shadow-xs sm:p-5 dark:border-amber-400/40 dark:bg-amber-950/25 dark:text-amber-100"
    >
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300"
      >
        <ShieldAlertIcon className="size-5" />
      </span>
      <div className="space-y-1.5">
        <h2
          id="safety-disclaimer-title"
          className="text-sm font-semibold tracking-tight sm:text-base"
        >
          Safety notice — not medical advice
        </h2>
        <p className="text-sm leading-relaxed text-amber-900/90 dark:text-amber-100/85">
          {disclaimer}
        </p>
        <p className="text-sm font-semibold text-amber-950 dark:text-amber-50">
          If you think you may have a medical emergency, call your local
          emergency number or go to the nearest emergency department
          immediately.
        </p>
      </div>
    </aside>
  );
}

function RecommendedDoctorCard({ doctor }: { doctor: PublicDoctor }) {
  const languages =
    doctor.languages.length > 0 ? doctor.languages.join(", ") : "English";

  return (
    <article className="flex h-full flex-col rounded-xl border border-border/70 bg-background p-4 shadow-xs">
      <div className="flex items-start gap-3">
        <Avatar className="size-11">
          {doctor.avatarUrl ? (
            <AvatarImage src={doctor.avatarUrl} alt={doctor.fullName} />
          ) : null}
          <AvatarFallback className="bg-emerald-500/10 text-xs font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
            {getInitials(doctor.fullName)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h4 className="text-sm font-semibold tracking-tight">
              <Link
                href={`/specialists/${encodeURIComponent(doctor.id)}`}
                className="underline-offset-4 transition-colors hover:text-emerald-700 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:hover:text-emerald-300"
              >
                {doctor.fullName}
              </Link>
            </h4>
            {doctor.verified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                <BadgeCheckIcon aria-hidden="true" className="size-3" />
                Verified
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {doctor.specialization}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
            {doctor.department}
          </p>
        </div>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <MapPinIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <dt className="sr-only">Location</dt>
          <dd className="truncate">{doctor.location}</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <WalletIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <dt className="sr-only">Consultation fee</dt>
          <dd>{formatDoctorFee(doctor.fee)} consultation</dd>
        </div>
        <div className="flex items-center gap-1.5">
          <ClockIcon aria-hidden="true" className="size-3.5 shrink-0" />
          <dt className="sr-only">Experience</dt>
          <dd>
            {doctor.experienceYears}{" "}
            {doctor.experienceYears === 1 ? "year" : "years"} experience
          </dd>
        </div>
        <div className="flex items-center gap-1.5">
          <dt className="sr-only">Languages</dt>
          <dd className="truncate">{languages}</dd>
        </div>
      </dl>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-3">
        <Link
          href={`/specialists/${encodeURIComponent(doctor.id)}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 underline-offset-4 transition-colors hover:text-emerald-800 hover:underline dark:text-emerald-400 dark:hover:text-emerald-300"
        >
          View profile
          <ArrowRightIcon aria-hidden="true" className="size-3" />
        </Link>
        <Button asChild size="sm" className="h-8 rounded-full px-3">
          <Link href={`/specialists/${encodeURIComponent(doctor.id)}`}>
            <CalendarPlusIcon aria-hidden="true" />
            Book appointment
          </Link>
        </Button>
      </div>
    </article>
  );
}

function TriageResultCard({ result }: { result: TriageResponse }) {
  const { triage, doctors, disclaimer, meta } = result;
  const urgency = URGENCY_META[triage.urgency];
  const UrgencyIcon = urgency.icon;
  const departmentHref = `/specialists?department=${encodeURIComponent(
    triage.recommendedDepartment,
  )}`;

  return (
    <div className="space-y-4">
      {triage.urgency === "emergency" ? (
        <div
          role="alert"
          className="flex gap-2.5 rounded-xl border border-red-500/60 bg-red-50 p-3.5 text-red-900 dark:border-red-400/50 dark:bg-red-950/30 dark:text-red-100"
        >
          <TriangleAlertIcon
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-red-600 dark:text-red-400"
          />
          <div className="space-y-1">
            <p className="text-sm font-semibold">
              Possible emergency — get medical help now
            </p>
            <p className="text-xs leading-relaxed text-red-800/90 dark:text-red-100/85">
              Call your local emergency number or go to the nearest emergency
              department immediately. Do not rely on this chat for urgent care.
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
            urgency.badgeClass,
          )}
        >
          <UrgencyIcon aria-hidden="true" className="size-3.5" />
          {urgency.label} · {urgency.description}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
          <SparklesIcon aria-hidden="true" className="size-3.5" />
          Recommended department
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-600/25 bg-emerald-50/70 p-3.5 dark:border-emerald-400/20 dark:bg-emerald-950/20">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
          >
            <StethoscopeIcon className="size-4.5" />
          </span>
          <div>
            <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
              Recommended department
            </p>
            <p className="text-base font-semibold tracking-tight">
              {triage.recommendedDepartment}
            </p>
          </div>
        </div>
        <Button asChild variant="outline" size="sm" className="h-8">
          <Link href={departmentHref}>
            Browse {triage.recommendedDepartment}
          </Link>
        </Button>
      </div>

      <div>
        <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Triage summary
        </h4>
        <p className="mt-1.5 text-sm leading-relaxed text-foreground">
          {triage.summary}
        </p>
      </div>

      {triage.redFlags.length > 0 ? (
        <div className="rounded-xl border border-amber-500/40 bg-amber-50/70 p-3.5 dark:border-amber-400/30 dark:bg-amber-950/20">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-amber-800 uppercase dark:text-amber-300">
            <FlagIcon aria-hidden="true" className="size-3.5" />
            Warning signs to watch for
          </h4>
          <ul className="mt-2 space-y-1.5 text-sm text-amber-950 dark:text-amber-100">
            {triage.redFlags.map((flag) => (
              <li key={flag} className="flex gap-2">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-amber-600 dark:bg-amber-400" />
                <span className="leading-relaxed">{flag}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {triage.nextSteps.length > 0 ? (
        <div>
          <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <ListChecksIcon aria-hidden="true" className="size-3.5" />
            Suggested next steps
          </h4>
          <ol className="mt-2 space-y-1.5 text-sm">
            {triage.nextSteps.map((step, index) => (
              <li key={step} className="flex gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
                >
                  {index + 1}
                </span>
                <span className="leading-relaxed text-foreground">{step}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <StethoscopeIcon aria-hidden="true" className="size-3.5" />
            Recommended doctors
            <span className="font-normal normal-case">
              ({doctors.length})
            </span>
          </h4>
          <Link
            href={departmentHref}
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400"
          >
            See all specialists
            <ArrowRightIcon aria-hidden="true" className="size-3" />
          </Link>
        </div>

        {doctors.length > 0 ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {doctors.map((doctor) => (
              <RecommendedDoctorCard key={doctor.id} doctor={doctor} />
            ))}
          </div>
        ) : (
          <div className="mt-3 rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            No specialists are currently listed in{" "}
            {triage.recommendedDepartment}.{" "}
            <Link
              href="/specialists"
              className="font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400"
            >
              Browse all specialists
            </Link>{" "}
            to find care.
          </div>
        )}
      </div>

      <div className="space-y-1.5 border-t border-border/60 pt-3">
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
          <ShieldAlertIcon
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0 text-amber-600 dark:text-amber-400"
          />
          <span>{disclaimer}</span>
        </p>
        {meta.model ? (
          <p className="text-[10px] text-muted-foreground/80">
            Triage generated by {meta.model}. Always confirm with a licensed
            clinician.
          </p>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Chat-style AI triage intake. Each message calls `POST /api/ai/triage` and
 * renders the triage summary, recommended department, matching doctors with
 * booking links, and the safety disclaimer.
 */
export function AiAssistantChat() {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<TriageErrorState | null>(null);
  const [lastRequest, setLastRequest] = useState<TriageInput | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const latestDisclaimer =
    [...messages]
      .reverse()
      .find(
        (message): message is Extract<ChatMessage, { role: "assistant" }> =>
          message.role === "assistant",
      )?.result.disclaimer ?? TRIAGE_FALLBACK_DISCLAIMER;

  useEffect(() => {
    if (messages.length === 0 && !pending && !error) return;
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, pending, error]);

  async function executeTriage(request: TriageInput) {
    setPending(true);
    setError(null);

    try {
      const result = await runTriage(request);
      setMessages((current) => [
        ...current,
        { id: nextMessageId("assistant"), role: "assistant", result },
      ]);
      setLastRequest(null);
    } catch (caught: unknown) {
      if (caught instanceof DOMException && caught.name === "AbortError") {
        return;
      }

      if (caught instanceof ApiError && caught.status === 401) {
        toast.error("Session expired", {
          description:
            "Please sign in again to continue using the AI Health Assistant.",
        });
        router.replace(buildLoginHref(AI_ASSISTANT_PATH));
      }

      setError(describeTriageError(caught));
    } finally {
      setPending(false);
    }
  }

  async function sendMessage() {
    if (pending) return;

    const symptoms = input.trim();
    if (symptoms.length < SYMPTOMS_MIN_LENGTH) {
      setValidationError(
        `Please describe your symptoms in at least ${SYMPTOMS_MIN_LENGTH} characters.`,
      );
      textareaRef.current?.focus();
      return;
    }
    if (symptoms.length > SYMPTOMS_MAX_LENGTH) {
      setValidationError(
        `Please keep your description under ${SYMPTOMS_MAX_LENGTH} characters.`,
      );
      textareaRef.current?.focus();
      return;
    }

    setValidationError(null);

    const priorUserMessages = messages
      .filter(
        (message): message is Extract<ChatMessage, { role: "user" }> =>
          message.role === "user",
      )
      .map((message) => message.content);

    const historyText = priorUserMessages.join("\n").trim();
    const request: TriageInput = {
      symptoms,
      ...(historyText
        ? { history: historyText.slice(-SYMPTOMS_MAX_LENGTH) }
        : {}),
    };

    setMessages((current) => [
      ...current,
      { id: nextMessageId("user"), role: "user", content: symptoms },
    ]);
    setInput("");
    setLastRequest(request);

    await executeTriage(request);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void sendMessage();
    }
  }

  function handleRetry() {
    if (!lastRequest || pending) return;
    void executeTriage(lastRequest);
  }

  function handleReset() {
    if (pending) return;
    setMessages([]);
    setInput("");
    setError(null);
    setLastRequest(null);
    setValidationError(null);
    textareaRef.current?.focus();
  }

  function applyExample(prompt: string) {
    setInput(prompt);
    setValidationError(null);
    textareaRef.current?.focus();
  }

  const trimmedLength = input.trim().length;
  const remaining = SYMPTOMS_MAX_LENGTH - input.length;

  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-emerald-50/60 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-5 px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
              <BotIcon aria-hidden="true" className="size-3.5" />
              AI Health Assistant
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Describe your symptoms, find the right care
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Share what you&apos;re experiencing to get general triage
              guidance, a recommended CareSync department, and doctors you can
              book with.
            </p>
          </div>

          {messages.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              disabled={pending}
              className="h-9 w-fit shrink-0"
            >
              <RotateCcwIcon aria-hidden="true" />
              New conversation
            </Button>
          ) : null}
        </header>

        <SafetyDisclaimer disclaimer={latestDisclaimer} />

        <section
          aria-label="AI triage chat"
          className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-border/70 bg-card text-card-foreground shadow-xs"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-muted/30 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex size-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
              >
                <BotIcon className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold tracking-tight">
                  Symptom triage
                </p>
                <p className="text-[11px] text-muted-foreground">
                  General guidance only · not a diagnosis
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-emerald-500"
              />
              CareSync AI
            </span>
          </div>

          <div
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            aria-label="Triage conversation"
            className="flex-1 space-y-4 px-4 py-5 sm:px-5"
          >
            {messages.length === 0 && !pending && !error ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border/80 bg-muted/20 px-5 py-8 text-center">
                <span
                  aria-hidden="true"
                  className="flex size-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
                >
                  <SparklesIcon className="size-5" />
                </span>
                <div className="max-w-md space-y-1.5">
                  <h2 className="text-base font-semibold tracking-tight">
                    What symptoms are you having?
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Include when they started, how severe they feel, and any
                    related history. The assistant will suggest a department
                    and matching specialists.
                  </p>
                </div>
                <div className="mt-1 flex w-full flex-col gap-2 sm:max-w-lg">
                  {EXAMPLE_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => applyExample(prompt)}
                      className="rounded-xl border border-border/70 bg-background px-3.5 py-2.5 text-left text-xs leading-relaxed text-muted-foreground transition-colors hover:border-emerald-500/40 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-sm"
                    >
                      “{prompt}”
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Click an example to edit it, or type your own below.
                </p>
              </div>
            ) : null}

            {messages.map((message) =>
              message.role === "user" ? (
                <div key={message.id} className="flex justify-end">
                  <div className="max-w-[88%] rounded-2xl rounded-br-md bg-emerald-600 px-4 py-2.5 text-sm leading-relaxed text-white shadow-xs sm:max-w-[75%]">
                    <span className="sr-only">You said: </span>
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </div>
                </div>
              ) : (
                <div key={message.id} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="hidden size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 sm:flex dark:bg-emerald-400/15 dark:text-emerald-300"
                  >
                    <BotIcon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1 rounded-2xl rounded-tl-md border border-border/70 bg-background p-4 shadow-xs sm:p-5">
                    <p className="mb-3 text-xs font-semibold text-muted-foreground">
                      CareSync AI
                    </p>
                    <TriageResultCard result={message.result} />
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-border/60 pt-3">
                      <Button asChild variant="outline" size="sm" className="h-8">
                        <Link
                          href={`/specialists?department=${encodeURIComponent(
                            message.result.triage.recommendedDepartment,
                          )}`}
                        >
                          <StethoscopeIcon aria-hidden="true" />
                          View {message.result.triage.recommendedDepartment}{" "}
                          specialists
                        </Link>
                      </Button>
                      <Button asChild size="sm" className="h-8">
                        <Link
                          href={`/specialists?department=${encodeURIComponent(
                            message.result.triage.recommendedDepartment,
                          )}`}
                        >
                          <CalendarPlusIcon aria-hidden="true" />
                          Book an appointment
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              ),
            )}

            {pending ? (
              <div className="flex gap-3" role="status">
                <span
                  aria-hidden="true"
                  className="hidden size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 sm:flex dark:bg-emerald-400/15 dark:text-emerald-300"
                >
                  <BotIcon className="size-4" />
                </span>
                <div className="flex items-center gap-2.5 rounded-2xl rounded-tl-md border border-border/70 bg-background px-4 py-3 text-sm text-muted-foreground shadow-xs">
                  <Loader2Icon
                    aria-hidden="true"
                    className="size-4 animate-spin text-emerald-600 dark:text-emerald-400"
                  />
                  Reviewing your symptoms…
                </div>
              </div>
            ) : null}

            {error ? (
              <div
                role="alert"
                className={cn(
                  "flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-start sm:justify-between",
                  error.tone === "danger"
                    ? "border-destructive/40 bg-destructive/5"
                    : "border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/20",
                )}
              >
                <div className="flex gap-2.5">
                  <CircleAlertIcon
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 size-4.5 shrink-0",
                      error.tone === "danger"
                        ? "text-destructive"
                        : "text-amber-600 dark:text-amber-400",
                    )}
                  />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">{error.title}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {error.description}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                  {error.action === "retry" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={handleRetry}
                      disabled={pending || !lastRequest}
                      className="h-8"
                    >
                      <RefreshCwIcon aria-hidden="true" />
                      Try again
                    </Button>
                  ) : null}
                  {error.action === "login" ? (
                    <Button asChild size="sm" className="h-8">
                      <Link href={buildLoginHref(AI_ASSISTANT_PATH)}>
                        Sign in again
                      </Link>
                    </Button>
                  ) : null}
                  <Button asChild size="sm" variant="ghost" className="h-8">
                    <Link href="/specialists">Browse specialists</Link>
                  </Button>
                </div>
              </div>
            ) : null}

            <div ref={endRef} aria-hidden="true" />
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-border/60 bg-muted/20 p-4 sm:p-5"
          >
            <label
              htmlFor="triage-symptoms"
              className="text-xs font-medium text-foreground"
            >
              Describe your symptoms
            </label>
            <textarea
              id="triage-symptoms"
              ref={textareaRef}
              value={input}
              onChange={(event) => {
                setInput(event.target.value);
                if (validationError) setValidationError(null);
              }}
              onKeyDown={handleKeyDown}
              rows={3}
              maxLength={SYMPTOMS_MAX_LENGTH}
              placeholder="For example: I've had a sore throat, mild fever, and cough since Monday…"
              aria-invalid={validationError ? true : undefined}
              aria-describedby={
                validationError ? "triage-validation-error" : "triage-hint"
              }
              className="mt-2 min-h-24 w-full resize-y rounded-xl border border-input bg-background px-3.5 py-3 text-sm leading-relaxed shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30"
            />

            {validationError ? (
              <p
                id="triage-validation-error"
                role="alert"
                className="mt-2 flex items-center gap-1.5 text-xs text-destructive"
              >
                <CircleAlertIcon aria-hidden="true" className="size-3.5" />
                {validationError}
              </p>
            ) : null}

            <div className="mt-3 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p
                  id="triage-hint"
                  className="text-[11px] leading-relaxed text-muted-foreground"
                >
                  Press Enter to send · Shift + Enter for a new line. Do not
                  include sensitive financial or identification numbers.
                </p>
                <p
                  className={cn(
                    "text-[11px] text-muted-foreground",
                    remaining < 100 && "text-amber-700 dark:text-amber-400",
                  )}
                >
                  {input.length}/{SYMPTOMS_MAX_LENGTH} characters
                </p>
              </div>

              <Button
                type="submit"
                disabled={pending || trimmedLength === 0}
                className="h-10 w-full shrink-0 sm:w-auto"
              >
                {pending ? (
                  <Loader2Icon aria-hidden="true" className="animate-spin" />
                ) : (
                  <SendHorizontalIcon aria-hidden="true" />
                )}
                {pending ? "Analyzing…" : "Get guidance"}
              </Button>
            </div>
          </form>
        </section>

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          CareSync AI helps you choose where to seek care. It does not diagnose
          conditions, prescribe medication, or replace a licensed clinician.{" "}
          <Link
            href="/specialists"
            className="font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400"
          >
            Browse specialists
          </Link>
        </p>
      </div>
    </div>
  );
}
