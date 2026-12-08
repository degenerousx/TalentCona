import { api, ApiError, refreshAccessToken } from "./api";
import { clearSession, decodeClaims, getSession, setAccessToken, type AdminInfo } from "./session";

/**
 * Admin sign-in. MFA is per-admin policy:
 * - MFA not required: login returns a complete session straight away.
 * - MFA required: login returns a token that only permits the MFA step; MFA
 *   verify (or first-time enrolment) returns the complete one.
 * Every access token lasts 15 minutes (pre- and post-MFA, observed on
 * staging); api() refreshes it on 401 using the 7-day HttpOnly refresh cookie.
 */

type LoginResponse = {
  accessToken: string;
  userType: string;
  clientApp: string;
  admin?: Partial<AdminInfo>;
  mfaRequired: boolean;
  mfaChallengeToken?: string;
  /** "verify" when the admin already has an authenticator; anything else means enrol first. */
  mfaChallengePurpose?: string;
};

type MfaCompleteResponse = {
  accessToken: string;
  userType: string;
  clientApp: string;
  admin: AdminInfo;
};

export type MfaChallenge = {
  mode: "verify" | "enroll";
  challengeToken: string;
  /** Pre-MFA expiry (ms since epoch), from the token — after this the admin must sign in again. */
  expiresAt?: number;
};

// The in-progress MFA step, between the sign-in and MFA screens. Memory only:
// a reload sends the admin back to sign in, which is fine for a 15-minute step.
let pendingChallenge: MfaChallenge | null = null;

export function getPendingChallenge() {
  return pendingChallenge;
}

// Set by logout(), cleared by login(). While set, this tab never resumes a
// session from the refresh cookie on its own (sign-in page check, AuthGate on
// reload / Back): if the logout request failed, the cookie may still be valid
// and refreshing would quietly sign the admin back in.
// sessionStorage so it survives a reload of this tab; it holds only a flag,
// no token or personal data.
const SIGNED_OUT_KEY = "tc:signed-out";

function readSignOut() {
  try {
    return sessionStorage.getItem(SIGNED_OUT_KEY);
  } catch {
    return null; // Storage blocked, or running on the server.
  }
}

function writeSignOut(signedOut: boolean) {
  try {
    if (signedOut) sessionStorage.setItem(SIGNED_OUT_KEY, "1");
    else sessionStorage.removeItem(SIGNED_OUT_KEY);
  } catch {
    // Storage blocked: the tab can still resume after a reload — acceptable fallback.
  }
}

export function didSignOut() {
  return readSignOut() !== null;
}

function toAdminInfo(admin: Partial<AdminInfo> | undefined): AdminInfo {
  return {
    isSuperAdmin: admin?.isSuperAdmin ?? false,
    privileges: admin?.privileges ?? [],
    mfaEnabled: admin?.mfaEnabled,
    mfaEnrolledAt: admin?.mfaEnrolledAt,
    // Login and refresh send it; the MFA verify / enrolment examples don't yet
    // (2026-11-26). Keep login's answer rather than drop back to "unknown".
    isProgramAdvisor: admin?.isProgramAdvisor ?? getSession()?.admin?.isProgramAdvisor,
  };
}

/**
 * The backend matches emails case-sensitively and stores them in lowercase
 * (staging 2026-10-20), so "Admin@…" — e.g. a phone capitalising the first
 * letter — would fail. Remove once the backend matches case-insensitively.
 */
const normaliseEmail = (email: string) => email.trim().toLowerCase();

/**
 * Returns the MFA challenge to complete, or null if the backend already issued
 * a complete session (admins whose policy doesn't require MFA).
 */
export async function login(email: string, password: string, rememberMe: boolean) {
  const data = await api<LoginResponse>("/auth/login", {
    method: "POST",
    body: { email: normaliseEmail(email), password, rememberMe },
    auth: false,
  });
  setAccessToken(data.accessToken, toAdminInfo(data.admin));
  writeSignOut(false);

  if (!data.mfaRequired) {
    pendingChallenge = null;
    return null;
  }
  const { exp } = decodeClaims(data.accessToken);
  pendingChallenge = {
    mode: data.mfaChallengePurpose === "verify" ? "verify" : "enroll",
    challengeToken: data.mfaChallengeToken ?? "",
    expiresAt: exp ? exp * 1000 : undefined,
  };
  return pendingChallenge;
}

/** Already enrolled: check the 6-digit code from the authenticator app. */
export async function verifyMfa(code: string) {
  const data = await api<MfaCompleteResponse>("/auth/admin/mfa/verify", { method: "POST", body: { code } });
  setAccessToken(data.accessToken, toAdminInfo(data.admin));
  pendingChallenge = null;
}

/** First sign-in: get the secret to show as a QR code. */
export function beginEnrollment(challengeToken: string) {
  return api<{ secret: string; otpauthUrl: string }>("/auth/admin/mfa/enrollment/begin", {
    method: "POST",
    body: { mfaChallengeToken: challengeToken },
  });
}

/** First sign-in: confirm the first code from the newly added authenticator. */
export async function completeEnrollment(challengeToken: string, code: string) {
  const data = await api<MfaCompleteResponse>("/auth/admin/mfa/enrollment/complete", {
    method: "POST",
    body: { code, mfaChallengeToken: challengeToken },
  });
  setAccessToken(data.accessToken, toAdminInfo(data.admin));
  pendingChallenge = null;
}

/**
 * An admin who is already signed in sets up MFA from their profile. The same
 * endpoints as first sign-in, but the session token stands in for the challenge
 * token: begin with no body and complete with just the code both work on staging
 * (2026-10-24). Nothing changes until complete succeeds.
 */
export function beginOwnEnrollment() {
  return api<{ secret: string; otpauthUrl: string }>("/auth/admin/mfa/enrollment/begin", { method: "POST" });
}

export async function completeOwnEnrollment(code: string) {
  const data = await api<MfaCompleteResponse>("/auth/admin/mfa/enrollment/complete", { method: "POST", body: { code } });
  setAccessToken(data.accessToken, toAdminInfo(data.admin));
}

/** Re-confirm identity before a sensitive action; re-stamps mfaStepUpAt on the token. */
export async function stepUp(code: string) {
  const data = await api<{ accessToken: string }>("/auth/admin/mfa/step-up", { method: "POST", body: { code } });
  setAccessToken(data.accessToken);
}

/** Emails a reset link. The backend answers 200 whether or not the account exists. */
export async function requestPasswordReset(email: string) {
  await api("/auth/forgot-password", { method: "POST", body: { email: normaliseEmail(email) }, auth: false });
}

/** `token` comes from the emailed link. Backend rejects passwords under 8 characters or equal to the current one. */
export async function resetPassword(token: string, newPassword: string) {
  await api("/auth/reset-password", { method: "POST", body: { token, newPassword }, auth: false });
}

/**
 * Sets the password for an invited admin. `token` comes from the invite email's
 * link. Public — no session needed. The admin signs in afterwards (and sets up
 * MFA there if their policy requires it).
 */
export async function acceptInvitation(token: string, password: string) {
  await api("/admin-portal/invitations/accept", { method: "POST", body: { token, password }, auth: false });
}

/**
 * Clears the refresh cookie server-side, then the local session — in this tab
 * and, via a broadcast, in every other open tab. The local session is cleared
 * even if the server can't be reached; the tab then won't resume on its own
 * (see didSignOut). The sign-in page shows no message either way — manual and
 * idle sign-outs look the same (team lead, 2026-10-22).
 */
export async function logout() {
  try {
    await api("/auth/logout", { method: "POST" });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      // Logout needs a valid access token. If it expired (15 min), renew it once
      // and retry. If renewal fails too, the refresh cookie is already invalid
      // (e.g. another tab logged out first) — there's nothing left to end.
      if (await refreshAccessToken().catch(() => null)) await api("/auth/logout", { method: "POST" }).catch(() => {});
    }
    // Any other failure: the local session still ends below, and didSignOut keeps
    // this tab from resuming on the cookie.
  } finally {
    endLocalSession();
    announceSignOut();
  }
}

function endLocalSession() {
  pendingChallenge = null;
  writeSignOut(true);
  clearSession();
}

// ---- Cross-tab sign-out ------------------------------------------------------
// Logging out (by hand or idle timeout) in one tab signs out every other tab
// straight away, instead of leaving their in-memory tokens working for up to
// 15 minutes.

const AUTH_CHANNEL = "tc-admin-auth";
type AuthMessage = { type: "signed-out" };

function announceSignOut() {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(AUTH_CHANNEL);
  channel.postMessage({ type: "signed-out" } satisfies AuthMessage);
  channel.close();
}

/** Start following sign-outs from other tabs. Returns a cleanup function. */
export function listenForSignOut() {
  if (typeof BroadcastChannel === "undefined") return () => {};
  const channel = new BroadcastChannel(AUTH_CHANNEL);
  channel.onmessage = (e: MessageEvent<AuthMessage>) => {
    // No server call: the tab that logged out already made it.
    if (e.data?.type === "signed-out") endLocalSession();
  };
  return () => channel.close();
}
