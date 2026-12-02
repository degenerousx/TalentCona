import { clearSession, getAccessToken, setAccessToken, type AdminInfo } from "./session";

/**
 * The only place the portal calls fetch. Every request goes to this app's own
 * origin and is proxied to the backend (see rewrites in next.config.ts):
 * `/auth/*` as-is, everything else under `/api`.
 *
 * Browser-only: the access token lives in client memory.
 */

/** Confirmed from the Postman collection's pre-request script. */
const AUTH_HEADER = "Authorization";
/** "admin" gets an admin session; "consumer" would get a student one. */
const CLIENT_APP = "admin";

type Envelope<T> = {
  success: boolean;
  data: T;
  /** Validation errors (400) send `message` as a list, e.g. ["password must be longer than or equal to 8 characters"]. */
  error: { code: string; message: string | string[]; details?: unknown } | null;
  meta?: { requestId?: string; timestamp?: string };
};

export class ApiError extends Error {
  constructor(
    /** HTTP status, or 0 when the request never got a response. */
    readonly status: number,
    /** Backend error code. Don't branch on it for auth: /auth/login says "Unauthorized", others "HTTP_401". */
    readonly code: string,
    message: string,
    /** Give this to the backend team — it identifies the exact request in their logs. */
    readonly requestId?: string,
    /**
     * Extra data some errors carry, e.g. PROGRAM_PUBLISH_BLOCKED:
     * `{ reasons: ["Cover image is required before publishing", …] }`.
     */
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type Query = Record<string, string | number | boolean | null | undefined>;

export type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Query;
  /** Extra headers for this request only. */
  headers?: Record<string, string>;
  /**
   * Send the access token (default true). Non-/auth requests also refresh and
   * retry once on 401; /auth/* requests surface their 401s (e.g. a wrong MFA code).
   */
  auth?: boolean;
  signal?: AbortSignal;
  /** Return the body as a file instead of unwrapping JSON. Use apiDownload(). */
  download?: boolean;
};

/** A file returned by apiDownload(). */
export type DownloadedFile = { blob: Blob; filename: string | null };

/** The filename from a Content-Disposition header (RFC 5987 `filename*` first). */
function filenameFrom(header: string | null): string | null {
  if (!header) return null;
  const encoded = /filename\*\s*=\s*[^']*''([^;]+)/i.exec(header);
  if (encoded) {
    try {
      return decodeURIComponent(encoded[1].trim().replace(/^"|"$/g, ""));
    } catch {
      // Fall through to the plain filename.
    }
  }
  const plain = /filename\s*=\s*("([^"]*)"|[^;]+)/i.exec(header);
  return plain ? (plain[2] ?? plain[1]).trim() || null : null;
}

function url(path: string, query?: Query) {
  const base = path.startsWith("/auth/") ? path : `/api${path}`;
  if (!query) return base;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value != null && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

async function send<T>(path: string, opts: RequestOptions): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "x-client-app": CLIENT_APP,
    ...opts.headers,
  };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  const token = opts.auth === false ? null : getAccessToken();
  if (token) headers[AUTH_HEADER] = `Bearer ${token}`;

  const method = opts.method ?? "GET";
  let res: Response;
  try {
    res = await fetch(url(path, opts.query), {
      method,
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      credentials: "include",
      signal: opts.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(0, "NETWORK", NETWORK_MESSAGE);
  }

  // A file download succeeds with the raw body; failures still carry the JSON envelope.
  if (opts.download && res.ok) {
    return { blob: await res.blob(), filename: filenameFrom(res.headers.get("content-disposition")) } as T;
  }

  const json = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (res.ok && json?.success !== false) return (json?.data ?? null) as T;
  // A 5xx without the backend's envelope came from our own proxy (next.config
  // rewrites), not the backend: it couldn't reach it (network, Render restarting).
  // Same as no connection: retryable, and not logged.
  if (res.status >= 500 && !json?.meta) throw new ApiError(0, "NETWORK", NETWORK_MESSAGE);

  const message = json?.error?.message;
  // Some endpoints send an HTTP reason phrase as the code ("Unauthorized",
  // "Bad Request") where others send "HTTP_401" for the same case; use the
  // HTTP_<status> form for both. Specific codes (PROGRAM_PUBLISH_BLOCKED) stay.
  const rawCode = json?.error?.code;
  const code = !rawCode || /^[A-Z][a-z]+( [A-Z]?[a-z]+)*$/.test(rawCode) ? `HTTP_${res.status}` : rawCode;
  const error = new ApiError(
    res.status,
    code,
    (Array.isArray(message) ? message.join(". ") : message) || res.statusText || "Request failed",
    json?.meta?.requestId,
    json?.error?.details,
  );
  // Don't log errors that are part of normal flow: a refresh with no valid
  // cookie (signed out), an expired access token that api() refreshes and
  // retries, wrong credentials at login (the form says so), and a logout whose
  // token already expired or was ended by another tab (logout() renews and
  // retries, and the sign-in page reports a real failure), a wrong MFA code (the
  // code screens say so), and a bad or expired invite link (the accept page says
  // so). In dev, Next shows every console.error as an error overlay.
  const expected =
    (error.status === 401 && (path === "/auth/refresh" || path === "/auth/logout" || refreshesOn401(path, opts))) ||
    (path === "/auth/login" && (error.status === 400 || error.status === 401)) ||
    (/^\/auth\/admin\/mfa\/(verify|step-up|enrollment\/complete)$/.test(path) && (error.status === 400 || error.status === 401)) ||
    (path === "/admin-portal/invitations/accept" && (error.status === 400 || error.status === 404));
  if (!expected) {
    console.error(`[api] ${method} ${path} → ${error.status} ${error.code}: ${error.message}`, {
      requestId: error.requestId,
    });
  }
  throw error;
}

/** Whether api() handles a 401 for this request by refreshing and retrying. */
function refreshesOn401(path: string, opts: RequestOptions) {
  return opts.auth !== false && !path.startsWith("/auth/");
}

// ---- Refresh ---------------------------------------------------------------

let refreshing: Promise<string | null> | null = null;
const NETWORK_MESSAGE = "Couldn't reach the server. Check your connection and try again.";

let onSessionExpired: () => void = () => {};

/** Called when a refresh fails mid-session — the app redirects to /sign-in. */
export function setOnSessionExpired(handler: () => void) {
  onSessionExpired = handler;
}

/**
 * Tabs share one refresh cookie, and the backend refuses a cookie once it has
 * been rotated (2026-10-20). Tabs that refresh at the same moment (Chrome
 * restoring several tabs, two reloads at once) therefore take turns, so each
 * sends the cookie the one before it left. Tabs never refresh each other — a
 * background tab only refreshes when it's used. Without Web Locks, refresh directly.
 */
async function oneTabAtATime<T>(run: () => Promise<T>): Promise<T> {
  if (typeof navigator === "undefined" || !navigator.locks) return run();
  return navigator.locks.request("tc:auth-refresh", run);
}

/**
 * Get a new access token using the HttpOnly refresh cookie. Concurrent callers
 * share one request, so a burst of 401s triggers a single refresh.
 * Resolves to null when the backend refuses the cookie (signed out). Rejects —
 * keeping the session — when the backend couldn't answer (no network, 5xx, 429):
 * a connection blip at the 15-minute renewal must not sign the admin out.
 */
export function refreshAccessToken(): Promise<string | null> {
  const tokenBefore = getAccessToken();
  refreshing ??= oneTabAtATime(() =>
    send<{ accessToken: string; admin?: AdminInfo }>("/auth/refresh", { method: "POST", auth: false }),
  )
    .then(({ accessToken, admin }) => {
      // Refresh returns `admin` too, so privileges survive a reload.
      setAccessToken(accessToken, admin);
      return accessToken;
    })
    .catch((err) => {
      if (!isSignedOutError(err)) throw err;
      // Only clear the token this refresh was meant to replace. If the admin
      // signed in while it was in flight (sign-in page check), keep that session.
      if (getAccessToken() === tokenBefore) clearSession();
      return null;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/** The backend refused the refresh cookie (missing, expired, revoked) — as opposed to not answering. */
const isSignedOutError = (err: unknown) => err instanceof ApiError && err.status >= 400 && err.status < 500 && err.status !== 429;

/**
 * Like api(), for endpoints that return a file (e.g. an .xlsx export) instead of
 * the JSON envelope. Same auth, refresh-on-401 and ApiError on failure.
 */
export function apiDownload(path: string, opts: Omit<RequestOptions, "download"> = {}): Promise<DownloadedFile> {
  return api<DownloadedFile>(path, { ...opts, headers: { Accept: "*/*", ...opts.headers }, download: true });
}

/** Call a backend endpoint and return the envelope's `data`. Throws ApiError on failure. */
export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  try {
    return await send<T>(path, opts);
  } catch (err) {
    if (!refreshesOn401(path, opts) || !(err instanceof ApiError) || err.status !== 401) throw err;
    // A refresh that couldn't reach the backend rejects here, failing this request
    // with the network error while the session stays.
    if (!(await refreshAccessToken())) {
      onSessionExpired();
      throw err;
    }
    try {
      return await send<T>(path, opts);
    } catch (retryErr) {
      // send() skips logging 401s here; a 401 with a freshly refreshed token is a real problem.
      if (retryErr instanceof ApiError && retryErr.status === 401) {
        console.error(`[api] ${opts.method ?? "GET"} ${path} → 401 even after refresh`, {
          requestId: retryErr.requestId,
        });
      }
      throw retryErr;
    }
  }
}
