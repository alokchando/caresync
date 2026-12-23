/**
 * Typed fetch wrapper for the CareSync Express API.
 *
 * Requests go to same-origin relative `/api` paths, which Next.js rewrites to
 * the Express backend. `credentials: "include"` keeps the Better Auth session
 * cookie first-party on every request.
 */

export const API_BASE_URL = "/api";

type QueryValue = string | number | boolean | null | undefined;

export type ApiRequestOptions = Omit<
  RequestInit,
  "body" | "method" | "credentials"
> & {
  /** Serialized as URL search params; `null` and `undefined` entries are skipped. */
  query?: Record<string, QueryValue>;
  /** Plain objects are sent as JSON. FormData, Blob, string, etc. are passed through. */
  body?: unknown;
};

export class ApiError extends Error {
  readonly status: number;
  readonly statusText: string;
  readonly data: unknown;

  constructor(status: number, statusText: string, data: unknown) {
    super(extractErrorMessage(data) ?? (statusText || `Request failed with status ${status}`));
    this.name = "ApiError";
    this.status = status;
    this.statusText = statusText;
    this.data = data;
  }
}

function extractErrorMessage(data: unknown): string | undefined {
  if (typeof data === "string" && data.trim()) return data;
  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    for (const key of ["message", "error", "detail"]) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) return value;
    }
  }
  return undefined;
}

function isPassthroughBody(body: unknown): body is BodyInit {
  return (
    typeof body === "string" ||
    (typeof FormData !== "undefined" && body instanceof FormData) ||
    (typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams) ||
    (typeof Blob !== "undefined" && body instanceof Blob) ||
    (typeof ArrayBuffer !== "undefined" &&
      (body instanceof ArrayBuffer || ArrayBuffer.isView(body))) ||
    (typeof ReadableStream !== "undefined" && body instanceof ReadableStream)
  );
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  let url: string;
  if (/^https?:\/\//i.test(path)) {
    url = path;
  } else {
    const relative = path.replace(/^\/+/, "");
    url = relative.startsWith("api/")
      ? `/${relative}`
      : `${API_BASE_URL}/${relative}`;
  }

  if (!query) return url;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === null || value === undefined || value === "") continue;
    params.set(key, String(value));
  }

  const search = params.toString();
  if (!search) return url;
  return `${url}${url.includes("?") ? "&" : "?"}${search}`;
}

export async function apiFetch<T>(
  path: string,
  options: ApiRequestOptions & { method?: string } = {},
): Promise<T> {
  const { query, body, headers, cache, ...init } = options;

  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json");

  let payload: BodyInit | undefined;
  if (body !== undefined && body !== null) {
    if (isPassthroughBody(body)) {
      payload = body;
    } else {
      if (!requestHeaders.has("Content-Type")) {
        requestHeaders.set("Content-Type", "application/json");
      }
      payload = JSON.stringify(body);
    }
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      ...init,
      headers: requestHeaders,
      body: payload,
      credentials: "include",
      cache: cache ?? "no-store",
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "Network Error", {
      message:
        "Unable to reach the CareSync API. Check your connection and try again.",
    });
  }

  if (response.status === 204 || response.status === 205) {
    return undefined as T;
  }

  const text = await response.text();
  let data: unknown = undefined;
  if (text) {
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("json")) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    } else {
      data = text;
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, response.statusText, data);
  }

  return data as T;
}

/** Extracts the backend error code (`data.error.code`) from an API error. */
export function getApiErrorCode(error: unknown): string | null {
  if (!error || typeof error !== "object") return null;
  const data = (error as { data?: unknown }).data;
  if (!data || typeof data !== "object") return null;
  const record = data as Record<string, unknown>;
  const nested = record.error;
  if (nested && typeof nested === "object") {
    const code = (nested as Record<string, unknown>).code;
    return typeof code === "string" ? code : null;
  }
  return typeof record.code === "string" ? record.code : null;
}

type MethodOptions = Omit<ApiRequestOptions, "method" | "body">;

export const apiClient = {
  request: apiFetch,

  get<T>(path: string, options: Omit<ApiRequestOptions, "body"> = {}) {
    return apiFetch<T>(path, { ...options, method: "GET" });
  },

  post<T>(path: string, body?: unknown, options: MethodOptions = {}) {
    return apiFetch<T>(path, { ...options, method: "POST", body });
  },

  put<T>(path: string, body?: unknown, options: MethodOptions = {}) {
    return apiFetch<T>(path, { ...options, method: "PUT", body });
  },

  patch<T>(path: string, body?: unknown, options: MethodOptions = {}) {
    return apiFetch<T>(path, { ...options, method: "PATCH", body });
  },

  delete<T>(path: string, options: Omit<ApiRequestOptions, "method"> = {}) {
    return apiFetch<T>(path, { ...options, method: "DELETE" });
  },
};
