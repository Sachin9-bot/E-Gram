import type { ApiErrorPayload } from "./types";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

export function buildQueryString(
  params: Record<string, string | number | boolean | undefined>,
): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== "" && v !== false) {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export class ApiError extends Error {
  status: number;
  code: string;
  details: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details ?? null;
  }
}

function getCookie(name: string): string | null {
  const prefix = `${name}=`;
  const cookies = document.cookie ? document.cookie.split(";") : [];
  for (const raw of cookies) {
    const trimmed = raw.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return null;
}

async function ensureCsrfToken(): Promise<string | null> {
  const existing = getCookie("csrftoken");
  if (existing) return existing;
  await fetch(`${API_BASE}/auth/csrf/`, {
    method: "GET",
    credentials: "include",
  });
  return getCookie("csrftoken");
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);

  const isMutating = !["GET", "HEAD", "OPTIONS"].includes(method);
  if (isMutating) {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      throw new ApiError(
        0,
        "offline",
        "You are offline. Administrative and state-changing actions require an active internet connection.",
      );
    }
    const csrf = await ensureCsrfToken();
    if (csrf) {
      headers.set("X-CSRFToken", csrf);
    }
    if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const data = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    const errBody = data as Partial<ApiErrorPayload> | null;
    throw new ApiError(
      response.status,
      errBody?.error?.code ?? "request_failed",
      errBody?.error?.message ?? `Request failed with status ${response.status}`,
      errBody?.error?.details ?? null,
    );
  }

  if (
    method === "GET" &&
    path.startsWith("/public/") &&
    typeof window !== "undefined" &&
    (typeof navigator === "undefined" || navigator.onLine)
  ) {
    try {
      const now = new Date().toISOString();
      window.localStorage.setItem("egram_last_sync_at", now);
      window.dispatchEvent(new CustomEvent("egram:public-sync", { detail: now }));
    } catch {
      // Ignore storage errors.
    }
  }

  return data as T;
}
