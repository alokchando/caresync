const AUTH_ERROR_MESSAGES: Record<string, string> = {
  USER_ALREADY_EXISTS:
    "An account with this email already exists. Try logging in instead.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "An account with this email already exists. Try logging in instead.",
  INVALID_EMAIL_OR_PASSWORD: "Incorrect email or password. Please try again.",
  INVALID_EMAIL: "Enter a valid email address.",
  INVALID_PASSWORD:
    "That password isn't valid. Check the password requirements and try again.",
  PASSWORD_TOO_SHORT: "Password must be at least 6 characters long.",
  PASSWORD_TOO_LONG: "Password must be 128 characters or fewer.",
  EMAIL_NOT_VERIFIED:
    "Verify your email address before logging in. Check your inbox for the verification link.",
  PROVIDER_NOT_FOUND:
    "Google sign-in isn't configured right now. Please continue with email and password.",
  INVALID_ORIGIN:
    "We couldn't verify where this request came from. Refresh the page and try again.",
  MISSING_OR_NULL_ORIGIN:
    "We couldn't verify where this request came from. Refresh the page and try again.",
  INVALID_CALLBACK_URL:
    "We couldn't start sign-in from this address. Refresh the page and try again.",
  INVALID_ERROR_CALLBACK_URL:
    "We couldn't start sign-in from this address. Refresh the page and try again.",
  INVALID_NEW_USER_CALLBACK_URL:
    "We couldn't start sign-in from this address. Refresh the page and try again.",
  EMAIL_PASSWORD_SIGN_UP_DISABLED:
    "Email sign-up is turned off right now. Please continue with Google.",
};

const OAUTH_CALLBACK_MESSAGES: Record<string, string> = {
  access_denied:
    "Google sign-in was cancelled or denied. You can try again or use your email and password.",
  please_restart_the_process:
    "Your Google sign-in session expired. Please try again.",
  state_mismatch: "Your Google sign-in session expired. Please try again.",
  invalid_state: "Your Google sign-in session expired. Please try again.",
  signup_disabled:
    "New Google sign-ups are turned off right now. Please register with email instead.",
  email_not_found:
    "Google didn't share an email address for that account. Try another Google account or use email and password.",
  email_not_verified:
    "That Google account's email isn't verified. Verify it with Google or use email and password.",
  account_not_linked:
    "That email is already linked to a different sign-in method. Log in with your email and password instead.",
  unable_to_link_account:
    "We couldn't link that Google account. Log in with your email and password instead.",
};

type ErrorFields = {
  code?: string;
  message?: string;
  status?: number;
};

function firstString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

function firstNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return undefined;
}

function readErrorFields(error: unknown): ErrorFields {
  if (!error) return {};
  if (typeof error === "string") return { message: error };
  if (typeof error !== "object") return {};

  const record = error as Record<string, unknown>;
  const nested =
    record.error && typeof record.error === "object"
      ? (record.error as Record<string, unknown>)
      : undefined;

  return {
    code: firstString(record.code, nested?.code),
    message: firstString(
      record.message,
      nested?.message,
      error instanceof Error ? error.message : undefined,
    ),
    status: firstNumber(record.status, nested?.status),
  };
}

export function getAuthErrorCode(error: unknown): string | undefined {
  return readErrorFields(error).code;
}

/**
 * Turns a Better Auth / Better Fetch error into a human-readable message.
 * Never returns raw server messages for unknown 5xx or network failures.
 */
export function getAuthErrorMessage(error: unknown, fallback: string): string {
  const { code, message, status } = readErrorFields(error);

  if (code) {
    const byCode =
      AUTH_ERROR_MESSAGES[code] ?? AUTH_ERROR_MESSAGES[code.toUpperCase()];
    if (byCode) return byCode;
  }

  if (status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }

  if (status !== undefined && status >= 500) {
    return "CareSync is having trouble on our side. Please try again in a moment.";
  }

  if (message) {
    const normalized = message.toLowerCase();
    if (
      normalized.includes("failed to fetch") ||
      normalized.includes("fetch failed") ||
      normalized.includes("networkerror") ||
      normalized.includes("network request failed") ||
      normalized.includes("load failed")
    ) {
      return "We couldn't reach the CareSync server. Check your connection and try again.";
    }
  }

  return fallback;
}

/**
 * Maps OAuth callback error codes (from `?error=...`) to static, safe copy.
 * The URL is user-controlled, so callback text is never rendered directly.
 */
export function getOAuthCallbackErrorMessage(code: string): string {
  const normalized = code.trim().toLowerCase();
  return (
    OAUTH_CALLBACK_MESSAGES[normalized] ??
    "We couldn't finish signing you in with Google. Please try again or use your email and password."
  );
}
