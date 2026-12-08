"use client";

import { useState } from "react";
import { Button } from "./Button";
import { FormError } from "./Field";
import { Modal } from "./Modal";
import { describeError } from "./States";

/**
 * Yes / no question before an action: approve, deactivate, revoke, suspend…
 * `onConfirm` may be async; while it runs the button shows "saving", and if it
 * rejects the dialog stays open with the error. Close it from the caller on success.
 */
export function ConfirmModal({
  title,
  confirmLabel,
  pendingLabel = "Saving…",
  danger = false,
  onClose,
  onConfirm,
  children,
}: {
  title: string;
  confirmLabel: string;
  pendingLabel?: string;
  danger?: boolean;
  onClose: () => void;
  onConfirm: () => unknown;
  children: React.ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setPending(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(describeError(err).message);
    } finally {
      setPending(false);
    }
  };

  return (
    <Modal
      open
      size="sm"
      title={title}
      titleClassName="text-lg leading-7 text-gray-900"
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="secondary" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={danger ? "danger" : "primary"} size="md" loading={pending} loadingText={pendingLabel} onClick={() => void confirm()}>
            {confirmLabel}
          </Button>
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
