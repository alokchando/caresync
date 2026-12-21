"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CircleAlertIcon,
  Loader2Icon,
  LogInIcon,
  MailIcon,
} from "lucide-react";
import { toast } from "sonner";

import { AuthCard } from "@/components/auth/auth-card";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  authClient,
  buildRegisterHref,
  normalizeRole,
  resolvePostAuthRedirect,
  sanitizeNextPath,
  useAuth,
} from "@/lib/auth-client";
import {
  getAuthErrorMessage,
  getOAuthCallbackErrorMessage,
} from "@/lib/auth-errors";
import {
  normalizeEmail,
  validateLogin,
  type LoginFieldErrors,
} from "@/lib/auth-validation";

type LoginField = keyof LoginFieldErrors;

const FIELD_IDS: Record<LoginField, string> = {
  email: "login-email",
  password: "login-password",
};

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { seedUser } = useAuth();
  const safeNext = sanitizeNextPath(searchParams.get("next"));
  const registerHref = buildRegisterHref(safeNext);
  const oauthErrorCode = searchParams.get("error");
  const oauthErrorMessage = oauthErrorCode
    ? getOAuthCallbackErrorMessage(oauthErrorCode)
    : null;

  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(oauthErrorMessage);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const oauthErrorShown = useRef(false);

  const isBusy = isSubmitting || isGoogleLoading;

  // Google OAuth failures come back to /login?error=... . Show a safe,
  // mapped toast once and remove the error params from the address bar.
  useEffect(() => {
    if (!oauthErrorCode || oauthErrorShown.current) return;

    oauthErrorShown.current = true;
    toast.error("Google sign-in didn't complete", {
      description: getOAuthCallbackErrorMessage(oauthErrorCode),
    });

    const url = new URL(window.location.href);
    url.searchParams.delete("error");
    url.searchParams.delete("error_description");
    window.history.replaceState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  }, [oauthErrorCode]);

  function handleChange(field: LoginField, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) =>
      previous[field] ? { ...previous, [field]: undefined } : previous,
    );
    setFormError(null);
  }

  function handleBlur(field: LoginField) {
    const nextErrors = validateLogin(values);
    setErrors((previous) => ({ ...previous, [field]: nextErrors[field] }));
  }

  function handleGoogleError(message: string) {
    setFormError(message);
    toast.error("Google sign-in failed", { description: message });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy) return;

    const nextErrors = validateLogin(values);
    setErrors(nextErrors);

    const firstInvalidField = (["email", "password"] as const).find(
      (field) => nextErrors[field],
    );
    if (firstInvalidField) {
      setFormError("Please fix the highlighted fields and try again.");
      document.getElementById(FIELD_IDS[firstInvalidField])?.focus();
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    try {
      const { data, error } = await authClient.signIn.email({
        email: normalizeEmail(values.email),
        password: values.password,
      });

      if (error) {
        const message = getAuthErrorMessage(
          error,
          "We couldn't log you in. Check your details and try again.",
        );
        setFormError(message);
        toast.error("Unable to log in", { description: message });
        return;
      }

      const role = normalizeRole(data?.user?.role);
      // Seed the session provider so the guarded destination renders right
      // away (and can't mistake the fresh login for a signed-out visitor).
      seedUser(
        data?.user ?? {
          email: normalizeEmail(values.email),
          role,
        },
      );
      toast.success("Welcome back", {
        description: "You're signed in. Opening your dashboard…",
      });
      router.replace(resolvePostAuthRedirect(role, safeNext));
      router.refresh();
    } catch (error) {
      const message = getAuthErrorMessage(
        error,
        "We couldn't log you in. Check your connection and try again.",
      );
      setFormError(message);
      toast.error("Unable to log in", { description: message });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard className="p-6 sm:p-8">
      <div className="mb-6">
        <span className="mb-5 flex size-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
          <LogInIcon aria-hidden="true" className="size-5" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Log in to see your appointments and keep your care on track.
        </p>
      </div>

      <GoogleAuthButton
        mode="login"
        nextPath={safeNext}
        disabled={isSubmitting}
        onError={handleGoogleError}
        onLoadingChange={setIsGoogleLoading}
      />

      <div className="relative my-6" role="separator" aria-label="Or continue with email">
        <div className="absolute inset-0 flex items-center" aria-hidden="true">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-card px-3 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            or continue with email
          </span>
        </div>
      </div>

      {formError ? (
        <div
          role="alert"
          data-slot="auth-error"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
        >
          <CircleAlertIcon
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />
          <p className="leading-snug">{formError}</p>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="login-email">Email address</Label>
          <div className="relative">
            <MailIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="login-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@example.com"
              value={values.email}
              onChange={(event) => handleChange("email", event.target.value)}
              onBlur={() => handleBlur("email")}
              disabled={isBusy}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              className="h-10 pl-9"
            />
          </div>
          {errors.email ? (
            <p
              id="login-email-error"
              className="text-xs font-medium text-destructive"
            >
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="login-password">Password</Label>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={values.password}
            onChange={(event) => handleChange("password", event.target.value)}
            onBlur={() => handleBlur("password")}
            disabled={isBusy}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password ? "login-password-error" : undefined
            }
          />
          {errors.password ? (
            <p
              id="login-password-error"
              className="text-xs font-medium text-destructive"
            >
              {errors.password}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          className="h-10 w-full"
          // Keep focus in the active field on mousedown so blur validation
          // can't insert an error and shift the button away from the cursor
          // before the click lands. The submit handler validates everything.
          onMouseDown={(event) => event.preventDefault()}
          disabled={isBusy}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? (
            <Loader2Icon aria-hidden="true" className="animate-spin" />
          ) : (
            <LogInIcon aria-hidden="true" />
          )}
          {isSubmitting ? "Logging in…" : "Log in"}
        </Button>
      </form>

      <div className="mt-6 border-t border-border/70 pt-5 text-center text-sm text-muted-foreground">
        New to CareSync?{" "}
        <Link
          href={registerHref}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </div>
    </AuthCard>
  );
}
