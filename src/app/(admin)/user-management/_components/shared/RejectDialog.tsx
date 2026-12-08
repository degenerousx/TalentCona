"use client";

import { useId, useState } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/Button";
import { FormError, Textarea, labelClasses } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";

/**
 * Asks for feedback (required) before rejecting a mentorship application or
 * sending it back. Defaults to the Figma "Reject Application" wording.
 */
export default function RejectDialog({
  initial = "",
  title = "Reject Application",
  label = "Rejection Feedback",
  placeholder = "Provide constructive feedback for rejection...",
  submitLabel = "Submit",
  danger = true,
  pending = false,
  error = null,
  onClose,
  onSubmit,
}: {
  initial?: string;
  title?: string;
  label?: string;
  placeholder?: string;
  submitLabel?: string;
  /** Red submit button (reject); false for a neutral one (request changes). */
  danger?: boolean;
  /** The decision is being saved: the submit button waits. */
  pending?: boolean;
  /** Why the last save failed. */
  error?: string | null;
  onClose: () => void;
  onSubmit: (feedback: string) => void;
}) {
  const formId = useId();
  const fieldId = useId();
  const [feedback, setFeedback] = useState(initial);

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
          <Button type="submit" form={formId} variant={danger ? "danger" : "primary"} size="md" loading={pending} loadingText="Saving…">
            {submitLabel}
          </Button>
        </div>
      }
    >
      <form
        id={formId}
        className="flex flex-col gap-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          // Whitespace only counts as empty: clear it so the browser's required check shows.
          if (feedback.trim()) onSubmit(feedback.trim());
          else {
            const form = e.currentTarget;
            flushSync(() => setFeedback(""));
            form.querySelector("textarea")?.reportValidity();
          }
        }}
      >
        <label htmlFor={fieldId} className={labelClasses}>
          {label}
        </label>
        <Textarea
          id={fieldId}
          autoFocus
          required
          maxLength={2000}
          placeholder={placeholder}
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
        />
      </form>
      <FormError message={error} />
    </Modal>
  );
}
