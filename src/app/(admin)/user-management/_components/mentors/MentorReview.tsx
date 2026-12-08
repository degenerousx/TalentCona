"use client";

import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { AwardIcon, BriefcaseIcon, CircleCheckIcon, CircleXIcon, ClockIcon, GraduationCapIcon, LinkIcon, StarIcon } from "@/components/icons";
import { toast } from "sonner";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ErrorState, LoadingState, describeError } from "@/components/ui/States";
import { openMedia } from "@/lib/media";
import { decideApplication, humanize, useMentor, useUserMutation, type ApplicationStatus, type Decision, type MentorDetail } from "../api";
import { applicantInitials } from "../data/mentorApplications";
import AdminRating from "./AdminRating";
import styles from "./MentorReview.module.css";
import RejectDialog from "../shared/RejectDialog";

const STATUS_BADGE: Record<ApplicationStatus, { label: string; className: string }> = {
  Draft: { label: "Not Submitted", className: styles.pending },
  Submitted: { label: "Pending Review", className: styles.pending },
  ChangesRequested: { label: "Changes Requested", className: styles.pending },
  Approved: { label: "Approved", className: styles.approved },
  Rejected: { label: "Rejected", className: styles.rejected },
};

/** Request changes and reject ask for feedback; approve only asks to confirm (it takes no body). */
const FEEDBACK_COPY: Record<Exclude<Decision, "approve">, { title: string; label: string; placeholder: string; submit: string; done: string }> = {
  "request-changes": {
    title: "Request Changes",
    label: "What needs to change",
    placeholder: "Tell the applicant what to fix before resubmitting…",
    submit: "Send Request",
    done: "Changes requested. The applicant will be asked to update their application.",
  },
  reject: {
    title: "Reject Application",
    label: "Rejection Feedback",
    placeholder: "Provide constructive feedback for rejection...",
    submit: "Submit",
    done: "Application rejected.",
  },
};

/** Only open web addresses — a javascript: link from an applicant must never run here. */
export function isWebUrl(value: string) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

const longDate = (d: Date) => d.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/** Loads the mentor (`GET /mentors/admin/:id`) and shows their application. */
export default function MentorReview({ mentorId }: { mentorId: string }) {
  const mentor = useMentor(mentorId);

  if (mentor.isPending) return <LoadingState variant="block" className="m-8" />;
  if (mentor.isError) {
    return (
      <div className="m-8 flex flex-col gap-4">
        <ErrorState title="Couldn't load this application" error={mentor.error} onRetry={() => mentor.refetch()} retrying={mentor.isFetching} />
        <Link href="/user-management#mentors" className="text-sm text-primary underline">
          Back to mentors
        </Link>
      </div>
    );
  }
  return <ApplicationReview mentor={mentor.data} />;
}

function ApplicationReview({ mentor: m }: { mentor: MentorDetail }) {
  const router = useRouter();
  const [deciding, setDeciding] = useState<Decision | null>(null);
  const [error, setError] = useState<string | null>(null);
  const decide = useUserMutation(decideApplication);
  const closeDialog = useCallback(() => {
    setDeciding(null);
    setError(null);
  }, []);
  const badge = m.applicationStatus ? STATUS_BADGE[m.applicationStatus] : { label: "No application", className: styles.pending };
  const canDecide = m.applicationStatus === "Submitted";

  const submit = async (decision: Decision, reason?: string) => {
    setError(null);
    try {
      await decide.mutateAsync({ mentorId: m.id, decision, reason });
      setDeciding(null);
      if (decision === "approve") {
        toast.success(`${m.name} is approved. Assign them to programs.`);
        router.push(`/user-management/mentors/assign/${m.id}`);
      } else toast.success(FEEDBACK_COPY[decision].done);
    } catch (err) {
      setError(describeError(err).message);
    }
  };

  return (
    <div className={styles.page}>
      <PageHeader title="Mentor Details" backHref="/user-management#mentors" backLabel="Back to mentors" />

      <section className={styles.card} aria-label={`${m.name}'s application`}>
        <header className={styles.head}>
          <div className={styles.who}>
            <span className={styles.avatar} aria-hidden="true">
              {applicantInitials(m.name)}
            </span>
            <div className={styles.identity}>
              <h2 className={styles.name}>{m.name}</h2>
              {m.email && (
                <a href={`mailto:${m.email}`} className={styles.email}>
                  {m.email}
                </a>
              )}
              {m.submittedAt && (
                <span className={styles.submitted}>
                  <ClockIcon size={12} className="text-gray-600" strokeWidth={2} />
                  Submitted {longDate(m.submittedAt)}
                </span>
              )}
            </div>
          </div>
          <span className={`${styles.badge} ${badge.className}`}>
            {canDecide && <ClockIcon size={12} className="text-yellow-800" strokeWidth={2} />}
            {badge.label}
          </span>
        </header>

        {m.bio && <p className={styles.bio}>{m.bio}</p>}

        <dl className={styles.details}>
          {m.education && (
            <div className={styles.detail}>
              <dt>Education</dt>
              <dd>
                <GraduationCapIcon size={16} className="text-accent" strokeWidth={1.67} />
                <span>{m.education}</span>
              </dd>
            </div>
          )}
          {m.experience != null && (
            <div className={styles.detail}>
              <dt>Experience</dt>
              <dd>
                <AwardIcon size={16} className="text-accent" strokeWidth={1.67} />
                <span>
                  {m.experience} {m.experience === 1 ? "year" : "years"}
                </span>
              </dd>
            </div>
          )}
          {m.country && (
            <div className={styles.detail}>
              <dt>Country</dt>
              <dd>
                <span>{m.country}</span>
              </dd>
            </div>
          )}
          <div className={styles.detail}>
            <dt>System Rating</dt>
            <dd>
              <StarIcon />
              <span>{m.systemRating ?? "Not rated yet"}</span>
            </dd>
          </div>
          {m.expertise.length > 0 && (
            <div className={`${styles.detail} ${styles.detailWide}`}>
              <dt>Expertise</dt>
              <dd>
                <BriefcaseIcon size={16} className="text-accent" strokeWidth={1.67} />
                <ul className={styles.chips}>
                  {m.expertise.map((e) => (
                    <li key={e.skill} className={styles.chip}>
                      {e.skill}
                      {!!e.years && ` -${e.years} ${e.years === 1 ? "Year" : "Years"}`}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
          <div className={`${styles.detail} ${styles.detailWide}`}>
            <dt>Admin Rating</dt>
            <dd>
              <AdminRating mentorId={m.id} value={m.adminRating} />
            </dd>
          </div>
        </dl>

        <div className={styles.links}>
          {m.link && isWebUrl(m.link) && (
            <a href={m.link} target="_blank" rel="noreferrer" className={styles.link}>
              <LinkIcon size={14} className="text-accent" strokeWidth={1.67} />
              LinkedIn / Portfolio
            </a>
          )}
          {m.introVideo && isWebUrl(m.introVideo) && (
            <a href={m.introVideo} target="_blank" rel="noreferrer" className={styles.link}>
              <LinkIcon size={14} className="text-accent" strokeWidth={1.67} />
              Intro video
            </a>
          )}
          {m.idDocumentAssetId && (
            <button type="button" className={styles.link} onClick={() => void openMedia(m.idDocumentAssetId!)}>
              <LinkIcon size={14} className="text-accent" strokeWidth={1.67} />
              ID document
            </button>
          )}
          {m.selfieAssetId && (
            <button type="button" className={styles.link} onClick={() => void openMedia(m.selfieAssetId!)}>
              <LinkIcon size={14} className="text-accent" strokeWidth={1.67} />
              Selfie
            </button>
          )}
          {m.certificateAssetIds.map((id, i) => (
            <button key={id} type="button" className={styles.link} onClick={() => void openMedia(id)}>
              <LinkIcon size={14} className="text-accent" strokeWidth={1.67} />
              {m.certificateAssetIds.length > 1 ? `Certificate ${i + 1}` : "Certificate"}
            </button>
          ))}
        </div>

        {m.rejectionReason && (
          <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm leading-5 text-slate-700">
            {m.reviewedAt && <p className="mb-1 text-xs text-slate-500">Reviewed {longDate(m.reviewedAt)}</p>}
            <p>
              <strong>Feedback:</strong> {m.rejectionReason}
            </p>
          </div>
        )}

        <footer className={styles.footer}>
          {canDecide ? (
            <div className={styles.actions}>
              <button type="button" className={styles.reject} onClick={() => setDeciding("reject")}>
                <CircleXIcon size={16} className="text-danger" strokeWidth={1.67} />
                Reject
              </button>
              <button type="button" className={styles.undo} onClick={() => setDeciding("request-changes")}>
                Request changes
              </button>
              <button type="button" className={styles.approve} onClick={() => setDeciding("approve")}>
                <CircleCheckIcon size={16} className="text-white" strokeWidth={1.67} />
                Approve
              </button>
            </div>
          ) : m.applicationStatus === "Approved" ? (
            <div className={styles.actions}>
              <Link href={`/user-management/mentors/${m.id}`} className={styles.undo}>
                View profile
              </Link>
              <Link href={`/user-management/mentors/assign/${m.id}`} className={styles.approve}>
                Assign to programs
              </Link>
            </div>
          ) : (
            <p className="text-sm text-slate-500">
              {m.applicationStatus === "ChangesRequested"
                ? "Waiting for the applicant to update and resubmit."
                : m.applicationStatus === "Draft"
                  ? "The applicant hasn't submitted this application yet."
                  : `This application was ${humanize(m.applicationStatus ?? "decided").toLowerCase()}.`}
            </p>
          )}
        </footer>
      </section>

      {deciding === "approve" && (
        <ConfirmModal title="Approve Application" confirmLabel="Approve" onClose={closeDialog} onConfirm={() => decide.mutateAsync({ mentorId: m.id, decision: "approve" }).then(() => {
          setDeciding(null);
          toast.success(`${m.name} is approved. Assign them to programs.`);
          router.push(`/user-management/mentors/assign/${m.id}`);
        })}>
          Approve {m.name} as a mentor? You can assign them to programs next.
        </ConfirmModal>
      )}
      {deciding && deciding !== "approve" && (
        <RejectDialog
          title={FEEDBACK_COPY[deciding].title}
          label={FEEDBACK_COPY[deciding].label}
          placeholder={FEEDBACK_COPY[deciding].placeholder}
          submitLabel={FEEDBACK_COPY[deciding].submit}
          danger={deciding === "reject"}
          pending={decide.isPending}
          error={error}
          onClose={closeDialog}
          onSubmit={(text) => submit(deciding, text)}
        />
      )}
    </div>
  );
}
