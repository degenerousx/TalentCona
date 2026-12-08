/** Any base works: only whether the path stays on it matters. */
const BASE = "https://portal.invalid";

/**
 * The `?next=` path to return to after sign-in, or null. Only same-site paths:
 * "//evil.com" or "https://…" would turn sign-in into an open redirect.
 *
 * Judged by where the URL parser actually sends it, not by how it starts: the
 * parser drops tabs and newlines, so "/\t/evil.com" (from ?next=/%09/evil.com)
 * becomes "//evil.com". Control characters and backslashes are refused outright.
 */
export function safeNext(next: string | null) {
  if (!next || !next.startsWith("/") || /[\u0000-\u001f\u007f\\]/.test(next)) return null;
  try {
    const url = new URL(next, BASE);
    return url.origin === BASE ? url.pathname + url.search + url.hash : null;
  } catch {
    return null;
  }
}
