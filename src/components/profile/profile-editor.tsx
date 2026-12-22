"use client";

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CameraIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  FileTextIcon,
  HospitalIcon,
  LayoutDashboardIcon,
  Loader2Icon,
  MailIcon,
  PhoneIcon,
  RefreshCwIcon,
  SaveIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserIcon,
  UserRoundIcon,
} from "lucide-react";
import { toast } from "sonner";

import { RoleBadge } from "@/components/layout/role-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, getApiErrorCode } from "@/lib/api-client";
import { buildLoginHref, getInitials, useAuth } from "@/lib/auth-client";
import {
  AvatarUploadError,
  uploadAvatarToImgbb,
  validateAvatarFile,
} from "@/lib/imgbb";
import {
  fetchProfile,
  PROFILE_LIMITS,
  updateProfile,
  validateProfile,
  type ProfileField,
  type ProfileFieldErrors,
  type ProfileUpdateInput,
  type ProfileUser,
} from "@/lib/profile";
import { cn } from "@/lib/utils";

type LoadState = "loading" | "ready" | "error";
type TextProfileField = "name" | "bio" | "phone" | "clinic";

const FIELD_IDS: Record<ProfileField, string> = {
  name: "profile-name",
  bio: "profile-bio",
  phone: "profile-phone",
  avatarUrl: "profile-avatar-file",
  clinic: "profile-clinic",
};

const EMPTY_VALUES: ProfileUpdateInput = {
  name: "",
  bio: "",
  phone: "",
  avatarUrl: "",
};

function profileToValues(profile: ProfileUser): ProfileUpdateInput {
  const values: ProfileUpdateInput = {
    name: profile.name,
    bio: profile.bio,
    phone: profile.phone,
    avatarUrl: profile.avatarUrl,
  };
  if (profile.role === "operator" || profile.role === "admin") {
    values.clinic = profile.clinic;
  }
  return values;
}

function describeLoadError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session expired. Please sign in again to view your profile.";
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "The profile service is temporarily unavailable. Please try again in a moment.";
    }
    if (error.message) return error.message;
  }
  return "We couldn't load your profile right now. Please try again.";
}

function describeSaveError(error: unknown): string {
  const code = getApiErrorCode(error);
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session expired. Please sign in again to save your profile.";
    }
    if (error.status === 404 || code === "USER_NOT_FOUND") {
      return "We couldn't find your account. Try signing in again.";
    }
    if (error.status === 400 || code === "VALIDATION_ERROR") {
      return error.message || "Please check the highlighted fields and try again.";
    }
    if (error.status === 413) {
      return "That change is too large to save. Try a shorter bio or a smaller image.";
    }
    if (error.status === 0) {
      return "We couldn't reach the CareSync API. Check your connection and try again.";
    }
    if (error.status >= 500) {
      return "The profile service had a problem saving your changes. Please try again.";
    }
    return error.message || "We couldn't save your profile right now.";
  }
  return "We couldn't save your profile right now. Please try again.";
}

/**
 * Profile editor for the signed-in user. Loads the full profile from
 * `GET /api/auth/me`, uploads a new avatar to ImgBB, and saves name, bio,
 * phone, and avatarUrl via `PATCH /api/auth/profile`.
 */
export function ProfileEditor() {
  const router = useRouter();
  const { user: sessionUser, updateUser, clearSession } = useAuth();

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [profile, setProfile] = useState<ProfileUser | null>(null);

  const [values, setValues] = useState<ProfileUpdateInput>(EMPTY_VALUES);
  const [errors, setErrors] = useState<ProfileFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const uploadAbortRef = useRef<AbortController | null>(null);

  function clearPreviewUrl() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
  }

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    fetchProfile(controller.signal)
      .then((loaded) => {
        if (!active) return;
        setProfile(loaded);
        setValues(profileToValues(loaded));
        updateUser({ ...loaded, image: loaded.avatarUrl || null });
        setErrors({});
        setFormError(null);
        setAvatarError(null);
        setSaved(false);
        setLoadError(null);
        setLoadState("ready");
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }

        if (error instanceof ApiError && error.status === 401) {
          toast.error("Session expired", {
            description: "Please sign in again to view your profile.",
          });
          setLoadState("error");
          setLoadError(describeLoadError(error));
          clearSession();
          router.replace(buildLoginHref("/profile"));
          return;
        }

        setLoadState("error");
        setLoadError(describeLoadError(error));
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [reloadKey, router, updateUser, clearSession]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
      uploadAbortRef.current?.abort();
    };
  }, []);

  function handleRetryLoad() {
    setLoadError(null);
    setLoadState("loading");
    setReloadKey((key) => key + 1);
  }

  function handleChange(field: TextProfileField, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) =>
      previous[field] ? { ...previous, [field]: undefined } : previous,
    );
    setFormError(null);
    setSaved(false);
  }

  function handleBlur(field: ProfileField) {
    const nextErrors = validateProfile(values);
    setErrors((previous) => ({ ...previous, [field]: nextErrors[field] }));
  }

  async function handleAvatarSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Allow choosing the same file again after an error or removal.
    event.target.value = "";
    if (!file || isUploadingAvatar || isSaving) return;

    const validationError = validateAvatarFile(file);
    if (validationError) {
      setAvatarError(validationError);
      toast.error("Can't use that photo", { description: validationError });
      return;
    }

    setAvatarError(null);
    setFormError(null);
    setSaved(false);

    clearPreviewUrl();
    const objectUrl = URL.createObjectURL(file);
    previewUrlRef.current = objectUrl;
    setPreviewUrl(objectUrl);

    uploadAbortRef.current?.abort();
    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setIsUploadingAvatar(true);

    try {
      const uploaded = await uploadAvatarToImgbb(file, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;

      setValues((previous) => ({ ...previous, avatarUrl: uploaded.url }));
      setErrors((previous) => ({ ...previous, avatarUrl: undefined }));
      clearPreviewUrl();
      toast.success("Photo uploaded", {
        description: "Your new photo is ready. Save changes to update your profile.",
      });
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      clearPreviewUrl();
      const message =
        error instanceof AvatarUploadError
          ? error.message
          : "Couldn't upload that photo. Check your connection and try again.";
      setAvatarError(message);
      toast.error("Photo upload failed", { description: message });
    } finally {
      if (uploadAbortRef.current === controller) {
        uploadAbortRef.current = null;
      }
      if (!controller.signal.aborted) {
        setIsUploadingAvatar(false);
      }
    }
  }

  function handleRemoveAvatar() {
    if (isUploadingAvatar || isSaving) return;
    clearPreviewUrl();
    setValues((previous) => ({ ...previous, avatarUrl: "" }));
    setErrors((previous) => ({ ...previous, avatarUrl: undefined }));
    setAvatarError(null);
    setFormError(null);
    setSaved(false);
  }

  function handleReset() {
    if (!profile || isSaving || isUploadingAvatar) return;
    clearPreviewUrl();
    setValues(profileToValues(profile));
    setErrors({});
    setFormError(null);
    setAvatarError(null);
    setSaved(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving || isUploadingAvatar) return;

    const nextErrors = validateProfile(values);
    setErrors(nextErrors);

    const firstInvalidField = (
      ["name", "phone", "bio", "clinic"] as const
    ).find((field) => nextErrors[field]);

    if (firstInvalidField) {
      const message = "Please fix the highlighted fields and try again.";
      setFormError(message);
      setSaved(false);
      toast.error("Please check your profile", { description: message });
      document.getElementById(FIELD_IDS[firstInvalidField])?.focus();
      return;
    }

    setFormError(null);
    setSaved(false);
    setIsSaving(true);

    try {
      const updated = await updateProfile(values);
      setProfile(updated);
      setValues(profileToValues(updated));
      setErrors({});
      setSaved(true);
      // Keep the navbar/account menu in sync with the saved name and avatar.
      updateUser({ ...updated, image: updated.avatarUrl || null });
      toast.success("Profile updated", {
        description: "Your changes have been saved to your CareSync account.",
      });
    } catch (error: unknown) {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Session expired", {
          description: "Please sign in again to update your profile.",
        });
        clearSession();
        router.replace(buildLoginHref("/profile"));
        return;
      }
      const message = describeSaveError(error);
      setFormError(message);
      toast.error("Couldn't update profile", { description: message });
    } finally {
      setIsSaving(false);
    }
  }

  const avatarSrc =
    loadState === "ready"
      ? (previewUrl ?? (values.avatarUrl || null))
      : (sessionUser?.image ?? null);
  const displayName =
    values.name.trim() || profile?.name || sessionUser?.name || "CareSync member";
  const displayEmail = profile?.email || sessionUser?.email || "";
  const displayRole = profile?.role ?? sessionUser?.role ?? "user";
  const hasAvatar = Boolean(previewUrl || values.avatarUrl);
  const busy = isSaving || isUploadingAvatar;

  return (
    <div className="flex flex-1 flex-col bg-gradient-to-b from-emerald-50/60 via-background to-background dark:from-emerald-950/20 dark:via-background dark:to-background">
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:bg-emerald-400/10 dark:text-emerald-300">
              <UserRoundIcon aria-hidden="true" className="size-3.5" />
              Account settings
            </span>
            <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Your profile
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Update your name, contact number, bio, and profile photo. Changes
              are saved to your CareSync account and used across your care
              experience.
            </p>
          </div>
          <Button asChild variant="outline" className="h-9 w-fit shrink-0">
            <Link href={profile ? `/dashboard/${displayRole === "user" ? "patient" : displayRole}` : "/dashboard"}>
              <LayoutDashboardIcon aria-hidden="true" />
              Dashboard
            </Link>
          </Button>
        </header>

        {loadState === "loading" ? (
          <div
            aria-busy="true"
            aria-label="Loading profile"
            className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]"
          >
            <div className="space-y-6 rounded-2xl border border-border/70 bg-card p-6 shadow-xs sm:p-8">
              <div className="flex items-center gap-4">
                <div className="size-24 animate-pulse rounded-full bg-muted" />
                <div className="space-y-2">
                  <div className="h-4 w-32 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-48 animate-pulse rounded bg-muted" />
                </div>
              </div>
              <div className="h-10 w-full animate-pulse rounded-lg bg-muted" />
              <div className="h-10 w-full animate-pulse rounded-lg bg-muted" />
              <div className="h-28 w-full animate-pulse rounded-lg bg-muted" />
            </div>
            <div className="h-64 animate-pulse rounded-2xl border border-border/70 bg-card" />
          </div>
        ) : null}

        {loadState === "error" ? (
          <div
            role="alert"
            className="mx-auto mt-8 max-w-xl rounded-2xl border border-destructive/30 bg-card p-6 text-center shadow-xs sm:p-8"
          >
            <span
              aria-hidden="true"
              className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive"
            >
              <CircleAlertIcon className="size-5" />
            </span>
            <h2 className="mt-4 text-lg font-semibold tracking-tight">
              We couldn&apos;t load your profile
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {loadError}
            </p>
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              <Button type="button" onClick={handleRetryLoad} className="h-10">
                <RefreshCwIcon aria-hidden="true" />
                Try again
              </Button>
              <Button asChild variant="outline" className="h-10">
                <Link href="/contact">Contact support</Link>
              </Button>
            </div>
          </div>
        ) : null}

        {loadState === "ready" ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl border border-border/70 bg-card p-6 text-card-foreground shadow-xs sm:p-8"
            >
              <section aria-labelledby="profile-photo-title">
                <h2
                  id="profile-photo-title"
                  className="text-base font-semibold tracking-tight"
                >
                  Profile photo
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  This photo appears next to your name in CareSync.
                </p>

                <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center">
                  <div className="relative w-fit">
                    <Avatar className="size-24 text-xl">
                      <AvatarImage
                        key={avatarSrc ?? "no-avatar"}
                        src={avatarSrc ?? undefined}
                        alt={displayName}
                      />
                      <AvatarFallback className="bg-emerald-500/10 text-xl font-semibold text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
                        {getInitials(displayName)}
                      </AvatarFallback>
                    </Avatar>
                    {isUploadingAvatar ? (
                      <span
                        role="status"
                        aria-label="Uploading photo"
                        className="absolute inset-0 flex items-center justify-center rounded-full bg-background/75 text-emerald-700 backdrop-blur-[1px] dark:text-emerald-300"
                      >
                        <Loader2Icon
                          aria-hidden="true"
                          className="size-6 animate-spin"
                        />
                      </span>
                    ) : null}
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={busy}
                        className="h-9"
                      >
                        {isUploadingAvatar ? (
                          <Loader2Icon
                            aria-hidden="true"
                            className="animate-spin"
                          />
                        ) : (
                          <CameraIcon aria-hidden="true" />
                        )}
                        {isUploadingAvatar
                          ? "Uploading…"
                          : hasAvatar
                            ? "Change photo"
                            : "Upload photo"}
                      </Button>
                      {hasAvatar ? (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={handleRemoveAvatar}
                          disabled={busy}
                          className="h-9 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2Icon aria-hidden="true" />
                          Remove
                        </Button>
                      ) : null}
                    </div>

                    <input
                      ref={fileInputRef}
                      id="profile-avatar-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={(event) => void handleAvatarSelected(event)}
                      disabled={busy}
                      className="sr-only"
                      aria-describedby="profile-avatar-hint"
                    />

                    <p
                      id="profile-avatar-hint"
                      className="text-xs leading-relaxed text-muted-foreground"
                    >
                      JPG, PNG, WebP, or GIF up to 5 MB. Photos are uploaded to
                      ImgBB and saved when you click Save changes.
                    </p>

                    <p
                      aria-live="polite"
                      className={cn(
                        "text-xs font-medium",
                        isUploadingAvatar
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-muted-foreground",
                      )}
                    >
                      {isUploadingAvatar ? "Uploading photo to ImgBB…" : null}
                    </p>
                  </div>
                </div>

                {avatarError ? (
                  <p
                    role="alert"
                    data-slot="avatar-error"
                    className="mt-3 flex items-start gap-1.5 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2.5 text-xs leading-relaxed text-destructive"
                  >
                    <CircleAlertIcon
                      aria-hidden="true"
                      className="mt-0.5 size-3.5 shrink-0"
                    />
                    {avatarError}
                  </p>
                ) : null}
              </section>

              <div className="mt-7 space-y-5 border-t border-border/60 pt-6">
                <div>
                  <h2 className="text-base font-semibold tracking-tight">
                    Personal information
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Keep your details up to date so clinics can reach you.
                  </p>
                </div>

                {formError ? (
                  <div
                    role="alert"
                    data-slot="profile-error"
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
                        maxLength={PROFILE_LIMITS.nameMax}
                        value={values.name}
                        onChange={(event) =>
                          handleChange("name", event.target.value)
                        }
                        onBlur={() => handleBlur("name")}
                        disabled={isSaving}
                        placeholder="Ayesha Rahman"
                        aria-invalid={errors.name ? true : undefined}
                        aria-describedby={
                          errors.name ? "profile-name-error" : undefined
                        }
                        className="h-10 pl-9"
                      />
                    </div>
                    {errors.name ? (
                      <p
                        id="profile-name-error"
                        className="text-xs text-destructive"
                      >
                        {errors.name}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor={FIELD_IDS.phone}>Phone number</Label>
                    <div className="relative">
                      <PhoneIcon
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                      />
                      <Input
                        id={FIELD_IDS.phone}
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        inputMode="tel"
                        maxLength={PROFILE_LIMITS.phoneMaxLength}
                        value={values.phone}
                        onChange={(event) =>
                          handleChange("phone", event.target.value)
                        }
                        onBlur={() => handleBlur("phone")}
                        disabled={isSaving}
                        placeholder="+880 1700-112345"
                        aria-invalid={errors.phone ? true : undefined}
                        aria-describedby={
                          errors.phone
                            ? "profile-phone-error"
                            : "profile-phone-hint"
                        }
                        className="h-10 pl-9"
                      />
                    </div>
                    {errors.phone ? (
                      <p
                        id="profile-phone-error"
                        className="text-xs text-destructive"
                      >
                        {errors.phone}
                      </p>
                    ) : (
                      <p
                        id="profile-phone-hint"
                        className="text-xs text-muted-foreground"
                      >
                        Optional. Include country code if outside Bangladesh.
                      </p>
                    )}
                  </div>
                </div>

                {displayRole === "operator" || displayRole === "admin" ? (
                  <div className="space-y-2">
                    <Label htmlFor={FIELD_IDS.clinic}>Clinic name</Label>
                    <div className="relative">
                      <HospitalIcon
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                      />
                      <Input
                        id={FIELD_IDS.clinic}
                        name="clinic"
                        type="text"
                        maxLength={PROFILE_LIMITS.clinicMax}
                        value={values.clinic ?? ""}
                        onChange={(event) =>
                          handleChange("clinic", event.target.value)
                        }
                        onBlur={() => handleBlur("clinic")}
                        disabled={isSaving}
                        placeholder="CareSync Heart & Vascular Clinic"
                        aria-invalid={errors.clinic ? true : undefined}
                        aria-describedby={
                          errors.clinic
                            ? "profile-clinic-error"
                            : "profile-clinic-hint"
                        }
                        className="h-10 pl-9"
                      />
                    </div>
                    {errors.clinic ? (
                      <p
                        id="profile-clinic-error"
                        className="text-xs text-destructive"
                      >
                        {errors.clinic}
                      </p>
                    ) : (
                      <p
                        id="profile-clinic-hint"
                        className="text-xs leading-relaxed text-muted-foreground"
                      >
                        Shown on slots you publish. Required before creating
                        consultation slots.
                      </p>
                    )}
                  </div>
                ) : null}

                <div className="space-y-2">
                  <Label htmlFor="profile-email">Email address</Label>
                  <div className="relative">
                    <MailIcon
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      id="profile-email"
                      name="email"
                      type="email"
                      value={displayEmail}
                      readOnly
                      disabled
                      aria-describedby="profile-email-hint"
                      className="h-10 pl-9 disabled:opacity-70"
                    />
                  </div>
                  <p
                    id="profile-email-hint"
                    className="text-xs text-muted-foreground"
                  >
                    Email is managed by your sign-in account and can&apos;t be
                    changed here.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={FIELD_IDS.bio}>
                      Bio{" "}
                      <span className="font-normal text-muted-foreground">
                        (optional)
                      </span>
                    </Label>
                    <span
                      className={cn(
                        "text-[11px] text-muted-foreground",
                        values.bio.length > PROFILE_LIMITS.bioMax - 60 &&
                          "text-amber-700 dark:text-amber-400",
                      )}
                    >
                      {values.bio.length}/{PROFILE_LIMITS.bioMax}
                    </span>
                  </div>
                  <div className="relative">
                    <FileTextIcon
                      aria-hidden="true"
                      className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground"
                    />
                    <textarea
                      id={FIELD_IDS.bio}
                      name="bio"
                      rows={4}
                      maxLength={PROFILE_LIMITS.bioMax}
                      value={values.bio}
                      onChange={(event) =>
                        handleChange("bio", event.target.value)
                      }
                      onBlur={() => handleBlur("bio")}
                      disabled={isSaving}
                      placeholder="Share a short note about yourself, such as your preferred language or accessibility needs."
                      aria-invalid={errors.bio ? true : undefined}
                      aria-describedby={
                        errors.bio ? "profile-bio-error" : "profile-bio-hint"
                      }
                      className="min-h-28 w-full resize-y rounded-lg border border-input bg-transparent py-2.5 pr-3 pl-9 text-base leading-relaxed transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40"
                    />
                  </div>
                  {errors.bio ? (
                    <p
                      id="profile-bio-error"
                      className="text-xs text-destructive"
                    >
                      {errors.bio}
                    </p>
                  ) : (
                    <p
                      id="profile-bio-hint"
                      className="text-xs leading-relaxed text-muted-foreground"
                    >
                      A short bio helps clinics and care teams know how to
                      support you.
                    </p>
                  )}
                </div>
              </div>

              {saved ? (
                <div
                  role="status"
                  data-slot="profile-saved"
                  className="mt-6 flex items-start gap-2.5 rounded-lg border border-emerald-600/30 bg-emerald-50/70 px-3.5 py-3 text-sm text-emerald-900 dark:border-emerald-400/25 dark:bg-emerald-950/30 dark:text-emerald-100"
                >
                  <CheckCircle2Icon
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  />
                  <p className="leading-snug">
                    Your profile has been updated.
                  </p>
                </div>
              ) : null}

              <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border/60 pt-5 sm:flex-row sm:items-center sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleReset}
                  disabled={busy}
                  className="h-10 w-full sm:w-auto"
                >
                  Reset changes
                </Button>
                <Button
                  type="submit"
                  disabled={busy}
                  className="h-10 w-full sm:w-auto"
                >
                  {isSaving ? (
                    <Loader2Icon aria-hidden="true" className="animate-spin" />
                  ) : isUploadingAvatar ? (
                    <Loader2Icon aria-hidden="true" className="animate-spin" />
                  ) : (
                    <SaveIcon aria-hidden="true" />
                  )}
                  {isSaving
                    ? "Saving…"
                    : isUploadingAvatar
                      ? "Uploading photo…"
                      : "Save changes"}
                </Button>
              </div>
            </form>

            <aside className="flex h-full flex-col gap-5">
              <div className="rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-xs sm:p-6">
                <h2 className="text-base font-semibold tracking-tight">
                  Account summary
                </h2>
                <dl className="mt-4 space-y-3.5 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">Name</dt>
                    <dd className="mt-0.5 font-medium break-words">
                      {displayName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Email</dt>
                    <dd className="mt-0.5 break-words">{displayEmail || "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Role</dt>
                    <dd className="mt-1">
                      <RoleBadge role={displayRole} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Phone number
                    </dt>
                    <dd className="mt-0.5 break-words">
                      {values.phone.trim() || "Not provided"}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-border/70 bg-muted/30 p-5 text-sm sm:p-6">
                <div className="flex items-start gap-2.5">
                  <ShieldCheckIcon
                    aria-hidden="true"
                    className="mt-0.5 size-4.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  />
                  <div className="space-y-2">
                    <p className="font-semibold">Your details are secure</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Only your name, bio, phone number, avatar{displayRole === "operator" || displayRole === "admin" ? ", and clinic" : ""} are updated
                      by this form. Your email and account role stay under
                      CareSync&apos;s sign-in controls.
                    </p>
                    <Link
                      href="/contact"
                      className="inline-flex text-xs font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400"
                    >
                      Need help? Contact support
                    </Link>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        ) : null}
      </div>
    </div>
  );
}
