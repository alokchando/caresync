"use client";

import { useState } from "react";
import { Loader2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  authClient,
  buildLoginHref,
  sanitizeNextPath,
} from "@/lib/auth-client";
import { getAuthErrorMessage } from "@/lib/auth-errors";

type GoogleAuthButtonProps = {
  mode: "login" | "signup";
  /** Sanitized same-origin path to return to after OAuth completes. */
  nextPath?: string | null;
  disabled?: boolean;
  onError: (message: string) => void;
  onLoadingChange?: (isLoading: boolean) => void;
};

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.29-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1A6.6 6.6 0 0 1 5.49 12c0-.73.13-1.43.35-2.1V7.07H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.93l2.85-2.22.81-.61Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

export function GoogleAuthButton({
  mode,
  nextPath = null,
  disabled = false,
  onError,
  onLoadingChange,
}: GoogleAuthButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const isDisabled = disabled || isLoading;
  const label = mode === "signup" ? "Sign up with Google" : "Continue with Google";

  function updateLoading(next: boolean) {
    setIsLoading(next);
    onLoadingChange?.(next);
  }

  async function handleGoogleAuth() {
    if (isDisabled) return;
    updateLoading(true);

    try {
      const origin = window.location.origin;
      const safeNext = sanitizeNextPath(nextPath);
      const callbackURL = safeNext
        ? `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`
        : `${origin}/auth/callback`;
      const errorCallbackURL = `${origin}${buildLoginHref(safeNext)}`;
      const { data, error } = await authClient.signIn.social({
        provider: "google",
        callbackURL,
        errorCallbackURL,
        requestSignUp: mode === "signup" ? true : undefined,
      });

      if (error) {
        updateLoading(false);
        onError(
          getAuthErrorMessage(
            error,
            "We couldn't start Google sign-in. Please try again.",
          ),
        );
        return;
      }

      if (data?.url && !data.redirect) {
        window.location.assign(data.url);
        return;
      }

      // On a normal redirect, the Better Auth client sends the browser to
      // Google. Keep the loading state until the page unloads.
      if (!data?.redirect) {
        updateLoading(false);
        onError("We couldn't start Google sign-in. Please try again.");
      }
    } catch (error) {
      updateLoading(false);
      onError(
        getAuthErrorMessage(
          error,
          "We couldn't start Google sign-in. Check your connection and try again.",
        ),
      );
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      className="h-10 w-full gap-2.5 bg-background"
      onClick={() => void handleGoogleAuth()}
      disabled={isDisabled}
      aria-busy={isLoading}
    >
      {isLoading ? (
        <Loader2Icon aria-hidden="true" className="animate-spin" />
      ) : (
        <GoogleIcon className="size-4" />
      )}
      {isLoading ? "Opening Google…" : label}
    </Button>
  );
}
