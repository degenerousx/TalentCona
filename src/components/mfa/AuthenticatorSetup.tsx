"use client";

import { Check, Copy } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";

/**
 * Pieces of the "set up an authenticator app" steps, shared by the sign-in MFA
 * screen (`/verify-identity`) and the admin's own profile.
 */

/** "ABCDEFGH…" → "ABCD EFGH …", easier to type into an app. */
const groupKey = (secret: string) => secret.replace(/(.{4})(?=.)/g, "$1 ");

export function SetupStep({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span
        aria-hidden
        className="grid size-7 shrink-0 place-items-center rounded-full bg-[#f5f0ff] text-sm font-semibold text-primary"
      >
        {n}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-sm leading-6 font-semibold text-[#0b1026]">
          <span className="sr-only">Step {n}: </span>
          {title}
        </p>
        <div className="text-sm leading-5 text-muted-foreground">{children}</div>
      </div>
    </li>
  );
}

/** The QR code for the authenticator app, with the key to type in instead. */
export function AuthenticatorQr({
  enrollment,
  errorMessage,
}: {
  enrollment: {
    isError: boolean;
    error: unknown;
    data?: { secret: string; otpauthUrl: string };
    refetch: () => unknown;
  };
  errorMessage: (error: unknown) => string;
}) {
  const [copied, setCopied] = useState(false);

  if (enrollment.isError) {
    return (
      <p role="alert" className="mt-2 text-sm leading-5 text-danger">
        {errorMessage(enrollment.error)}{" "}
        <button type="button" onClick={() => enrollment.refetch()} className="underline">
          Try again
        </button>
      </p>
    );
  }

  return (
    <div className="mt-2 flex flex-col items-start gap-4 rounded-lg border border-[#ebebeb] bg-white p-3 sm:flex-row sm:items-center">
      <div className="grid size-[132px] shrink-0 place-items-center rounded-md bg-white">
        {enrollment.data ? (
          <QRCodeSVG value={enrollment.data.otpauthUrl} size={132} marginSize={1} title="Authenticator QR code" />
        ) : (
          <div role="status" className="size-full animate-pulse rounded-md bg-slate-100">
            <span className="sr-only">Loading QR code…</span>
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <p className="text-xs leading-4 text-muted-foreground">Can&apos;t scan it? Enter this key in the app instead:</p>
        {enrollment.data ? (
          <>
            <code className="font-mono text-sm leading-6 tracking-wider break-all text-[#0b1026] select-all">
              {groupKey(enrollment.data.secret)}
            </code>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(enrollment.data!.secret);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  // Clipboard blocked: the key is still selectable.
                }
              }}
              className="inline-flex w-fit items-center gap-1.5 rounded-md border border-[#e2e2ea] px-2.5 py-1 text-xs font-medium text-primary hover:bg-[#f5f0ff]"
            >
              {copied ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
              {copied ? "Copied" : "Copy key"}
            </button>
          </>
        ) : (
          <div className="h-6 w-48 animate-pulse rounded bg-slate-100" />
        )}
      </div>
    </div>
  );
}
