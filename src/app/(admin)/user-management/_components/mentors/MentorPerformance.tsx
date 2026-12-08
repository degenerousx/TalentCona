import Link from "next/link";
import { StarIcon } from "@/components/icons";
import type { MentorProgramDetail } from "../api";
import { formatDate } from "../data/students";
import styles from "./MentorPerformance.module.css";

/** 45 → "45 mins", 178 → "2 hrs 58 mins", null → "—". */
export function minutes(m: number | null) {
  if (m == null) return "—";
  const total = Math.round(m);
  if (total < 60) return `${total} ${total === 1 ? "min" : "mins"}`;
  const h = Math.floor(total / 60);
  const rest = total % 60;
  return `${h} ${h === 1 ? "hr" : "hrs"}${rest ? ` ${rest} ${rest === 1 ? "min" : "mins"}` : ""}`;
}

/** Sessions, durations, response time and rating in one program, and its mentees. */
export default function MentorPerformance({ detail: d }: { mentorId: string; detail: MentorProgramDetail }) {
  const stats = [
    { label: "Sessions Completed", value: String(d.sessionsCompleted), tone: styles.blue },
    { label: "Avg Duration", value: minutes(d.avgDurationMinutes), tone: styles.purple },
    { label: "Response Time", value: minutes(d.avgResponseMinutes), tone: styles.green },
  ];

  return (
    <div className={styles.panel}>
      <div className={styles.stats}>
        {stats.map((s) => (
          <div key={s.label} className={`${styles.stat} ${s.tone}`}>
            <p className={styles.label}>{s.label}</p>
            <p className={styles.value}>{s.value}</p>
          </div>
        ))}
        <div className={`${styles.stat} ${styles.yellow}`}>
          <p className={styles.label}>Satisfaction</p>
          {d.averageRating != null ? (
            <p className={styles.rating} aria-label={`${d.averageRating} out of 5`}>
              <StarIcon size={24} color="#F0B100" />
              <span>{Number.isInteger(d.averageRating) ? d.averageRating : d.averageRating.toFixed(1)}</span>
            </p>
          ) : (
            <p className={styles.value}>—</p>
          )}
        </div>
      </div>

      <h2 className={styles.heading}>Current Mentees</h2>

      <div className={styles.listWrap}>
        {d.mentees.length > 0 ? (
          <ul className={styles.list}>
            {d.mentees.map((m) => (
              <li key={m.id} className={styles.mentee}>
                <div className={styles.who}>
                  <span className={styles.avatar} aria-hidden="true">
                    {m.name.trim().charAt(0).toUpperCase()}
                  </span>
                  <div className={styles.text}>
                    <Link href={`/user-management/${m.id}`} className={`${styles.name} ${styles.nameLink}`}>
                      {m.name}
                    </Link>
                    <span className={styles.meta}>Progress: {m.progress}%</span>
                  </div>
                </div>
                <span className={styles.meta}>
                  Last session: {m.lastSessionAt ? <time dateTime={m.lastSessionAt.toISOString()}>{formatDate(m.lastSessionAt)}</time> : "none yet"}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.none}>No mentees in this program yet.</p>
        )}
      </div>
    </div>
  );
}
