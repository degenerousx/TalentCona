"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { AwardIcon, BriefcaseIcon, CircleCheckIcon, CircleXIcon, ClockIcon, GraduationCapIcon, LinkIcon } from "@/components/icons";
import { ErrorState, LoadingState, describeError } from "@/components/ui/States";
import { openMedia } from "@/lib/media";
import {
  decideApplication,
  humanize,
  useMentorApplications,
  useUserMutation,
  type ApplicationStatus,
  type Decision,
  type MentorApplication,
} from "../api";
import { applicantInitials } from "../data/mentorApplications";
import styles from "./MentorReview.module.css";
import RejectDialog from "../shared/RejectDialog";
import SuccessDialog from "../shared/SuccessDialog";

const STATUS_BADGE: Record<ApplicationStatus, { label: string; className: string }> = {
  Draft: { label: "Draft", className: styles.pending },
  Submitted: { label: "Pending Review", className: styles.pending },
  ChangesRequested: { label: "Changes Requested", className: styles.pending },
  Approved: { label: "Approved", className: styles.approved },
  Rejected: { label: "Rejected", className: styles.rejected },
};

const DECISION_COPY: Record<Decision, { title: string; label: string; placeholder: string; submit: string; done: string }> = {
  approve: {
    title: "Approve Application",
    label: "Note to the mentor (optional)",
    placeholder: "Anything the mentor should know…",
    submit: "Approve",
    done: "Mentorship Application Approved Successfully !",
  },
  "request-changes": {
    title: "Request Changes",
    label: "What needs to change",
    placeholder: "Tell the applicant what to fix before resubmitting…",
    submit: "Send Request",
    done: "Changes Requested Successfully !",
  },
  reject: {
    title: "Reject Application",
    label: "Rejection Feedback",
    placeholder: "Provide constructive feedback for rejection...",
    submit: "Submit",
    done: "Mentorship Application Rejected Successfully !",
  },
};

/** Only open web addresses — a javascript: link from an applicant must never run here. */
function isWebUrl(value: string) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

const longDate = (d: Date) => d.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/** Loads the application (from the admin list — there is no single-application endpoint) and shows it. */
export default function MentorReview({ mentorUserId }: { mentorUserId: string }) {
  const applications = useMentorApplications();

  if (applications.isPending) return <LoadingState variant="block" className="m-8" />;
  if (applications.isError) {
    return (
      <ErrorState className="m-8" title="Couldn't load this application" error={applications.error}
        onRetry={() => applications.refetch()} retrying={applications.isFetching} />
    );
  }
  const application = applications.data.find((a) => a.mentorUserId === mentorUserId);
  if (!application) {
    return (
      <div className="m-8 rounded-lg bg-white p-8 text-center text-sm text-slate-600">
        This application doesn&apos;t exist or was removed.{" "}
        <Link href="/user-management#mentors" className="text-brand underline">
          Back to mentors
        </Link>
      </div>
    );
  }
  return <ApplicationReview application={application} />;
}

function ApplicationReview({ application: a }: { application: MentorApplication }) {
  const [deciding, setDeciding] = useState<Decision | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const decide = useUserMutation(decideApplication);
  const closeDialog = useCallback(() => {
    setDeciding(null);
    setError(null);
  }, []);
  const badge = STATUS_BADGE[a.status] ?? { label: humanize(a.status), className: styles.pending };
  const canDecide = a.status === "Submitted";

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>
        <Link href="/user-management#mentors" className={styles.back} aria-label="Back to mentors">
          <svg width="19" height="17" viewBox="0 0 19 17" fill="none" aria-hidden="true">
            <path d="M8.5 1.6 1.6 8.5l6.9 6.9M1.6 8.5h15.8" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        Mentor Details
      </h1>

      <section className={styles.card} aria-label={`${a.name}'s application`}>
        <header className={styles.head}>
          <div className={styles.who}>
            <span className={styles.avatar} aria-hidden="true">
              {applicantInitials(a.name)}
            </span>
            <div className={styles.identity}>
              <h2 className={styles.name}>{a.name}</h2>
              {a.email && (
                <a href={`mailto:${a.email}`} className={styles.email}>
                  {a.email}
                </a>
              )}
              {a.submittedAt && (
                <span className={styles.submitted}>
                  <ClockIcon size={12} color="#455A64" strokeWidth={2} />
                  Submitted {longDate(a.submittedAt)}
                </span>
              )}
            </div>
          </div>
          <span className={`${styles.badge} ${badge.className}`}>
            {a.status === "Submitted" && <ClockIcon size={12} color="#894B00" strokeWidth={2} />}
            {badge.label}
          </span>
        </header>

        {a.bio && <p className={styles.bio}>{a.bio}</p>}

        <dl className={styles.details}>
          {a.education && (
            <div className={styles.detail}>
              <dt>Education</dt>
              <dd>
                <GraduationCapIcon size={16} color="#722FFF" strokeWidth={1.67} />
                <span>{a.education}</span>
              </dd>
            </div>
          )}
          {a.experience != null && (
            <div className={styles.detail}>
              <dt>Experience</dt>
              <dd>
                <AwardIcon size={16} color="#722FFF" strokeWidth={1.67} />
                <span>
                  {a.experience} {a.experience === 1 ? "year" : "years"}
                </span>
              </dd>
            </div>
          )}
          {a.country && (
            <div className={styles.detail}>
              <dt>Country</dt>
              <dd>
                <span>{a.country}</span>
              </dd>
            </div>
          )}
          {a.expertise.length > 0 && (
            <div className={`${styles.detail} ${styles.detailWide}`}>
              <dt>Expertise</dt>
              <dd>
                <BriefcaseIcon size={16} color="#722FFF" strokeWidth={1.67} />
                <ul className={styles.chips}>
                  {a.expertise.map((e) => (
                    <li key={e.skill} className={styles.chip}>
                      {e.skill}
                      {e.years != null && ` -${e.years} ${e.years === 1 ? "Year" : "Years"}`}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
        </dl>

        <div className={styles.links}>
          {a.link && isWebUrl(a.link) && (
            <a href={a.link} target="_blank" rel="noreferrer" className={styles.link}>
              <LinkIcon size={14} color="#722FFF" strokeWidth={1.67} />
              LinkedIn / Portfolio
            </a>
          )}
          {a.idDocumentAssetId && (
            <button type="button" className={styles.link} onClick={() => void openMedia(a.idDocumentAssetId!)}>
              <LinkIcon size={14} color="#722FFF" strokeWidth={1.67} />
              {a.idDocumentType ? humanize(a.idDocumentType) : "ID document"}
            </button>
          )}
          {a.selfieAssetId && (
            <button type="button" className={styles.link} onClick={() => void openMedia(a.selfieAssetId!)}>
              <LinkIcon size={14} color="#722FFF" strokeWidth={1.67} />
              Selfie
            </button>
          )}
        </div>

        <p className="px-1 text-sm leading-5 text-slate-600">
          Agreements (terms, privacy policy, code of conduct):{" "}
          <strong className={a.agreementsAccepted ? "text-success" : "text-danger"}>
            {a.agreementsAccepted ? "all accepted" : "not all accepted"}
          </strong>
        </p>

        {(a.rejectionReason || a.adminNotes) && (
          <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm leading-5 text-slate-700">
            {a.reviewedAt && <p className="mb-1 text-xs text-slate-500">Reviewed {longDate(a.reviewedAt)}</p>}
            {a.rejectionReason && <p><strong>Feedback:</strong> {a.rejectionReason}</p>}
            {a.adminNotes && <p><strong>Admin notes:</strong> {a.adminNotes}</p>}
          </div>
        )}

        <footer className={styles.footer}>
          {canDecide ? (
            <div className={styles.actions}>
              <button type="button" className={styles.reject} onClick={() => setDeciding("reject")}>
                <CircleXIcon size={16} color="#F44336" strokeWidth={1.67} />
                Reject
              </button>
              <button type="button" className={styles.undo} onClick={() => setDeciding("request-changes")}>
                Request changes
              </button>
              <button type="button" className={styles.approve} onClick={() => setDeciding("approve")}>
                <CircleCheckIcon size={16} color="#FFFFFF" strokeWidth={1.67} />
                Approve
              </button>
            </div>
          ) : a.status === "Approved" ? (
            <div className={styles.actions}>
              <Link href={`/user-management/mentors/assign/${a.mentorUserId}`} className={styles.approve}>
                Assign to programs
              </Link>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              {a.status === "ChangesRequested"
                ? "Waiting for the applicant to update and resubmit."
                : a.status === "Draft"
                  ? "The applicant hasn't submitted this application yet."
                  : "This application has been decided."}
            </p>
          )}
        </footer>
      </section>

      {deciding && (
        <RejectDialog
          title={DECISION_COPY[deciding].title}
          label={DECISION_COPY[deciding].label}
          placeholder={DECISION_COPY[deciding].placeholder}
          submitLabel={DECISION_COPY[deciding].submit}
          pending={decide.isPending}
          error={error}
          onClose={closeDialog}
          onSubmit={async (text) => {
            setError(null);
            try {
              await decide.mutateAsync({ mentorUserId: a.mentorUserId, decision: deciding, reason: text });
              setDone(DECISION_COPY[deciding].done);
              setDeciding(null);
            } catch (err) {
              setError(describeError(err).message);
            }
          }}
        />
      )}
      {done && <SuccessDialog title={done} onClose={() => setDone(null)} />}
    </div>
  );
}
