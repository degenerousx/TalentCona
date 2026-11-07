"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AwardIcon, BriefcaseIcon, GraduationCapIcon, SearchIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { useCan } from "@/lib/permissions";
import { useAssignMentorToProgram, useAssignablePrograms, useMentorApplications } from "../api";
import { applicantInitials } from "../data/mentorApplications";
import { Check } from "./AssignParts";
import review from "./MentorReview.module.css";
import styles from "./MentorAssign.module.css";
import SuccessDialog from "../shared/SuccessDialog";

export default function MentorAssign({ mentorUserId }: { mentorUserId: string }) {
  const router = useRouter();
  const canManagePrograms = useCan("MANAGE_PROGRAMS");
  const [query, setQuery] = useState("");
  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const applicationsQuery = useMentorApplications(canManagePrograms);
  const programsQuery = useAssignablePrograms(canManagePrograms);
  const assignMutation = useAssignMentorToProgram();

  const application = applicationsQuery.data?.pages
    .flatMap((page) => page.items)
    .find((item) => item.mentorUserId === mentorUserId);
  const programs = programsQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const search = query.trim().toLowerCase();
  const visiblePrograms = programs.filter((program) =>
    `${program.title} ${program.track}`.toLowerCase().includes(search),
  );

  if (!canManagePrograms) {
    return (
      <div className={review.page}>
        <EmptyState
          title="You don't have access"
          description="Assigning mentors to programs requires the MANAGE_PROGRAMS privilege."
          action={
            <Link href="/user-management#mentors" className={review.link}>
              Back to User Management
            </Link>
          }
        />
      </div>
    );
  }

  if (applicationsQuery.isPending) {
    return <LoadingState variant="block" label="Loading mentor application…" />;
  }

  if (applicationsQuery.isError && !applicationsQuery.data) {
    return (
      <div className={review.page}>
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
    const lastPage = applicationsQuery.data?.pages.at(-1);
    const cursorMissing = lastPage?.hasNext && !lastPage.nextCursor;
    return (
      <div className={review.page}>
        {applicationsQuery.isError && applicationsQuery.data && (
          <ErrorState
            error={applicationsQuery.error}
            title="Couldn't load more mentor applications"
            onRetry={() => void applicationsQuery.refetch()}
            retrying={applicationsQuery.isFetching}
          />
        )}
        <EmptyState
          title={
            cursorMissing
              ? "More mentor applications are unavailable"
              : applicationsQuery.hasNextPage
                ? "Mentor isn't on the loaded page"
                : "Mentor application not found"
          }
          description={
            cursorMissing
              ? "The API indicated more applications but did not return a cursor to load them."
              : applicationsQuery.hasNextPage
                ? "Load another page to continue searching approved applications."
                : "This mentor may not have an application in the admin directory."
          }
          action={
            applicationsQuery.hasNextPage && !cursorMissing ? (
              <Button
                variant="outline"
                size="md"
                onClick={() => void applicationsQuery.fetchNextPage()}
                disabled={applicationsQuery.isFetchingNextPage}
              >
                {applicationsQuery.isFetchingNextPage ? "Loading…" : "Load more applications"}
              </Button>
            ) : (
              <Link href="/user-management#mentors" className={review.link}>
                Back to User Management
              </Link>
            )
          }
        />
      </div>
    );
  }

  if (application.status.toLowerCase() !== "approved") {
    return (
      <div className={review.page}>
        <EmptyState
          title="Application isn't approved"
          description="Only approved mentor applications can be assigned to a program."
          action={
            <Link href={`/user-management/mentors/review/${application.mentorUserId}`} className={review.link}>
              View application
            </Link>
          }
        />
      </div>
    );
  }

  const submitAssignment = () => {
    if (!selectedProgramId) return;
    assignMutation.mutate(
      { mentorUserId: application.mentorUserId, programId: selectedProgramId },
      { onSuccess: () => setShowSuccess(true) },
    );
  };

  return (
    <div className={review.page}>
      <h1 className={review.title}>
        <Link href="/user-management#mentors" className={review.back} aria-label="Back to mentors">
          <svg width="19" height="17" viewBox="0 0 19 17" fill="none" aria-hidden="true">
            <path d="M8.5 1.6 1.6 8.5l6.9 6.9M1.6 8.5h15.8" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        Assign Mentor to Program
      </h1>

      <section className={review.card} aria-label={`Assign ${application.name}`}>
        <header className={review.head}>
          <div className={review.who}>
            <span className={review.avatar} aria-hidden="true">
              {applicantInitials(application.name)}
            </span>
            <div className={review.identity}>
              <h2 className={review.name}>{application.name}</h2>
              <a href={`mailto:${application.email}`} className={review.email}>
                {application.email}
              </a>
              <span className={review.submitted}>Approved mentor application</span>
            </div>
          </div>
        </header>

        <dl className={review.details}>
          <div className={review.detail}>
            <dt>Education</dt>
            <dd>
              <GraduationCapIcon size={16} color="#722FFF" strokeWidth={1.67} />
              {application.education ?? "Not provided"}
            </dd>
          </div>
          <div className={review.detail}>
            <dt>Experience</dt>
            <dd>
              <AwardIcon size={16} color="#722FFF" strokeWidth={1.67} />
              {application.experience} {application.experience === 1 ? "year" : "years"}
            </dd>
          </div>
          <div className={review.detail}>
            <dt>Expertise</dt>
            <dd>
              <BriefcaseIcon size={16} color="#722FFF" strokeWidth={1.67} />
              {application.expertise.length
                ? application.expertise.map((item) => item.skill).join(", ")
                : "Not provided"}
            </dd>
          </div>
        </dl>

        <div className={styles.assign}>
          <aside className={styles.roles} aria-label="Assignment details">
            <div>
              <h3 className={styles.rolesTitle}>Assignment details</h3>
              <p className={styles.rolesList}>
                The documented endpoint assigns a mentor to a program. It does not accept a role or expose existing
                assignments.
              </p>
            </div>
          </aside>

          <label className={styles.search}>
            <span className={styles.searchIcon}>
              <SearchIcon size={20} />
            </span>
            <input
              type="search"
              placeholder="Search published programs..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search published programs"
            />
          </label>

          {programsQuery.isPending ? (
            <LoadingState rows={3} />
          ) : programsQuery.isError && !programsQuery.data ? (
            <ErrorState
              error={programsQuery.error}
              title="Couldn't load programs"
              onRetry={() => void programsQuery.refetch()}
              retrying={programsQuery.isFetching}
            />
          ) : programs.length === 0 ? (
            <EmptyState title="No published programs available" />
          ) : visiblePrograms.length === 0 ? (
            <EmptyState title="No results" description="Try changing your search." />
          ) : (
            <ul className={styles.programs} aria-label="Published programs">
              {visiblePrograms.map((program) => (
                <li
                  key={program.id}
                  className={`${styles.program} ${selectedProgramId === program.id ? styles.programOn : ""}`}
                >
                  <label className={styles.programHead}>
                    <Check
                      checked={selectedProgramId === program.id}
                      onChange={() =>
                        setSelectedProgramId((current) => (current === program.id ? null : program.id))
                      }
                      label={`Assign ${application.name} to ${program.title}`}
                    />
                    <span className={styles.programText}>
                      <span className={styles.programTitle}>{program.title}</span>
                      {program.track && <span className={styles.programTrack}>{program.track}</span>}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}

          {programsQuery.isError && programsQuery.data && (
            <ErrorState
              error={programsQuery.error}
              title="Couldn't refresh programs"
              onRetry={() => void programsQuery.refetch()}
              retrying={programsQuery.isFetching}
            />
          )}

          {programsQuery.hasNextPage && (
            <div className={styles.pagination}>
              <Button
                variant="outline"
                size="md"
                onClick={() => void programsQuery.fetchNextPage()}
                disabled={programsQuery.isFetchingNextPage}
              >
                {programsQuery.isFetchingNextPage ? "Loading…" : "Load more programs"}
              </Button>
            </div>
          )}
        </div>

        {assignMutation.isError && (
          <ErrorState error={assignMutation.error} title="Couldn't assign mentor to program" />
        )}

        {applicationsQuery.isError && applicationsQuery.data && (
          <ErrorState
            error={applicationsQuery.error}
            title="Couldn't refresh mentor application"
            onRetry={() => void applicationsQuery.refetch()}
            retrying={applicationsQuery.isFetching}
          />
        )}

        <footer className={review.footer}>
          <div className={`${review.actions} ${styles.actions}`}>
            <Link href="/user-management#mentors" className={styles.later}>
              Cancel
            </Link>
            <button
              type="button"
              className={styles.assignButton}
              disabled={!selectedProgramId || programsQuery.isPending || assignMutation.isPending}
              onClick={submitAssignment}
            >
              {assignMutation.isPending ? "Assigning…" : "Assign to program"}
            </button>
          </div>
        </footer>
      </section>

      {showSuccess && (
        <SuccessDialog
          title="Mentor assigned to program successfully!"
          onClose={() => {
            setShowSuccess(false);
            router.push("/user-management#mentors");
          }}
        />
      )}
    </div>
  );
}
