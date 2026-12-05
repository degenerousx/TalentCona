"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import {
  beginEnrollment,
  completeEnrollment,
  getPendingChallenge,
  verifyMfa,
} from "@/lib/auth";
import { safeNext } from "@/lib/safeNext";
import {
  AuthenticatorQr,
  SetupStep,
} from "@/components/mfa/AuthenticatorSetup";
import { CodeInput } from "@/components/mfa/CodeInput";
import { useHydrated } from "./useHydrated";

function codeErrorMessage(err: unknown, expired: boolean) {
  if (expired) return "This sign-in has expired. Please sign in again.";
  if (!(err instanceof ApiError))
    return "Something went wrong. Please try again.";
  if (err.status === 400 || err.status === 401)
    return "That code didn't work. Check your authenticator app and try again.";
  if (err.status === 429)
    return "Too many attempts. Wait a minute and try again.";
  if (err.status >= 500) return "Something went wrong on our side. Try again.";
  return err.message;
}

/**
 * The MFA step after sign-in. No Figma frame: built in the auth screens' style.
 * - First time (`enroll`): install an app, scan the QR code, enter the first code.
 * - Afterwards (`verify`): enter the code from the app.
 * The code is checked as soon as the sixth digit is in.
 */
export default function MfaForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next")) ?? "/dashboard";
  // Set by login() just before navigating here; gone after a reload.
  const [challenge] = useState(getPendingChallenge);
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hydrated = useHydrated();
  // Set when leaving this screen, so the enrolment query doesn't refetch after
  // its cache entry is removed.
  const [leaving, setLeaving] = useState(false);
  // First-time setup: scan the QR code, then Next to enter the code.
  const [stage, setStage] = useState<"scan" | "code">("scan");
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!challenge) router.replace("/sign-in");
  }, [challenge, router]);

  // A query rather than an effect so React's double-mount in dev doesn't start
  // enrolment twice and leave the QR code out of step with the server's secret.
  const enrollmentKey = ["mfa-enrollment", challenge?.challengeToken];
  const enrollment = useQuery({
    queryKey: enrollmentKey,
    queryFn: () => beginEnrollment(challenge!.challengeToken),
    enabled: challenge?.mode === "enroll" && !leaving,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });

  /** Drop the authenticator secret from memory once it's no longer needed. */
  const forgetSecret = () => {
    setLeaving(true);
    queryClient.removeQueries({ queryKey: enrollmentKey, exact: true });
  };

  if (!challenge) return null;
  const enrolling = challenge.mode === "enroll";
  const ready = hydrated && !submitting && (!enrolling || !!enrollment.data);

  const submit = async (value: string) => {
    if (!ready) return;
    if (!/^\d{6}$/.test(value))
      return setError("Enter the 6-digit code from your authenticator app.");
    setError(null);
    setSubmitting(true);
    try {
      if (enrolling) {
        await completeEnrollment(challenge.challengeToken, value);
        forgetSecret();
      } else {
        await verifyMfa(value);
      }
      router.replace(next);
    } catch (err) {
      const expired =
        challenge.expiresAt != null && Date.now() > challenge.expiresAt;
      setError(codeErrorMessage(err, expired));
      setCode("");
      setSubmitting(false);
    }
  };

  const codeField = (
    <CodeInput
      id="code"
      value={code}
      onChange={(v) => {
        setCode(v);
        if (error) setError(null);
      }}
      onComplete={(v) => void submit(v)}
      invalid={!!error}
      disabled={submitting}
      autoFocus={!enrolling || stage === "code"}
    />
  );

  return (
    <div className="flex w-full flex-col items-center gap-6">
      <header className="flex w-full flex-col items-center gap-3 text-center">
        {/* Same badge as the "Check Your Email" screen. */}
        <div className="grid size-[72px] shrink-0 place-items-center rounded-full border-[6px] border-primary-soft bg-primary">
          <ShieldCheck
            aria-hidden
            className="size-8 text-white"
            strokeWidth={1.75}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl leading-[1.3] font-semibold text-heading">
            {enrolling ? "Set Up Two-Factor Authentication" : "Verify It's You"}
          </h1>
          <p className="text-base leading-5 text-heading">
            {enrolling
              ? "Admin accounts need a second step at sign-in. It takes about a minute."
              : "Enter the 6-digit code from your authenticator app."}
          </p>
        </div>
      </header>

      <form
        method="post"
        className="flex w-full flex-col gap-5"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void submit(code);
        }}
      >
        {enrolling ? (
          <ol className="flex w-full flex-col gap-5">
            {stage === "scan" ? (
              <>
                <SetupStep n={1} title="Install an authenticator app">
                  Google Authenticator, Microsoft Authenticator or 1Password, on
                  your phone.
                </SetupStep>
                <SetupStep n={2} title="Scan this QR code with the app">
                  {!leaving && (
                    <AuthenticatorQr
                      enrollment={enrollment}
                      errorMessage={(err) => codeErrorMessage(err, false)}
                    />
                  )}
                </SetupStep>
              </>
            ) : (
              <SetupStep n={3} title="Enter the 6-digit code from the app">
                <div className="mt-2">{codeField}</div>
              </SetupStep>
            )}
          </ol>
        ) : (
          <div className="flex flex-col gap-2.5">
            <label
              htmlFor="code"
              className="text-sm leading-[17px] text-ink"
            >
              Authentication code
            </label>
            {codeField}
          </div>
        )}

        {error && (
          <p role="alert" className="-mt-1 text-sm leading-5 text-danger">
            {error}
          </p>
        )}

        {enrolling && stage === "scan" ? (
          <button
            type="button"
            disabled={!hydrated || !enrollment.data}
            onClick={() => setStage("code")}
            className="h-12 w-full rounded-md bg-primary text-sm leading-5 font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
          >
            Next
          </button>
        ) : (
          <button
            type="submit"
            disabled={!ready}
            className="h-12 w-full rounded-md bg-primary text-sm leading-5 font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting
              ? "Verifying…"
              : enrolling
                ? "Verify and Finish"
                : "Verify"}
          </button>
        )}

        {enrolling && stage === "code" && (
          <button
            type="button"
            onClick={() => {
              setStage("scan");
              setCode("");
              setError(null);
            }}
            className="self-center py-1 text-sm leading-5 text-primary hover:underline"
          >
            Back to the QR code
          </button>
        )}

        {!enrolling && (
          <p className="text-center text-xs leading-5 text-muted-foreground">
            Lost access to your authenticator app? Contact TalentCona support to
            reset your two-factor authentication.
          </p>
        )}

        <Link
          href="/sign-in"
          onClick={forgetSecret}
          className="self-center py-1 text-sm leading-5 text-heading hover:underline"
        >
          Back to sign in
        </Link>
      </form>
    </div>
  );
}
