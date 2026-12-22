"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  normalizeSessionUser,
  SESSION_UNAVAILABLE_MESSAGE,
  type SessionInfo,
  type SessionPayload,
  type SessionUser,
} from "@/lib/auth-shared";

export type SessionStatus =
  | "loading"
  | "authenticated"
  | "unauthenticated"
  | "error";

type SessionState = {
  status: SessionStatus;
  user: SessionUser | null;
  session: SessionInfo | null;
  error: string | null;
};

export type SessionContextValue = SessionState & {
  /** True only while the initial session hydration is in flight. */
  isPending: boolean;
  /** Re-checks `/api/auth/session` and updates the context. */
  refresh: () => Promise<void>;
  /** Immediately marks a user as signed in (after login / registration). */
  seedUser: (rawUser: unknown) => void;
  /** Replaces the signed-in user in place without resetting session metadata. */
  updateUser: (rawUser: unknown) => void;
  /** Immediately clears the session (after sign-out). */
  clearSession: () => void;
};

type FetchOutcome =
  | { kind: "aborted" }
  | { kind: "authenticated"; payload: SessionPayload }
  | { kind: "unauthenticated" }
  | { kind: "error"; message: string };

const INITIAL_STATE: SessionState = {
  status: "loading",
  user: null,
  session: null,
  error: null,
};

const UNAUTHENTICATED_STATE: SessionState = {
  status: "unauthenticated",
  user: null,
  session: null,
  error: null,
};

const SessionContext = createContext<SessionContextValue | null>(null);

function parseAuthenticatedPayload(payload: unknown): SessionPayload | null {
  if (!payload || typeof payload !== "object") return null;

  const record = payload as Record<string, unknown>;
  if (record.status !== "authenticated") return null;

  const user = normalizeSessionUser(record.user);
  if (!user) return null;

  const rawSession =
    record.session && typeof record.session === "object"
      ? (record.session as Record<string, unknown>)
      : null;
  const expiresAt =
    rawSession && typeof rawSession.expiresAt === "string"
      ? rawSession.expiresAt
      : null;

  return { user, session: { expiresAt } };
}

async function fetchSessionValue(signal: AbortSignal): Promise<FetchOutcome> {
  try {
    const response = await fetch("/api/auth/session", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal,
    });

    if (!response.ok) {
      return { kind: "error", message: SESSION_UNAVAILABLE_MESSAGE };
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      return { kind: "error", message: SESSION_UNAVAILABLE_MESSAGE };
    }

    if (!payload || typeof payload !== "object") {
      return { kind: "error", message: SESSION_UNAVAILABLE_MESSAGE };
    }

    const record = payload as Record<string, unknown>;
    if (record.status === "unauthenticated") {
      return { kind: "unauthenticated" };
    }

    const authenticated = parseAuthenticatedPayload(record);
    if (authenticated) {
      return { kind: "authenticated", payload: authenticated };
    }

    return { kind: "error", message: SESSION_UNAVAILABLE_MESSAGE };
  } catch {
    if (signal.aborted) return { kind: "aborted" };
    return { kind: "error", message: SESSION_UNAVAILABLE_MESSAGE };
  }
}

/**
 * Hydrates the CareSync session once on mount from the same-origin
 * `/api/auth/session` endpoint and shares it with the whole app.
 *
 * `unauthenticated` (no session) is distinct from `error` (could not verify),
 * so guards can show a retry state instead of bouncing signed-in users to
 * the login page during an upstream outage.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SessionState>(INITIAL_STATE);
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const beginRequest = useCallback(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    requestIdRef.current += 1;
    return { controller, requestId: requestIdRef.current };
  }, []);

  const applyOutcome = useCallback(
    (outcome: Exclude<FetchOutcome, { kind: "aborted" }>) => {
      switch (outcome.kind) {
        case "authenticated":
          setState({
            status: "authenticated",
            user: outcome.payload.user,
            session: outcome.payload.session,
            error: null,
          });
          break;
        case "unauthenticated":
          setState(UNAUTHENTICATED_STATE);
          break;
        case "error":
          setState({
            status: "error",
            user: null,
            session: null,
            error: outcome.message,
          });
          break;
      }
    },
    [],
  );

  // Hydrate once on mount. The cleanup aborts the request so React Strict
  // Mode's double effect and rapid remounts can't apply stale responses.
  useEffect(() => {
    const { controller, requestId } = beginRequest();

    void (async () => {
      const outcome = await fetchSessionValue(controller.signal);
      if (outcome.kind === "aborted") return;
      if (requestId !== requestIdRef.current) return;
      applyOutcome(outcome);
    })();

    return () => {
      controller.abort();
    };
  }, [applyOutcome, beginRequest]);

  const refresh = useCallback(async () => {
    const { controller, requestId } = beginRequest();
    setState(INITIAL_STATE);

    const outcome = await fetchSessionValue(controller.signal);
    if (outcome.kind === "aborted") return;
    if (requestId !== requestIdRef.current) return;
    applyOutcome(outcome);
  }, [applyOutcome, beginRequest]);

  const seedUser = useCallback((rawUser: unknown) => {
    const user = normalizeSessionUser(rawUser);
    if (!user) return;

    // Invalidate any in-flight hydration so it can't overwrite the fresh login.
    abortRef.current?.abort();
    abortRef.current = null;
    requestIdRef.current += 1;

    setState({
      status: "authenticated",
      user,
      session: { expiresAt: null },
      error: null,
    });
  }, []);

  const updateUser = useCallback((rawUser: unknown) => {
    const user = normalizeSessionUser(rawUser);
    if (!user) return;

    // Keep an older hydration response from overwriting the fresh profile.
    abortRef.current?.abort();
    abortRef.current = null;
    requestIdRef.current += 1;

    setState((previous) =>
      previous.status === "authenticated" ? { ...previous, user } : previous,
    );
  }, []);

  const clearSession = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    requestIdRef.current += 1;
    setState(UNAUTHENTICATED_STATE);
  }, []);

  const value = useMemo<SessionContextValue>(
    () => ({
      ...state,
      isPending: state.status === "loading",
      refresh,
      seedUser,
      updateUser,
      clearSession,
    }),
    [state, refresh, seedUser, updateUser, clearSession],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);

  if (!context) {
    throw new Error("useSession must be used within a SessionProvider");
  }

  return context;
}
