"use client";

import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { AwardIcon, BriefcaseIcon, ClockIcon, SearchIcon, StarIcon, TrophyIcon } from "@/components/icons";
import { ErrorState, LoadingState, describeError } from "@/components/ui/States";
import { setMentorPrograms, useMentor, useProgramOptions, useUserMutation, type MentorDetail, type MentorRole } from "../api";
import { Check, RoleDefinitions } from "./AssignParts";
import { applicantInitials } from "../data/mentorApplications";
import review from "./MentorReview.module.css";
import styles from "./MentorAssign.module.css";

const ROLES: MentorRole[] = ["Instructor", "Program Advisor"];

/** Program id → the roles chosen for it (possibly none yet). */
type Selection = Record<string, MentorRole[]>;

/**
 * Assign an approved mentor to programs, as Instructor and/or Program Advisor
 * (PUT /mentors/admin/:id/programs). The page starts from the mentor's current
 * programs and saves the whole list, so unticking a program unassigns it.
 */
export default function MentorAssign({ mentorId }: { mentorId: string }) {
  const mentor = useMentor(mentorId);

  if (mentor.isPending) return <LoadingState variant="block" className="m-8" />;
  if (mentor.isError) {
    return <ErrorState className="m-8" title="Couldn't load this mentor" error={mentor.error} onRetry={() => mentor.refetch()} retrying={mentor.isFetching} />;
  }
  if (mentor.data.applicationStatus !== "Approved") {
    return (
      <div className="m-8 rounded-lg bg-white p-8 text-center text-sm text-slate-600">
        Only approved mentors can be assigned to programs.{" "}
        <Link href={`/user-management/mentors/review/${mentorId}`} className="text-primary underline">
          See the application
        </Link>
      </div>
    );
  }
  return <AssignForm mentor={mentor.data} />;
}

function AssignForm({ mentor: m }: { mentor: MentorDetail }) {
  const router = useRouter();
  const programs = useProgramOptions();
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState<Selection>(() => Object.fromEntries(m.programs.map((p) => [p.programId, p.roles])));
  const [error, setError] = useState<string | null>(null);
  const save = useUserMutation(setMentorPrograms);

  // Programs the mentor already has stay listed even if the program list leaves them out.
  const all = [
    ...(programs.data ?? []),
    ...m.programs.filter((p) => !programs.data?.some((o) => o.id === p.programId)).map((p) => ({ id: p.programId, title: p.title, school: null })),
  ];
  const q = query.trim().toLowerCase();
  const shown = all.filter((p) => !q || `${p.title} ${p.school ?? ""}`.toLowerCase().includes(q));
  const chosen = all.filter((p) => selection[p.id]);
  const missingRole = chosen.filter((p) => selection[p.id].length === 0);
  const removed = m.programs.filter((p) => !selection[p.programId]);
  const unchanged =
    removed.length === 0 &&
    chosen.length === m.programs.length &&
    chosen.every((p) => {
      const before = m.programs.find((x) => x.programId === p.id)?.roles ?? [];
      return before.length === selection[p.id].length && before.every((r) => selection[p.id].includes(r));
    });

  const toggleProgram = (id: string) =>
    // A newly ticked program starts as Instructor, the usual role.
    setSelection(({ [id]: current, ...rest }) => (current ? rest : { ...rest, [id]: ["Instructor"] }));
  const toggleRole = (id: string, role: MentorRole) =>
    setSelection((s) => ({ ...s, [id]: s[id]?.includes(role) ? s[id].filter((r) => r !== role) : [...(s[id] ?? []), role] }));

  return (
    <div className={review.page}>
      <PageHeader title="Mentor Details" backHref={`/user-management/mentors/${m.id}`} backLabel="Back to the mentor" />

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
                  <ClockIcon size={12} className="text-gray-600" strokeWidth={2} />
                  Approved {m.reviewedAt.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                </span>
              )}
            </div>
          </div>
        </header>

        <dl className={styles.stats}>
          <div className={styles.stat}>
            <dt>Experience</dt>
            <dd className={styles.statWide}>
              <AwardIcon size={16} className="text-accent" strokeWidth={1.33} />
              <span>{m.experience == null ? "—" : `${m.experience} ${m.experience === 1 ? "year" : "years"}`}</span>
            </dd>
          </div>
          <div className={styles.stat}>
            <dt>System Rating</dt>
            <dd>
              <StarIcon />
              <span className={styles.score}>{m.systemRating ?? "—"}</span>
            </dd>
          </div>
          <div className={styles.stat}>
            <dt>Admin Rating</dt>
            <dd>
              <TrophyIcon />
              <span className={styles.score}>{m.adminRating ?? "—"}</span>
            </dd>
          </div>
        </dl>

        {m.expertise.length > 0 && (
          <dl className={review.details}>
            <div className={review.detail}>
              <dt>Expertise</dt>
              <dd>
                <BriefcaseIcon size={16} className="text-accent" strokeWidth={1.33} />
                <ul className={review.chips}>
                  {m.expertise.map((e) => (
                    <li key={e.skill} className={review.chip}>
                      {e.skill}
                      {!!e.years && ` -${e.years} ${e.years === 1 ? "Year" : "Years"}`}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>
        )}

        <div className={styles.assign}>
          <RoleDefinitions />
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
                const roles = selection[p.id];
                return (
                  <li key={p.id} className={`${styles.program} ${roles ? styles.programOn : ""}`}>
                    <label className={styles.programHead}>
                      <Check checked={Boolean(roles)} onChange={() => toggleProgram(p.id)} label={`Assign to ${p.title}`} />
                      <span className={styles.programText}>
                        <span className={styles.programTitle}>{p.title}</span>
                        {p.school && <span className={styles.programTrack}>{p.school}</span>}
                      </span>
                    </label>
                    {roles && (
                      <div className={styles.roleChoices} role="group" aria-label={`Role in ${p.title}`}>
                        {ROLES.map((r) => (
                          <label key={r} className={styles.roleChoice}>
                            <Check checked={roles.includes(r)} onChange={() => toggleRole(p.id, r)} label={r} />
                            <span>{r}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
              {shown.length === 0 && <li className={styles.noMatch}>{q ? <>No programs match “{query}”.</> : "No programs yet."}</li>}
            </ul>
          )}

          <div className={styles.summary} aria-live="polite">
            <h3 className={styles.summaryTitle}>Selected Assignments:</h3>
            <ul className={styles.summaryList}>
              {chosen.map((p) => (
                <li key={p.id}>
                  • {p.title}
                  {selection[p.id].length > 0 ? (
                    <> — {selection[p.id].join(" & ")}</>
                  ) : (
                    <span className={styles.summaryMissing}> — choose a role</span>
                  )}
                </li>
              ))}
              {chosen.length === 0 && <li className={styles.summaryEmpty}>No programs selected.</li>}
              {removed.map((p) => (
                <li key={p.programId} className={styles.summaryMissing}>
                  • {p.title} — will be unassigned
                </li>
              ))}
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
            <Link href={`/user-management/mentors/${m.id}`} className={styles.later}>
              {m.programs.length ? "Cancel" : "I will do this later"}
            </Link>
            <button
              type="button"
              className={styles.assignButton}
              disabled={unchanged || missingRole.length > 0 || save.isPending}
              title={missingRole.length ? "Choose a role for every program" : unchanged ? "Nothing has changed" : undefined}
              onClick={async () => {
                setError(null);
                try {
                  await save.mutateAsync({ mentorId: m.id, programs: chosen.map((p) => ({ programId: p.id, roles: selection[p.id] })) });
                  toast.success(chosen.length ? `${m.name}'s programs were saved.` : `${m.name} was unassigned from every program.`);
                  router.push(`/user-management/mentors/${m.id}`);
                } catch (err) {
                  setError(describeError(err).message);
                }
              }}
            >
              {save.isPending ? "Saving…" : m.programs.length ? "Save" : "Assign"}
            </button>
          </div>
        </footer>
      </section>

    </div>
  );
}
