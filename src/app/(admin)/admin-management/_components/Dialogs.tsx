"use client";

import { useCallback, useState } from "react";
import { ApiError } from "@/lib/api";
import { stepUp } from "@/lib/auth";
import { describeError } from "@/components/ui/States";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/cn";

/** Thrown when the admin closes the authenticator prompt instead of entering a code. */
export class StepUpCancelled extends Error {
  constructor() {
    super("Cancelled");
  }
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm leading-5 text-danger">
      {message}
    </p>
  );
}

/**
 * Wraps a modal's save so it can fail without closing: on failure the modal
 * stays open with the error. A cancelled step-up just re-enables the button.
 */
export function useSaving<T>(onSave: (value: T) => unknown) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async (value: T) => {
    setPending(true);
    setError(null);
    try {
      await onSave(value);
    } catch (err) {
      if (!(err instanceof StepUpCancelled)) setError(describeError(err).message);
      setPending(false);
    }
  };
  return { pending, error, save };
}

type PendingStepUp = { run: () => Promise<unknown>; resolve: (v: unknown) => void; reject: (e: unknown) => void };

/**
 * Sensitive actions answer 403 MFA_STEP_UP_REQUIRED until the admin re-enters
 * an authenticator code. `withStepUp(fn)` runs fn; on that error it asks for a
 * code, re-stamps the session (POST /auth/admin/mfa/step-up) and runs fn again.
 * Render `prompt` once on the page.
 */
export function useStepUp() {
  const [pending, setPending] = useState<PendingStepUp | null>(null);

  const withStepUp = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
    try {
      return await fn();
    } catch (err) {
      if (!(err instanceof ApiError && err.code === "MFA_STEP_UP_REQUIRED")) throw err;
      return new Promise<T>((resolve, reject) =>
        setPending({ run: fn, resolve: resolve as (v: unknown) => void, reject }),
      );
    }
  }, []);

  const prompt = pending && (
    <StepUpModal
      onCancel={() => {
        pending.reject(new StepUpCancelled());
        setPending(null);
      }}
      onVerify={async (code) => {
        await stepUp(code);
        // The action's own error goes back to the modal that started it.
        pending.run().then(pending.resolve, pending.reject);
        setPending(null);
      }}
    />
  );

  return { withStepUp, prompt };
}

function stepUpError(err: unknown) {
  if (err instanceof ApiError && (err.status === 400 || err.status === 401)) {
    return "That code didn't work. Check your authenticator app and try again.";
  }
  return describeError(err).message;
}

function StepUpModal({ onCancel, onVerify }: { onCancel: () => void; onVerify: (code: string) => Promise<void> }) {
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <Modal open size="sm" title="Confirm it's you" titleClassName="text-lg leading-7 text-gray-900" onClose={onCancel}>
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          if (code.length !== 6) return setError("Enter the 6-digit code from your authenticator app.");
          setPending(true);
          setError(null);
          try {
            await onVerify(code);
          } catch (err) {
            setError(stepUpError(err));
            setPending(false);
          }
        }}
      >
        <p className="text-sm leading-5 text-slate-700">
          This action needs a fresh confirmation. Enter the 6-digit code from your authenticator app.
        </p>
        <FormError message={error} />
        <input
          aria-label="Authentication code"
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="123456"
          maxLength={6}
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          className="h-[46px] rounded-lg border border-gray-300 px-3 text-center text-lg tracking-[0.5em] outline-none focus:border-primary"
        />
        <div className="flex justify-end gap-3">
          <SecondaryButton onClick={onCancel}>Cancel</SecondaryButton>
          <button
            type="submit"
            disabled={pending}
            className="h-11 rounded-lg bg-primary px-6 text-sm leading-5 font-semibold text-white hover:bg-primary/90 disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? "Confirming…" : "Confirm"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export function SecondaryButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-11 rounded-lg border border-gray-300 px-6 text-sm leading-5 font-semibold text-gray-700 hover:bg-gray-50"
    >
      {children}
    </button>
  );
}

/** Confirmation before revoking, deactivating or reactivating. */
export function ConfirmModal({
  title,
  confirmLabel,
  pendingLabel,
  danger = false,
  onClose,
  onConfirm,
  children,
}: {
  title: string;
  confirmLabel: string;
  pendingLabel: string;
  danger?: boolean;
  onClose: () => void;
  /** May be async; a rejection keeps the dialog open with the error. */
  onConfirm: () => unknown;
  children: React.ReactNode;
}) {
  const { pending, error, save } = useSaving(onConfirm);

  return (
    <Modal
      open
      size="sm"
      title={title}
      titleClassName="text-lg leading-7 text-gray-900"
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-3">
          <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
          <button
            type="button"
            disabled={pending}
            onClick={() => void save(undefined)}
            className={cn(
              "h-11 rounded-lg px-6 text-sm leading-5 font-semibold text-white disabled:cursor-wait disabled:opacity-70",
              danger ? "bg-danger hover:bg-danger/90" : "bg-primary hover:bg-primary/90",
            )}
          >
            {pending ? pendingLabel : confirmLabel}
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <FormError message={error} />
        <div className="text-sm leading-5 text-slate-700">{children}</div>
      </div>
    </Modal>
  );
}
