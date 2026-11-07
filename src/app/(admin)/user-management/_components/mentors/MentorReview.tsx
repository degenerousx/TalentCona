"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AwardIcon,
  BriefcaseIcon,
  CircleCheckIcon,
  CircleXIcon,
  ClockIcon,
  GraduationCapIcon,
  LinkIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { useMentorApplications, useReviewMentorApplication } from "../api";
import { applicantInitials } from "../data/mentorApplications";
import styles from "./MentorReview.module.css";
import RejectDialog from "../shared/RejectDialog";
import SuccessDialog from "../shared/SuccessDialog";

const labelForStatus = (status: string) =>
  status
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function MentorReview({ mentorUserId }: { mentorUserId: string }) {
  const applicationsQuery = useMentorApplications();
  const reviewMutation = useReviewMentorApplication();
  const [rejecting, setRejecting] = useState(false);
  const [dialog, setDialog] = useState<string | null>(null);

  const application = applicationsQuery.data?.pages
    .flatMap((page) => page.items)
    .find((item) => item.mentorUserId === mentorUserId);

  if (applicationsQuery.isPending) {
    return <LoadingState variant="block" label="Loading mentor application…" />;
  }

  if (applicationsQuery.isError && !applicationsQuery.data) {
    return (
      <div className={styles.page}>
        <ErrorState
          error={applicationsQuery.error}
          title="Couldn't load mentor application"
          onRetry={() => void applicationsQuery.refetch()}
          retrying={applicationsQuery.isFetching}
        />
      </div>
    );
  }

  if (!application) {
    return (
      <div className={styles.page}>
        {applicationsQuery.isError && applicationsQuery.data && (
          <ErrorState
            error={applicationsQuery.error}
            title="Couldn't load more mentor applications"
            onRetry={() => void applicationsQuery.refetch()}
            retrying={applicationsQuery.isFetching}
          />
        )}
        <EmptyState
          title={applicationsQuery.hasNextPage ? "Application isn't on the loaded page" : "Application not found"}
          description={
            applicationsQuery.hasNextPage
              ? "Load another page to continue searching mentor applications."
              : "This application may have been removed or its identifier is no longer valid."
          }
          action={
            applicationsQuery.hasNextPage ? (
              <Button
                variant="outline"
                size="md"
                onClick={() => void applicationsQuery.fetchNextPage()}
                disabled={applicationsQuery.isFetchingNextPage}
              >
                {applicationsQuery.isFetchingNextPage ? "Loading…" : "Load more applications"}
              </Button>
            ) : (
              <Link href="/user-management#mentors" className={styles.link}>
                Back to User Management
              </Link>
            )
          }
        />
      </div>
    );
  }

  const isPending = application.status.toLowerCase() === "pending";
  const decision = application.status.toLowerCase();
  const badgeClass =
    decision === "approved" ? styles.approved : decision === "rejected" ? styles.rejected : styles.pending;

  const submitReview = (action: "approve" | "reject", feedback?: string) => {
    reviewMutation.mutate(
      { mentorUserId: application.mentorUserId, decision: action, feedback },
      {
        onSuccess: () => {
          setRejecting(false);
          setDialog(
            action === "approve"
              ? "Mentorship Application Approved Successfully!"
              : "Mentorship Application Rejected Successfully!",
          );
        },
      },
    );
  };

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

      <section className={styles.card} aria-label={`${application.name}'s application`}>
        <header className={styles.head}>
          <div className={styles.who}>
            <span className={styles.avatar} aria-hidden="true">
              {applicantInitials(application.name)}
            </span>
            <div className={styles.identity}>
              <h2 className={styles.name}>{application.name}</h2>
              <a href={`mailto:${application.email}`} className={styles.email}>
                {application.email}
              </a>
              <span className={styles.submitted}>
                <ClockIcon size={12} color="#455A64" strokeWidth={2} />
                Submitted {new Date(application.submittedAt).toLocaleString("en", { timeZone: "UTC" })}
              </span>
            </div>
          </div>
          <span className={`${styles.badge} ${badgeClass}`}>{labelForStatus(application.status)}</span>
        </header>

        <p className={styles.bio}>{application.bio || "No professional bio was provided."}</p>

        <dl className={styles.details}>
          <div className={styles.detail}>
            <dt>Education</dt>
            <dd>
              <GraduationCapIcon size={16} color="#722FFF" strokeWidth={1.67} />
              <span>{application.education ?? "Not provided"}</span>
            </dd>
          </div>
          <div className={styles.detail}>
            <dt>Experience</dt>
            <dd>
              <AwardIcon size={16} color="#722FFF" strokeWidth={1.67} />
              <span>
                {application.experience} {application.experience === 1 ? "year" : "years"}
              </span>
            </dd>
          </div>
          <div className={styles.detail}>
            <dt>Expertise</dt>
            <dd>
              <BriefcaseIcon size={16} color="#722FFF" strokeWidth={1.67} />
              {application.expertise.length ? (
                <ul className={styles.chips}>
                  {application.expertise.map((item) => (
                    <li key={item.skill} className={styles.chip}>
                      {item.skill} - {item.years} {item.years === 1 ? "Year" : "Years"}
                    </li>
                  ))}
                </ul>
              ) : (
                <span>Not provided</span>
              )}
            </dd>
          </div>
          <div className={styles.detail}>
            <dt>Country</dt>
            <dd>{application.country || "Not provided"}</dd>
          </div>
        </dl>

        {application.portfolioUrl && (
          <div className={styles.links}>
            <a href={application.portfolioUrl} target="_blank" rel="noopener noreferrer" className={styles.link}>
              <LinkIcon size={14} color="#722FFF" strokeWidth={1.67} />
              Portfolio or LinkedIn
            </a>
          </div>
        )}

        {reviewMutation.isError && !rejecting && (
          <ErrorState error={reviewMutation.error} title="Couldn't update mentor application" />
        )}

        {isPending && (
          <footer className={styles.footer}>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.reject}
                onClick={() => setRejecting(true)}
                disabled={reviewMutation.isPending}
              >
                <CircleXIcon size={16} color="#F44336" strokeWidth={1.67} />
                Reject
              </button>
              <button
                type="button"
                className={styles.approve}
                onClick={() => submitReview("approve")}
                disabled={reviewMutation.isPending}
              >
                <CircleCheckIcon size={16} color="#FFFFFF" strokeWidth={1.67} />
                {reviewMutation.isPending ? "Saving…" : "Approve"}
              </button>
            </div>
          </footer>
        )}
      </section>

      {applicationsQuery.isError && applicationsQuery.data && (
        <ErrorState
          error={applicationsQuery.error}
          title="Couldn't refresh mentor application"
          onRetry={() => void applicationsQuery.refetch()}
          retrying={applicationsQuery.isFetching}
        />
      )}

      {rejecting && (
        <RejectDialog
          onClose={() => setRejecting(false)}
          onSubmit={(feedback) => submitReview("reject", feedback)}
          isSubmitting={reviewMutation.isPending}
          submitError={reviewMutation.error}
        />
      )}
      {dialog && <SuccessDialog title={dialog} onClose={() => setDialog(null)} />}
    </div>
  );
}
