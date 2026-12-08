"use client";

import { BackLink } from "@/components/ui/PageHeader";
import Link from "next/link";
import { StarIcon } from "@/components/icons";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { useMentor, type MentorDetail, type MentorProgram } from "../api";
import { formatDate } from "../data/students";
import AdminRating from "./AdminRating";
import MentorHero from "./MentorHero";
import styles from "./MentorProfile.module.css";

function AssignmentCard({ mentorId, p, featured }: { mentorId: string; p: MentorProgram; featured: boolean }) {
  return (
    <Link href={`/user-management/mentors/${mentorId}/${p.programId}`} className={`${styles.program} ${featured ? styles.programSelected : ""}`}>
      <span className={styles.programTitle}>{p.title}</span>
      <span className={styles.meta}>
        {p.assignedAt && (
          <span>
            Date Assigned: <strong>{formatDate(p.assignedAt)}</strong>
          </span>
        )}
        <span>
          Role: <strong>{p.roles.join(" & ") || "—"}</strong>
        </span>
        <span>
          Number of Mentees: <strong>{p.mentees}</strong>
        </span>
      </span>
    </Link>
  );
}

/** One labelled figure in the summary row. */
function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-[140px] flex-col gap-1">
      <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</dt>
      <dd className="flex items-center gap-1.5 text-base font-semibold text-slate-900">{children}</dd>
    </div>
  );
}

function Profile({ mentor: m }: { mentor: MentorDetail }) {
  return (
    <div className={styles.page}>
      <div className={styles.backRow}>
        <BackLink href="/user-management#mentors" />
      </div>

      <MentorHero mentor={m} />

      <section className={styles.card} aria-labelledby="mentor-summary">
        <h2 id="mentor-summary" className={styles.cardTitle}>
          Overview
        </h2>
        <dl className="flex flex-wrap gap-x-10 gap-y-5">
          <Figure label="Average Rating">
            <StarIcon />
            {m.averageRating != null ? (
              <>
                {m.averageRating.toFixed(1)}
                <span className="text-sm font-normal text-slate-500">
                  ({m.ratingCount} {m.ratingCount === 1 ? "rating" : "ratings"})
                </span>
              </>
            ) : (
              <span className="text-sm font-normal text-slate-500">No ratings yet</span>
            )}
          </Figure>
          <Figure label="Admin Rating">
            <AdminRating mentorId={m.id} value={m.adminRating} size={20} />
          </Figure>
          <Figure label="Mentees">
            {m.maxStudents != null ? `${m.students} of ${m.maxStudents}` : m.students}
            {m.capacity && <span className="text-sm font-normal text-slate-500">· {m.capacity}</span>}
          </Figure>
          <Figure label="Experience">{m.experience == null ? "—" : `${m.experience} ${m.experience === 1 ? "year" : "years"}`}</Figure>
        </dl>
        {m.expertise.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="Expertise">
            {m.expertise.map((e) => (
              <li key={e.skill} className="rounded-full bg-violet-50 px-3 py-1 text-xs text-violet-800">
                {e.skill}
                {!!e.years && ` - ${e.years} ${e.years === 1 ? "year" : "years"}`}
              </li>
            ))}
          </ul>
        )}
        <Link href={`/user-management/mentors/review/${m.id}`} className="w-fit text-sm text-primary underline">
          View application
        </Link>
      </section>

      <section className={styles.card} aria-labelledby="programs-assigned">
        <h2 id="programs-assigned" className={styles.cardTitle}>
          Programs Assigned
        </h2>

        <div className={`${styles.group} ${styles.groupCurrent}`}>
          <h3 className={styles.groupTitle}>Current Programs ({m.programs.length})</h3>
          {m.programs.length > 0 ? (
            <div className={styles.programs}>
              {m.programs.map((p, i) => (
                <AssignmentCard key={p.programId} mentorId={m.id} p={p} featured={i === 0} />
              ))}
            </div>
          ) : (
            <p className={styles.none}>
              No programs assigned yet.{" "}
              {m.applicationStatus === "Approved" && (
                <Link href={`/user-management/mentors/assign/${m.id}`} className="text-primary underline">
                  Assign programs
                </Link>
              )}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

/** A mentor's profile (`GET /mentors/admin/:id`): header, ratings and capacity, and their programs. */
export default function MentorProfile({ mentorId }: { mentorId: string }) {
  const mentor = useMentor(mentorId);
  if (mentor.isPending) return <LoadingState variant="block" className="m-8" />;
  if (mentor.isError) {
    return (
      <div className="m-8 flex flex-col gap-4">
        <ErrorState title="Couldn't load this mentor" error={mentor.error} onRetry={() => mentor.refetch()} retrying={mentor.isFetching} />
        <Link href="/user-management#mentors" className="text-sm text-primary underline">
          Back to mentors
        </Link>
      </div>
    );
  }
  return <Profile mentor={mentor.data} />;
}
