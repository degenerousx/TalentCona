"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/lib/api";
import { acceptInvitation } from "@/lib/auth";
import { PasswordField } from "./ResetPasswordForm";
import SuccessModal from "./SuccessModal";
import styles from "./ResetPasswordForm.module.css";
import { useHydrated } from "./useHydrated";

const RESEND_HINT = "Ask the admin who invited you to resend the invitation.";

function acceptErrorMessage(err: unknown) {
  if (!(err instanceof ApiError)) return "Something went wrong. Please try again.";
  if (err.status === 0) return err.message;
  if (err.status === 429) return "Too many attempts. Wait a minute and try again.";
  if (err.status >= 500) return "Something went wrong on our side. Try again.";
  // Staging, 2026-10-22: an unknown, used or expired token is 404 "Invalid or
  // expired invitation"; a cut-off link fails validation (tokens are 32+ characters).
  if (err.status === 404) return `This invitation is invalid or has expired. ${RESEND_HINT}`;
  if (err.status === 400 && /token/i.test(err.message)) {
    return "This invitation link is incomplete. Open the link from your email again, or copy all of it.";
  }
  // 400s about the password carry the backend's own wording.
  return err.status === 400 ? err.message : `${err.message} ${RESEND_HINT}`;
}

/**
 * The page the invite email links to: /accept-invite?token=… An invited admin
 * chooses a password (POST /admin-portal/invitations/accept), then signs in.
 * No Figma frame — it follows the reset-password screen.
 */
export default function AcceptInviteForm() {
  const token = useSearchParams().get("token");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hydrated = useHydrated();

  if (!token) {
    return (
      <div className={styles.inner}>
        <header className={styles.header}>
          <h1 className={styles.title}>Accept Invitation</h1>
          <p className={styles.desc}>
            This invitation link is incomplete. Open the link from your email again. {RESEND_HINT}
          </p>
        </header>
      </div>
    );
  }

  return (
    <div className={styles.inner}>
      <header className={styles.header}>
        <h1 className={styles.title}>Accept Invitation</h1>
        <p className={styles.desc}>Choose a password to set up your TalentCona admin account.</p>
      </header>

      <form
        method="post"
        className={styles.form}
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const confirm = form.elements.namedItem("confirmPassword") as HTMLInputElement;
          const passwordInput = form.elements.namedItem("newPassword") as HTMLInputElement;
          const password = passwordInput.value;
          // minLength alone misses pasted or autofilled values; the backend minimum is 8.
          passwordInput.setCustomValidity(password.length < 8 ? "Use at least 8 characters." : "");
          confirm.setCustomValidity(confirm.value && confirm.value !== password ? "Passwords do not match." : "");
          if (!form.reportValidity()) return;
          setError(null);
          setSubmitting(true);
          try {
            await acceptInvitation(token, password);
            setSuccess(true);
          } catch (err) {
            setError(acceptErrorMessage(err));
            setSubmitting(false);
          }
        }}
      >
        <div className={styles.fields}>
          <PasswordField id="newPassword" label="Password" autoComplete="new-password" />
          <PasswordField id="confirmPassword" label="Confirm Password" autoComplete="new-password" />
        </div>

        {error && (
          <p role="alert" className="-mt-6 text-sm leading-5 text-danger">
            {error}
          </p>
        )}

        <button type="submit" className={styles.primary} disabled={!hydrated || submitting}>
          {submitting ? "Setting up…" : "Create Account"}
        </button>
      </form>

      <SuccessModal
        open={success}
        title="Welcome to TalentCona!"
        message="Your admin account is ready"
        actionLabel="Sign In"
        actionHref="/sign-in"
      />
    </div>
  );
}
