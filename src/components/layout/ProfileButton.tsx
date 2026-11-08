"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { useState } from "react";
import {
  AuthenticatorQr,
  SetupStep,
} from "@/components/mfa/AuthenticatorSetup";
import { CodeInput } from "@/components/mfa/CodeInput";
import { Modal } from "@/components/ui/Modal";
import { describeError } from "@/components/ui/States";
import { ApiError } from "@/lib/api";
import { beginOwnEnrollment, completeOwnEnrollment } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { useCurrentAdmin } from "@/lib/currentAdmin";
import { useSession } from "@/lib/session";
import { AdminAvatar } from "./CurrentAdmin";

/** The header avatar: opens the signed-in admin's profile. No Figma frame — built in the portal's style. */
export function ProfileButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="My profile"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="rounded-full focus-visible:outline-offset-2"
      >
        <AdminAvatar />
      </button>
      {open && <ProfileModal onClose={() => setOpen(false)} />}
    </>
  );
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function ProfileModal({ onClose }: { onClose: () => void }) {
  const { name, email, initials } = useCurrentAdmin();
  const admin = useSession()?.admin;
  const access = admin?.isSuperAdmin
    ? "Super admin"
    : `${admin?.privileges.length ?? 0} privilege${admin?.privileges.length === 1 ? "" : "s"}`;

  return (
    <Modal
      open
      size="md"
      title="My Profile"
      titleClassName="text-xl leading-7 font-semibold text-heading"
      onClose={onClose}
    >
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-accent-light text-lg font-bold text-accent-deep">
          {initials}
        </span>
        <div className="min-w-0">
          <p className="truncate text-lg leading-7 font-semibold text-heading">
            {name ?? email ?? "Admin"}
          </p>
          {name && email && (
            <p className="truncate text-sm leading-5 text-muted-foreground">
              {email}
            </p>
          )}
          <p className="mt-1 w-fit rounded-full bg-role px-2.5 py-0.5 text-xs text-role-foreground">
            {access}
          </p>
        </div>
      </div>
      <TwoFactorSection
        enabled={admin?.mfaEnabled === true}
        enrolledAt={admin?.mfaEnrolledAt ?? null}
      />
    </Modal>
  );
}

function codeError(err: unknown) {
  if (err instanceof ApiError && (err.status === 400 || err.status === 401)) {
    return "That code didn't work. Check your authenticator app and try again.";
  }
  return describeError(err).message;
}

/**
 * Turn on MFA for yourself: the same begin / complete calls as the first
 * sign-in screen, with the session in place of a challenge token. There is no
 * admin endpoint to turn it off; a super admin can reset it (Admin Management).
 */
function TwoFactorSection({
  enabled,
  enrolledAt,
}: {
  enabled: boolean;
  enrolledAt: string | null;
}) {
  const [settingUp, setSettingUp] = useState(false);
  // Scan the QR code first, then Next to enter the code.
  const [stage, setStage] = useState<"scan" | "code">("scan");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const queryClient = useQueryClient();
  const key = ["own-mfa-enrollment"];

  // A query so React's double-mount in dev doesn't begin twice and leave the
  // QR code out of step with the secret the server keeps.
  const enrollment = useQuery({
    queryKey: key,
    queryFn: beginOwnEnrollment,
    enabled: settingUp,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });

  /** Drop the secret from memory once it's no longer needed. */
  const stop = () => {
    setSettingUp(false);
    setStage("scan");
    setCode("");
    setError(null);
    queryClient.removeQueries({ queryKey: key, exact: true });
  };

  const submit = async (value: string) => {
    if (submitting || !enrollment.data) return;
    if (!/^\d{6}$/.test(value))
      return setError("Enter the 6-digit code from your authenticator app.");
    setSubmitting(true);
    setError(null);
    try {
      await completeOwnEnrollment(value);
      stop();
      setDone(true);
    } catch (err) {
      setError(codeError(err));
      setCode("");
    } finally {
      setSubmitting(false);
    }
  };

  const on = enabled || done;

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-gray-200 p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f5f0ff] text-brand">
            <ShieldCheck aria-hidden className="size-5" />
          </span>
          <div>
            <h3 className="text-base leading-6 font-semibold text-heading">
              Two-factor authentication
            </h3>
            <p className="text-sm leading-5 text-muted-foreground">
              {on
                ? enrolledAt
                  ? `Set up on ${formatDate(enrolledAt)}. Sign-in asks for a code from your authenticator app.`
                  : "Sign-in asks for a code from your authenticator app."
                : "Add a code from your phone to every sign-in, so a stolen password isn't enough."}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium",
            on ? "bg-success-soft text-success" : "bg-slate-100 text-slate-700",
          )}
        >
          {on ? "On" : "Off"}
        </span>
      </div>

      {done && (
        <p
          role="status"
          className="rounded-lg bg-success-soft px-4 py-3 text-sm leading-5 text-heading"
        >
          Two-factor authentication is on. Keep your authenticator app —
          you&apos;ll need it to sign in.
        </p>
      )}

      {on ? (
        <p className="text-xs leading-5 text-muted-foreground">
          New phone or lost it? Ask a super admin to reset your two-factor
          authentication in Admin Management, then set it up again.
        </p>
      ) : !settingUp ? (
        <button
          type="button"
          onClick={() => setSettingUp(true)}
          className="h-11 w-fit rounded-lg bg-primary px-5 text-sm leading-5 font-semibold text-white hover:bg-primary/90"
        >
          Set up two-factor authentication
        </button>
      ) : (
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(code);
          }}
        >
          {stage === "scan" ? (
            <ol className="flex flex-col gap-5">
              <SetupStep n={1} title="Install an authenticator app">
                Google Authenticator, Microsoft Authenticator or 1Password, on
                your phone.
              </SetupStep>
              <SetupStep n={2} title="Scan this QR code with the app">
                <AuthenticatorQr
                  enrollment={enrollment}
                  errorMessage={codeError}
                />
              </SetupStep>
            </ol>
          ) : (
            <ol className="flex flex-col gap-5">
              <SetupStep n={3} title="Enter the 6-digit code from the app">
                <div className="mt-2">
                  <CodeInput
                    id="own-mfa-code"
                    value={code}
                    onChange={(v) => {
                      setCode(v);
                      if (error) setError(null);
                    }}
                    onComplete={(v) => void submit(v)}
                    invalid={!!error}
                    disabled={submitting}
                    autoFocus
                  />
                </div>
              </SetupStep>
            </ol>
          )}
          {error && (
            <p role="alert" className="-mt-2 text-sm leading-5 text-danger">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={
                stage === "scan"
                  ? stop
                  : () => {
                      setStage("scan");
                      setCode("");
                      setError(null);
                    }
              }
              className="h-11 rounded-lg border border-gray-300 px-5 text-sm leading-5 font-semibold text-gray-700 hover:bg-gray-50"
            >
              {stage === "scan" ? "Cancel" : "Back"}
            </button>
            {stage === "scan" ? (
              <button
                type="button"
                disabled={!enrollment.data}
                onClick={() => setStage("code")}
                className="h-11 rounded-lg bg-primary px-5 text-sm leading-5 font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Next
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="h-11 rounded-lg bg-primary px-5 text-sm leading-5 font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Verifying…" : "Verify and Turn On"}
              </button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
