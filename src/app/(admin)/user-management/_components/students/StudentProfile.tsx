"use client";

import { BackLink } from "@/components/ui/PageHeader";
import Link from "next/link";
import { LoadingState, QueryState } from "@/components/ui/States";
import StudentHero from "./StudentHero";
import { humanize, useStudent, type EnrollmentSummary } from "../api";
import { formatDate } from "../data/students";
import styles from "./StudentProfile.module.css";

export default function StudentProfile({ studentId }: { studentId: string }) {
  const student = useStudent(studentId);
  const programHref = (enrollmentId: string) => `/user-management/${studentId}/${enrollmentId}`;

  return (
    <div className={styles.page}>
      <div className={styles.backRow}>
        <BackLink href="/user-management" />
      </div>

      <QueryState query={student} errorTitle="Couldn't load this student" loading={<LoadingState variant="block" label="Loading student…" />}>
        {(s) => {
          // The first current program is highlighted, as in the design.
          const featured = s.current[0]?.enrollmentId;
          const done = (p: EnrollmentSummary, label: string, pill: string) => (
            <Link key={p.enrollmentId} href={programHref(p.enrollmentId)} className={`${styles.program} ${styles.programDone}`}>
              <span className={styles.programHead}>
                <span className={styles.programTitle}>{p.title}</span>
                <span className={`${styles.pill} ${pill}`}>{label}</span>
              </span>
              <span className={styles.metric}>
                Score:<strong>{p.finalScore != null ? `${p.finalScore}%` : "—"}</strong>
              </span>
              {p.completedAt && <span className={styles.completedOn}>Completed: {formatDate(p.completedAt)}</span>}
            </Link>
          );

          return (
            <>
              <StudentHero student={s} />

              <section className={styles.card} aria-labelledby="enrollments-title">
                <h2 id="enrollments-title" className={styles.cardTitle}>
                  Program Enrollments
                </h2>

                <div className={`${styles.group} ${styles.groupCurrent}`}>
                  <h3 className={styles.groupTitle}>Current Programs ({s.current.length})</h3>
                  {s.current.length > 0 ? (
                    <div className={styles.programs}>
                      {s.current.map((p) => (
                        <Link
                          key={p.enrollmentId}
                          href={programHref(p.enrollmentId)}
                          className={`${styles.program} ${featured === p.enrollmentId ? styles.programSelected : ""}`}
                        >
                          <span className={styles.programHead}>
                            <span className={styles.programTitle}>{p.title}</span>
                            <span className={`${styles.pill} ${styles.pillActive}`}>{humanize(p.status)}</span>
                          </span>
                          <span className={styles.metric}>
                            Progress:<strong>{p.progress}%</strong>
                          </span>
                          <span
                            className={styles.track}
                            role="progressbar"
                            aria-valuenow={p.progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`${p.title} progress`}
                          >
                            <span className={styles.fill} style={{ width: `${p.progress}%` }} />
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className={styles.none}>No current programs.</p>
                  )}
                </div>

                <div className={styles.group}>
                  <h3 className={styles.groupTitle}>Completed Programs ({s.completed.length})</h3>
                  {s.completed.length > 0 ? (
                    <div className={`${styles.programs} ${styles.completed}`}>
                      {s.completed.map((p) => done(p, "Completed", styles.pillDone))}
                    </div>
                  ) : (
                    <p className={styles.none}>No completed programs yet.</p>
                  )}
                </div>

                {/* Not in the design: enrollments that ended without completing (withdrawn, cancelled…). */}
                {s.closed.length > 0 && (
                  <div className={styles.group}>
                    <h3 className={styles.groupTitle}>Closed Programs ({s.closed.length})</h3>
                    <div className={`${styles.programs} ${styles.completed}`}>
                      {s.closed.map((p) => done(p, humanize(p.status), styles.pillClosed))}
                    </div>
                  </div>
                )}
              </section>
            </>
          );
        }}
      </QueryState>
    </div>
  );
}
