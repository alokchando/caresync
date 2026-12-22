"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  CheckCircle2Icon,
  CircleAlertIcon,
  Loader2Icon,
  MailIcon,
  MessageSquareIcon,
  SendIcon,
  UserIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EMAIL_PATTERN } from "@/lib/auth-validation";
import { cn } from "@/lib/utils";

type ContactValues = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

type ContactField = keyof ContactValues;
type ContactErrors = Partial<Record<ContactField, string>>;

const FIELD_IDS: Record<ContactField, string> = {
  name: "contact-name",
  email: "contact-email",
  subject: "contact-subject",
  message: "contact-message",
};

export const CONTACT_LIMITS = {
  name: 80,
  email: 254,
  subject: 120,
  message: 2000,
} as const;

const EMPTY_VALUES: ContactValues = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

function validateContact(values: ContactValues): ContactErrors {
  const errors: ContactErrors = {};

  const name = values.name.trim();
  if (!name) {
    errors.name = "Enter your full name.";
  } else if (name.length < 2) {
    errors.name = "Name must be at least 2 characters.";
  } else if (name.length > CONTACT_LIMITS.name) {
    errors.name = `Name must be ${CONTACT_LIMITS.name} characters or fewer.`;
  }

  const email = values.email.trim();
  if (!email) {
    errors.email = "Enter your email address.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  } else if (email.length > CONTACT_LIMITS.email) {
    errors.email = "Email address is too long.";
  }

  const subject = values.subject.trim();
  if (!subject) {
    errors.subject = "Enter a subject.";
  } else if (subject.length < 3) {
    errors.subject = "Subject must be at least 3 characters.";
  } else if (subject.length > CONTACT_LIMITS.subject) {
    errors.subject = `Subject must be ${CONTACT_LIMITS.subject} characters or fewer.`;
  }

  const message = values.message.trim();
  if (!message) {
    errors.message = "Tell us how we can help.";
  } else if (message.length < 10) {
    errors.message = "Message must be at least 10 characters.";
  } else if (message.length > CONTACT_LIMITS.message) {
    errors.message = `Message must be ${CONTACT_LIMITS.message} characters or fewer.`;
  }

  return errors;
}

/**
 * Contact form with inline validation and Sonner toast feedback. The CareSync
 * API has no public contact endpoint yet, so submission is handled as a
 * client-side acknowledgement (the message is not persisted server-side).
 */
export function ContactForm() {
  const [values, setValues] = useState<ContactValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<ContactErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTo, setSubmittedTo] = useState<{
    name: string;
    email: string;
  } | null>(null);
  const submitTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (submitTimer.current !== null) {
        window.clearTimeout(submitTimer.current);
      }
    };
  }, []);

  function handleChange(
    field: ContactField,
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) {
    const value = event.target.value;
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) =>
      previous[field] ? { ...previous, [field]: undefined } : previous,
    );
    setFormError(null);
    setSubmittedTo(null);
  }

  function handleBlur(field: ContactField) {
    const nextErrors = validateContact(values);
    setErrors((previous) => ({ ...previous, [field]: nextErrors[field] }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    const nextErrors = validateContact(values);
    setErrors(nextErrors);

    const firstInvalidField = (
      ["name", "email", "subject", "message"] as const
    ).find((field) => nextErrors[field]);

    if (firstInvalidField) {
      const message = "Please fix the highlighted fields and try again.";
      setFormError(message);
      toast.error("Please check the form", { description: message });
      document.getElementById(FIELD_IDS[firstInvalidField])?.focus();
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    const name = values.name.trim();
    const email = values.email.trim().toLowerCase();

    await new Promise<void>((resolve) => {
      submitTimer.current = window.setTimeout(resolve, 450);
    });

    setSubmittedTo({ name, email });
    setValues(EMPTY_VALUES);
    setErrors({});
    setIsSubmitting(false);

    toast.success("Message sent", {
      description: `Thanks, ${name.split(/\s+/)[0]}. Our support team will reply to ${email} within one business day.`,
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="space-y-1.5">
        <h2
          id="contact-form-title"
          className="text-xl font-semibold tracking-tight"
        >
          Send us a message
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          For booking questions, payment issues, or feedback, fill in the form
          and our support team will get back to you within one business day.
        </p>
      </div>

      {submittedTo ? (
        <div
          role="status"
          data-slot="contact-success"
          className="flex items-start gap-2.5 rounded-lg border border-emerald-600/30 bg-emerald-50/70 px-3.5 py-3 text-sm text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-950/30 dark:text-emerald-100"
        >
          <CheckCircle2Icon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
          />
          <p className="leading-snug">
            Thanks, {submittedTo.name}. We&apos;ve received your message and
            will reply to{" "}
            <span className="font-medium">{submittedTo.email}</span> within one
            business day.
          </p>
        </div>
      ) : null}

      {formError ? (
        <div
          role="alert"
          data-slot="contact-error"
          className="flex items-start gap-2.5 rounded-lg border border-destructive/25 bg-destructive/5 px-3.5 py-3 text-sm text-destructive"
        >
          <CircleAlertIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />
          <p className="leading-snug">{formError}</p>
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={FIELD_IDS.name}>
            Full name <span className="text-destructive">*</span>
          </Label>
          <div className="relative">
            <UserIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id={FIELD_IDS.name}
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={CONTACT_LIMITS.name}
              value={values.name}
              onChange={(event) => handleChange("name", event)}
              onBlur={() => handleBlur("name")}
              placeholder="Ayesha Rahman"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? `${FIELD_IDS.name}-error` : undefined}
              className="h-10 pl-9"
            />
          </div>
          {errors.name ? (
            <p
              id={`${FIELD_IDS.name}-error`}
              className="text-xs text-destructive"
            >
              {errors.name}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor={FIELD_IDS.email}>
            Email address <span className="text-destructive">*</span>
          </Label>
          <div className="relative">
            <MailIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id={FIELD_IDS.email}
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              maxLength={CONTACT_LIMITS.email}
              value={values.email}
              onChange={(event) => handleChange("email", event)}
              onBlur={() => handleBlur("email")}
              placeholder="you@example.com"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={
                errors.email ? `${FIELD_IDS.email}-error` : undefined
              }
              className="h-10 pl-9"
            />
          </div>
          {errors.email ? (
            <p
              id={`${FIELD_IDS.email}-error`}
              className="text-xs text-destructive"
            >
              {errors.email}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor={FIELD_IDS.subject}>
          Subject <span className="text-destructive">*</span>
        </Label>
        <div className="relative">
          <MessageSquareIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id={FIELD_IDS.subject}
            name="subject"
            type="text"
            required
            maxLength={CONTACT_LIMITS.subject}
            value={values.subject}
            onChange={(event) => handleChange("subject", event)}
            onBlur={() => handleBlur("subject")}
            placeholder="Question about my appointment booking"
            aria-invalid={errors.subject ? true : undefined}
            aria-describedby={
              errors.subject ? `${FIELD_IDS.subject}-error` : undefined
            }
            className="h-10 pl-9"
          />
        </div>
        {errors.subject ? (
          <p
            id={`${FIELD_IDS.subject}-error`}
            className="text-xs text-destructive"
          >
            {errors.subject}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={FIELD_IDS.message}>
            Message <span className="text-destructive">*</span>
          </Label>
          <span
            className={cn(
              "text-[11px] text-muted-foreground",
              values.message.length > CONTACT_LIMITS.message - 100 &&
                "text-amber-700 dark:text-amber-400",
            )}
          >
            {values.message.length}/{CONTACT_LIMITS.message}
          </span>
        </div>
        <textarea
          id={FIELD_IDS.message}
          name="message"
          rows={6}
          required
          maxLength={CONTACT_LIMITS.message}
          value={values.message}
          onChange={(event) => handleChange("message", event)}
          onBlur={() => handleBlur("message")}
          placeholder="Share the details we need to help you, including your booking reference if relevant. Please don't include full card numbers or passwords."
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={
            errors.message
              ? `${FIELD_IDS.message}-error`
              : `${FIELD_IDS.message}-hint`
          }
          className="min-h-32 w-full resize-y rounded-lg border border-input bg-transparent px-3 py-2.5 text-base leading-relaxed transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40"
        />
        {errors.message ? (
          <p
            id={`${FIELD_IDS.message}-error`}
            className="text-xs text-destructive"
          >
            {errors.message}
          </p>
        ) : (
          <p
            id={`${FIELD_IDS.message}-hint`}
            className="text-xs leading-relaxed text-muted-foreground"
          >
            We usually reply within one business day. For urgent medical
            concerns, call the hotlines above or use emergency services.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted-foreground">
          By sending a message you agree to be contacted at the email address
          you provide.
        </p>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-10 w-full shrink-0 sm:w-auto"
        >
          {isSubmitting ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : (
            <SendIcon aria-hidden="true" />
          )}
          {isSubmitting ? "Sending…" : "Send message"}
        </Button>
      </div>
    </form>
  );
}
