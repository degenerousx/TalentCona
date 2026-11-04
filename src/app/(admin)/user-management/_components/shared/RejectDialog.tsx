"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./RejectDialog.module.css";

/**
 * Asks for feedback before deciding on a mentorship application. Defaults to
 * the Figma "Reject Application" wording; Request changes and Approve reuse it.
 */
export default function RejectDialog({
  initial = "",
  title = "Reject Application",
  label = "Rejection Feedback",
  placeholder = "Provide constructive feedback for rejection...",
  submitLabel = "Submit",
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
  /** The decision is being saved: the submit button waits. */
  pending?: boolean;
  /** Why the last save failed. */
  error?: string | null;
  onClose: () => void;
  onSubmit: (feedback: string) => void;
}) {
  const titleId = useId();
  const fieldId = useId();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [feedback, setFeedback] = useState(initial);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    fieldRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div className={styles.overlay} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(feedback.trim());
        }}
      >
        <header className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M15 5 5 15M5 5l10 10" stroke="#3A3A3A" strokeWidth="1.67" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </header>

        <div className={styles.body}>
          <label htmlFor={fieldId} className={styles.label}>
            {label}
          </label>
          <textarea
            ref={fieldRef}
            id={fieldId}
            className={styles.field}
            placeholder={placeholder}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
          />
          {error && (
            <p role="alert" className="mt-2 text-sm leading-5 text-danger">
              {error}
            </p>
          )}
        </div>

        <footer className={styles.foot}>
          <button type="button" className={styles.cancel} onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className={styles.submit} disabled={pending}>
            {pending ? "Saving…" : submitLabel}
          </button>
        </footer>
      </form>
    </div>,
    document.body,
  );
}
