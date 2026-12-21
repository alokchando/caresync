"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BriefcaseMedicalIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  CircleIcon,
  ImageIcon,
  Loader2Icon,
  MailIcon,
  UserPlusIcon,
  UserRoundIcon,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { AuthCard } from "@/components/auth/auth-card";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { PasswordInput } from "@/components/auth/password-input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  authClient,
  buildLoginHref,
  getInitials,
  normalizeRole,
  resolvePostAuthRedirect,
  sanitizeNextPath,
  useAuth,
} from "@/lib/auth-client";
import {
  getAuthErrorCode,
  getAuthErrorMessage,
} from "@/lib/auth-errors";
import {
  AVATAR_URL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_RULES,
  normalizeEmail,
  validateSignUp,
  type RegisterableRole,
  type SignUpFieldErrors,
  type SignUpValues,
} from "@/lib/auth-validation";
import { cn } from "@/lib/utils";

type SignUpField = keyof SignUpValues;

const FIELD_ORDER: SignUpField[] = [
  "name",
  "email",
  "password",
  "role",
  "image",
];

const FIELD_IDS: Record<SignUpField, string> = {
  name: "register-name",
  email: "register-email",
  password: "register-password",
  role: "register-role-user",
  image: "register-image",
};

const ROLE_OPTIONS: {
  value: RegisterableRole;
  label: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    value: "user",
    label: "Patient",
    description: "Book visits, track appointments, and manage your care.",
    icon: UserRoundIcon,
  },
  {
    value: "operator",
    label: "Operator",
    description: "Coordinate schedules, bookings, and patient support.",
    icon: BriefcaseMedicalIcon,
  },
];

const INITIAL_VALUES: SignUpValues = {
  name: "",
  email: "",
  password: "",
  role: "user",
  image: "",
};

export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { seedUser } = useAuth();
  const safeNext = sanitizeNextPath(searchParams.get("next"));
  const loginHref = buildLoginHref(safeNext);
  const [values, setValues] = useState<SignUpValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<SignUpFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const isBusy = isSubmitting || isGoogleLoading;

  const trimmedImage = values.image.trim();
  const previewImage =
    !errors.image && /^https?:\/\//i.test(trimmedImage)
      ? trimmedImage
      : undefined;
  const avatarInitials = values.name.trim()
    ? getInitials(values.name)
    : "CS";

  const passwordDescribedBy = [
    "register-password-rules",
    errors.password ? "register-password-error" : null,
  ]
    .filter(Boolean)
    .join(" ");

  function handleChange(field: Exclude<SignUpField, "role">, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) =>
      previous[field] ? { ...previous, [field]: undefined } : previous,
    );
    setFormError(null);
  }

  function handleRoleChange(role: RegisterableRole) {
    setValues((previous) => ({ ...previous, role }));
    setErrors((previous) =>
      previous.role ? { ...previous, role: undefined } : previous,
    );
    setFormError(null);
  }

  function handleBlur(field: SignUpField) {
    const nextErrors = validateSignUp(values);
    setErrors((previous) => ({ ...previous, [field]: nextErrors[field] }));
  }

  function handleGoogleError(message: string) {
    setFormError(message);
    toast.error("Google sign-up failed", { description: message });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isBusy) return;

    const nextErrors = validateSignUp(values);
    setErrors(nextErrors);

    const firstInvalidField = FIELD_ORDER.find((field) => nextErrors[field]);
    if (firstInvalidField) {
      setFormError("Please fix the highlighted fields and try again.");
      document.getElementById(FIELD_IDS[firstInvalidField])?.focus();
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    const trimmedAvatar = values.image.trim();

    try {
      const { data, error } = await authClient.signUp.email({
        name: values.name.trim(),
        email: normalizeEmail(values.email),
        password: values.password,
        role: values.role,
        image: trimmedAvatar || undefined,
      });

      if (error) {
        const message = getAuthErrorMessage(
          error,
          "We couldn't create your account. Please try again.",
        );
        setFormError(message);
        toast.error("Couldn't create your account", { description: message });

        const code = getAuthErrorCode(error);
        if (
          code === "USER_ALREADY_EXISTS" ||
          code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
        ) {
          setErrors((previous) => ({ ...previous, email: message }));
        }
        return;
      }

      const result = data as {
        token?: string | null;
        user?: { role?: unknown; [key: string]: unknown } | null;
      } | null;
      const assignedRole = normalizeRole(result?.user?.role ?? values.role);

      // When the server requires email verification (or disables auto sign-in),
      // no session is created yet, so send the visitor to login.
      if (result?.token === null) {
        toast.success("Account created", {
          description: "Log in with your new account to continue.",
        });
        router.replace(loginHref);
        router.refresh();
        return;
      }

      // Seed the session provider so the guarded destination renders right
      // away (and can't mistake the fresh sign-up for a signed-out visitor).
      seedUser(
        result?.user ?? {
          name: values.name.trim(),
          email: normalizeEmail(values.email),
          image: trimmedAvatar || null,
          role: assignedRole,
        },
      );
      toast.success("Welcome to CareSync", {
        description: "Your account is ready. Opening your dashboard…",
      });
      router.replace(resolvePostAuthRedirect(assignedRole, safeNext));
      router.refresh();
    } catch (error) {
      const message = getAuthErrorMessage(
        error,
        "We couldn't create your account. Check your connection and try again.",
      );
      setFormError(message);
      toast.error("Couldn't create your account", { description: message });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthCard className="p-6 sm:p-8">
      <div className="mb-6">
        <span className="mb-5 flex size-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
          <UserPlusIcon aria-hidden="true" className="size-5" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">
          Create your CareSync account
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Join as a patient or operator and set up your care workspace in a
          couple of minutes.
        </p>
      </div>

      <GoogleAuthButton
        mode="signup"
        nextPath={safeNext}
        disabled={isSubmitting}
        onError={handleGoogleError}
        onLoadingChange={setIsGoogleLoading}
      />

      <div
        className="relative my-6"
        role="separator"
        aria-label="Or continue with email"
      >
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
          <Label htmlFor="register-name">Full name</Label>
          <div className="relative">
            <UserRoundIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="register-name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="e.g. Nusrat Jahan"
              maxLength={NAME_MAX_LENGTH}
              value={values.name}
              onChange={(event) => handleChange("name", event.target.value)}
              onBlur={() => handleBlur("name")}
              disabled={isBusy}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "register-name-error" : undefined}
              className="h-10 pl-9"
            />
          </div>
          {errors.name ? (
            <p
              id="register-name-error"
              className="text-xs font-medium text-destructive"
            >
              {errors.name}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="register-email">Email address</Label>
          <div className="relative">
            <MailIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="register-email"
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
              aria-describedby={
                errors.email ? "register-email-error" : undefined
              }
              className="h-10 pl-9"
            />
          </div>
          {errors.email ? (
            <p
              id="register-email-error"
              className="text-xs font-medium text-destructive"
            >
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="register-password">Password</Label>
          <PasswordInput
            id="register-password"
            name="password"
            autoComplete="new-password"
            placeholder="Create a strong password"
            maxLength={PASSWORD_MAX_LENGTH}
            value={values.password}
            onChange={(event) => handleChange("password", event.target.value)}
            onBlur={() => handleBlur("password")}
            disabled={isBusy}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={passwordDescribedBy}
          />
          <ul
            id="register-password-rules"
            aria-label="Password requirements"
            className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs"
          >
            {PASSWORD_RULES.map((rule) => {
              const met = rule.test(values.password);
              return (
                <li
                  key={rule.id}
                  className={cn(
                    "flex items-center gap-1.5 transition-colors",
                    met
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-muted-foreground",
                  )}
                >
                  {met ? (
                    <CheckCircle2Icon
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                  ) : (
                    <CircleIcon
                      aria-hidden="true"
                      className="size-3.5 shrink-0"
                    />
                  )}
                  <span>{rule.label}</span>
                  <span className="sr-only">
                    {met ? " — met" : " — not met"}
                  </span>
                </li>
              );
            })}
          </ul>
          {errors.password ? (
            <p
              id="register-password-error"
              className="text-xs font-medium text-destructive"
            >
              {errors.password}
            </p>
          ) : null}
        </div>

        <fieldset>
          <legend className="mb-2.5 text-sm font-medium">
            I&apos;m joining as
          </legend>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {ROLE_OPTIONS.map((option) => {
              const checked = values.role === option.value;
              const Icon = option.icon;

              return (
                <label
                  key={option.value}
                  htmlFor={`register-role-${option.value}`}
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                    checked
                      ? "border-primary bg-primary/[0.04] shadow-xs"
                      : "border-border hover:bg-muted/40",
                    isBusy && "cursor-not-allowed opacity-60",
                  )}
                >
                  <input
                    id={`register-role-${option.value}`}
                    type="radio"
                    name="role"
                    value={option.value}
                    checked={checked}
                    onChange={() => handleRoleChange(option.value)}
                    disabled={isBusy}
                    className="sr-only"
                  />
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                      checked
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium">
                        {option.label}
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                          checked
                            ? "border-primary bg-primary"
                            : "border-muted-foreground/40",
                        )}
                      >
                        {checked ? (
                          <span className="size-1.5 rounded-full bg-primary-foreground" />
                        ) : null}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                      {option.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {errors.role ? (
            <p className="mt-1.5 text-xs font-medium text-destructive">
              {errors.role}
            </p>
          ) : null}
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor="register-image">
            Avatar URL{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </Label>
          <div className="flex items-start gap-3">
            <Avatar size="lg" className="mt-0.5 shrink-0">
              {previewImage ? (
                <AvatarImage key={previewImage} src={previewImage} alt="" />
              ) : null}
              <AvatarFallback className="text-xs font-medium">
                {avatarInitials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="relative">
                <ImageIcon
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="register-image"
                  name="image"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="https://example.com/photo.jpg"
                  maxLength={AVATAR_URL_MAX_LENGTH}
                  value={values.image}
                  onChange={(event) =>
                    handleChange("image", event.target.value)
                  }
                  onBlur={() => handleBlur("image")}
                  disabled={isBusy}
                  aria-invalid={Boolean(errors.image)}
                  aria-describedby={
                    errors.image
                      ? "register-image-error"
                      : "register-image-hint"
                  }
                  className="h-10 pl-9"
                />
              </div>
              {errors.image ? (
                <p
                  id="register-image-error"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.image}
                </p>
              ) : (
                <p
                  id="register-image-hint"
                  className="text-xs leading-relaxed text-muted-foreground"
                >
                  Paste a direct image link. We&apos;ll use your initials if
                  you leave this blank.
                </p>
              )}
            </div>
          </div>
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
            <UserPlusIcon aria-hidden="true" />
          )}
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <div className="mt-6 border-t border-border/70 pt-5 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={loginHref}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Log in
        </Link>
      </div>
    </AuthCard>
  );
}
