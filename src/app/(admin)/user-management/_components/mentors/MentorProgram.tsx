"use client";

import { BackLink } from "@/components/ui/PageHeader";
import Link from "next/link";
import { useState } from "react";
import { ActivityIcon, AwardIcon, CalendarIcon, ClockIcon, FileTextIcon, MessageSquareIcon, VideoIcon } from "@/components/icons";
import { ErrorState, LoadingState, QueryState } from "@/components/ui/States";
import { useMentor, useMentorProgram, type MentorActivity, type MentorDetail, type MentorProgram as Program, type MentorProgramDetail } from "../api";
import { formatDate, formatTime } from "../data/students";
import MentorHero from "./MentorHero";
import MentorPerformance, { minutes } from "./MentorPerformance";
import base from "../students/ProgramDetail.module.css";
import styles from "./MentorProgram.module.css";

const TABS = ["overview", "performance"] as const;
type Tab = (typeof TABS)[number];

const ACTIVITY_ICON: Record<MentorActivity["kind"], React.ReactNode> = {
  session: <VideoIcon size={16} className="text-green-600" />,
  feedback: <FileTextIcon size={16} className="text-purple-600" />,
};

function Overview({ mentor, program, detail }: { mentor: MentorDetail; program: Program; detail: MentorProgramDetail }) {
  return (
    <div className={`${base.overview} ${styles.overview}`}>
      <div className={base.activity}>
        <h2 className={base.heading}>Recent Activity</h2>
        {detail.activity.length > 0 ? (
          <ul className={base.activityList}>
            {detail.activity.map((a) => (
              <li key={a.id} className={base.activityItem}>
                <span className={base.activityIcon}>{ACTIVITY_ICON[a.kind]}</span>
                <div className={base.activityBody}>
                  <p className={base.activityTitle}>{a.title}</p>
                  {a.at && (
                    <p className={base.activityMeta}>
                      <CalendarIcon size={14} className="text-gray-600" strokeWidth={1.67} />
                      <time dateTime={a.at.toISOString()}>{formatDate(a.at)}</time>
                      <ClockIcon size={14} className="text-gray-600" strokeWidth={1.67} />
                      <span>{formatTime(a.at)}</span>
                    </p>
                  )}
                </div>
                {a.status && <span className={base.status}>{a.status}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className={base.noActivity}>No sessions or feedback in this program yet.</p>
        )}
      </div>

      <aside className={base.side}>
        {mentor.expertise.length > 0 && (
          <div className={styles.expertise}>
            <h3 className={base.infoTitle}>
              <AwardIcon size={18} className="text-blue-600" strokeWidth={1.5} />
              <span>Expertise</span>
            </h3>
            <ul className={styles.chips}>
              {mentor.expertise.map((e) => (
                <li key={e.skill} className={styles.chip}>
                  {e.skill}
                  {!!e.years && ` - ${e.years} ${e.years === 1 ? "year" : "years"}`}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className={`${base.info} ${base.infoFunding}`}>
          <h3 className={base.infoTitle}>
            <ClockIcon size={18} className="text-purple-600" strokeWidth={1.5} />
            <span>Avg Session</span>
          </h3>
          <p className={base.infoText}>{minutes(detail.avgDurationMinutes)}</p>
        </div>

        <div className={`${base.info} ${base.infoLaptop}`}>
          <h3 className={base.infoTitle}>
            <MessageSquareIcon size={18} className="text-green-600" strokeWidth={1.5} />
            <span>Response Time</span>
          </h3>
          <p className={base.infoText}>{minutes(detail.avgResponseMinutes)}</p>
        </div>

        <div className={`${base.info} ${base.infoActive}`}>
          <h3 className={base.infoTitle}>
            <ActivityIcon size={18} className="text-gray-600" strokeWidth={1.5} />
            <span>Role</span>
          </h3>
          <p className={base.infoText}>
            {program.roles.join(" & ") || "—"}
            {program.assignedAt && ` · since ${formatDate(program.assignedAt)}`}
          </p>
        </div>
      </aside>
    </div>
  );
}

function ProgramPage({ mentor, programId }: { mentor: MentorDetail; programId: string }) {
  const [tab, setTab] = useState<Tab>("overview");
  const detail = useMentorProgram(mentor.id, programId);
  const program = mentor.programs.find((p) => p.programId === programId);

  return (
    <div className={base.page}>
      <div className={base.backRow}>
        <BackLink href={`/user-management/mentors/${mentor.id}`} />
      </div>

      <MentorHero mentor={mentor} subtitle={program?.title} />

      {!program ? (
        <p className="rounded-lg bg-white p-8 text-center text-sm text-slate-600">
          {mentor.name} isn&apos;t assigned to this program.{" "}
          <Link href={`/user-management/mentors/${mentor.id}`} className="text-primary underline">
            See their programs
          </Link>
        </p>
      ) : (
        <section className={base.card} aria-label={`${program.title} (${program.roles.join(" & ")})`}>
          <div className={base.tabs} role="tablist" aria-label="Mentor program details">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                id={`tab-${t}`}
                aria-selected={tab === t}
                aria-controls={`panel-${t}`}
                className={`${base.tab} ${base[`tab_${t}`]}`}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>

          <QueryState query={detail} errorTitle="Couldn't load this program's activity" loading={<LoadingState variant="block" />}>
            {(d) => (
              <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {tab === "overview" ? <Overview mentor={mentor} program={program} detail={d} /> : <MentorPerformance mentorId={mentor.id} detail={d} />}
              </div>
            )}
          </QueryState>
        </section>
      )}
    </div>
  );
}

/** A mentor's work in one program (`GET /mentors/admin/:id/programs/:programId`). */
export default function MentorProgram({ mentorId, programId }: { mentorId: string; programId: string }) {
  const mentor = useMentor(mentorId);
  if (mentor.isPending) return <LoadingState variant="block" className="m-8" />;
  if (mentor.isError) {
    return <ErrorState className="m-8" title="Couldn't load this mentor" error={mentor.error} onRetry={() => mentor.refetch()} retrying={mentor.isFetching} />;
  }
  return <ProgramPage mentor={mentor.data} programId={programId} />;
}
