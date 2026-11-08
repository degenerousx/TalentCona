"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AwardIcon, BriefcaseIcon, ClockIcon, SearchIcon } from "@/components/icons";
import { ErrorState, LoadingState, describeError } from "@/components/ui/States";
import { assignMentor, useMentorApplications, useProgramOptions, useUserMutation, type MentorApplication } from "../api";
import { Check } from "./AssignParts";
import { applicantInitials } from "../data/mentorApplications";
import review from "./MentorReview.module.css";
import styles from "./MentorAssign.module.css";
import SuccessDialog from "../shared/SuccessDialog";

/**
 * Assign an approved mentor to programs (POST /mentorship/admin/programs/assign-mentor,
 * one call per program). The design's per-program role (Instructor / Program
 * Advisor) isn't in the API, so it isn't offered.
 */
export default function MentorAssign({ mentorUserId }: { mentorUserId: string }) {
  const applications = useMentorApplications();

  if (applications.isPending) return <LoadingState variant="block" className="m-8" />;
  if (applications.isError) {
    return <ErrorState className="m-8" title="Couldn't load this mentor" error={applications.error} onRetry={() => applications.refetch()} />;
  }
  const mentor = applications.data.find((a) => a.mentorUserId === mentorUserId && a.status === "Approved");
  if (!mentor) {
    return (
      <div className="m-8 rounded-lg bg-white p-8 text-center text-sm text-slate-600">
        Only approved mentors can be assigned to programs.{" "}
        <Link href="/user-management#mentors" className="text-brand underline">
          Back to mentors
        </Link>
      </div>
    );
  }
  return <AssignForm mentor={mentor} />;
}

function AssignForm({ mentor: m }: { mentor: MentorApplication }) {
  const router = useRouter();
  const programs = useProgramOptions();
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const assign = useUserMutation(assignMentor);

  const q = query.trim().toLowerCase();
  const shown = (programs.data ?? []).filter((p) => !q || `${p.title} ${p.school ?? ""}`.toLowerCase().includes(q));
  const toggle = (id: string) => setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));

  return (
    <div className={review.page}>
      <h1 className={review.title}>
        <Link href="/user-management#mentors" className={review.back} aria-label="Back to mentors">
          <svg width="19" height="17" viewBox="0 0 19 17" fill="none" aria-hidden="true">
            <path d="M8.5 1.6 1.6 8.5l6.9 6.9M1.6 8.5h15.8" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        Mentor Details
      </h1>

      <section className={review.card} aria-label={`Assign ${m.name}`}>
        <header className={review.head}>
          <div className={review.who}>
            <span className={review.avatar} aria-hidden="true">
              {applicantInitials(m.name)}
            </span>
            <div className={review.identity}>
              <h2 className={review.name}>{m.name}</h2>
              {m.email && (
                <a href={`mailto:${m.email}`} className={review.email}>
                  {m.email}
                </a>
              )}
              {m.reviewedAt && (
                <span className={review.submitted}>
                  <ClockIcon size={12} color="#455A64" strokeWidth={2} />
                  Approved {m.reviewedAt.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                </span>
              )}
            </div>
          </div>
        </header>

        <dl className={review.details}>
          {m.experience != null && (
            <div className={review.detail}>
              <dt>Experience</dt>
              <dd>
                <AwardIcon size={16} color="#722FFF" strokeWidth={1.33} />
                <span>
                  {m.experience} {m.experience === 1 ? "year" : "years"}
                </span>
              </dd>
            </div>
          )}
          {m.expertise.length > 0 && (
            <div className={review.detail}>
              <dt>Expertise</dt>
              <dd>
                <BriefcaseIcon size={16} color="#722FFF" strokeWidth={1.33} />
                <ul className={review.chips}>
                  {m.expertise.map((e) => (
                    <li key={e.skill} className={review.chip}>
                      {e.skill}
                      {e.years != null && ` -${e.years} ${e.years === 1 ? "Year" : "Years"}`}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
        </dl>

        <div className={styles.assign}>
          <label className={styles.search}>
            <span className={styles.searchIcon}>
              <SearchIcon size={20} />
            </span>
            <input type="search" placeholder="Search Programs..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search programs" />
          </label>

          {programs.isPending ? (
            <LoadingState variant="inline" label="Loading programs…" />
          ) : programs.isError ? (
            <ErrorState title="Couldn't load programs" error={programs.error} onRetry={() => programs.refetch()} />
          ) : (
            <ul className={styles.programs} aria-label="Programs">
              {shown.map((p) => {
                const on = chosen.includes(p.id);
                return (
                  <li key={p.id} className={`${styles.program} ${on ? styles.programOn : ""}`}>
                    <label className={styles.programHead}>
                      <Check checked={on} onChange={() => toggle(p.id)} label={`Assign to ${p.title}`} />
                      <span className={styles.programText}>
                        <span className={styles.programTitle}>{p.title}</span>
                        {p.school && <span className={styles.programTrack}>{p.school}</span>}
                      </span>
                    </label>
                  </li>
                );
              })}
              {shown.length === 0 && <li className={styles.noMatch}>{q ? <>No programs match “{query}”.</> : "No programs yet."}</li>}
            </ul>
          )}

          <div className={styles.summary} aria-live="polite">
            <h3 className={styles.summaryTitle}>Selected Assignments:</h3>
            <ul className={styles.summaryList}>
              {(programs.data ?? []).filter((p) => chosen.includes(p.id)).map((p) => (
                <li key={p.id}>• {p.title}</li>
              ))}
              {chosen.length === 0 && <li className={styles.summaryEmpty}>No programs selected yet.</li>}
            </ul>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-danger">
              {error}
            </p>
          )}
        </div>

        <footer className={review.footer}>
          <div className={`${review.actions} ${styles.actions}`}>
            <Link href="/user-management#mentors" className={styles.later}>
              I will do this later
            </Link>
            <button
              type="button"
              className={styles.assignButton}
              disabled={chosen.length === 0 || assign.isPending}
              title={chosen.length ? undefined : "Choose a program first"}
              onClick={async () => {
                setError(null);
                try {
                  await assign.mutateAsync({ mentorUserId: m.mentorUserId, programIds: chosen });
                  setDone(true);
                } catch (err) {
                  setError(describeError(err).message);
                }
              }}
            >
              {assign.isPending ? "Assigning…" : "Assign"}
            </button>
          </div>
        </footer>
      </section>

      {done && <SuccessDialog title="Mentor Assigned Successfully !" onClose={() => router.push("/user-management#mentors")} />}
    </div>
  );
}
