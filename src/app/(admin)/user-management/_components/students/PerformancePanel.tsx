"use client";

import { AwardIcon, BookOpenIcon, CircleCheckIcon, FileTextIcon, TrendingUpIcon } from "@/components/icons";
import { LoadingState, QueryState } from "@/components/ui/States";
import { humanize, usePerformance, type Performance } from "../api";
import { formatDate } from "../data/students";
import styles from "./PerformancePanel.module.css";

/**
 * Built from `…/enrollments/:id/performance`. The design's per-assignment
 * breakdown is left out: the API returns assessment counts, not scores per
 * assignment. "Overall Performance" shows the quiz (MCQ) score instead.
 */

type Tone = "blue" | "purple" | "green";

const TONE_COLOR: Record<Tone, string> = { blue: "var(--color-blue-600)", purple: "var(--color-purple-600)", green: "var(--color-green-600)" };

const percent = (n: number | null) => (n == null ? "—" : `${Math.round(n)}%`);

function Bar({ value, color, track = "var(--color-white)", height = 8 }: { value: number; color: string; track?: string; height?: number }) {
  return (
    <span className={styles.bar} style={{ background: track, height }}>
      <span style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
    </span>
  );
}

function StatCard({
  title,
  icon,
  value,
  caption,
  fill,
  color,
  className,
}: {
  title: string;
  icon: React.ReactNode;
  value: string;
  caption: string;
  fill: number;
  color: string;
  className: string;
}) {
  return (
    <div className={`${styles.stat} ${className}`}>
      <div className={styles.statHead}>
        <h4 className={styles.statTitle}>{title}</h4>
        {icon}
      </div>
      <p className={styles.statValue}>{value}</p>
      <p className={styles.statCaption}>{caption}</p>
      <Bar value={fill} color={color} />
    </div>
  );
}

function MiniProjects({ items, average }: { items: Performance["miniProjects"]; average: number | null }) {
  return (
    <section className={styles.breakdown}>
      <h3 className={styles.breakdownHead}>
        <BookOpenIcon size={20} className="text-purple-600" strokeWidth={1.67} />
        <span>Mini Projects Breakdown</span>
      </h3>
      <div className={styles.breakdownBody}>
        {items.length === 0 ? (
          <p className={styles.itemDate}>No mini projects submitted yet.</p>
        ) : (
          <ul className={styles.items}>
            {items.map((item) => {
              const color = TONE_COLOR[(item.score ?? 0) >= 90 ? "green" : "purple"];
              return (
                <li key={item.id} className={styles.item}>
                  <div className={styles.itemText}>
                    <p className={styles.itemTitle}>{item.title}</p>
                    <p className={styles.itemDate}>
                      {item.submittedAt ? `Submitted: ${formatDate(item.submittedAt)}` : humanize(item.status)}
                      {item.score == null && item.submittedAt && ` · ${humanize(item.status)}`}
                    </p>
                  </div>
                  <div className={styles.itemScore}>
                    <span className={styles.score} style={{ color, textAlign: "left" }}>
                      {percent(item.score)}
                    </span>
                    <Bar value={item.score ?? 0} color={color} track="var(--color-gray-200)" />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <div className={styles.average}>
          <span className={styles.averageLabel}>Average Score</span>
          <span className={styles.averageValue} style={{ color: TONE_COLOR.purple }}>
            {percent(average)}
          </span>
        </div>
      </div>
    </section>
  );
}

function PerformanceView({ perf }: { perf: Performance }) {
  const { assessments, quiz, finalProject, modules } = perf;
  const scored = perf.miniProjects.filter((p) => p.score != null);
  const miniAverage = scored.length ? scored.reduce((sum, p) => sum + (p.score ?? 0), 0) / scored.length : null;
  const finalCaption = finalProject.score != null ? "Graded" : finalProject.status ? humanize(finalProject.status) : "Not submitted";

  return (
    <div className={styles.panel}>
      <section className={styles.progress} aria-label="Overall program progress">
        <div className={styles.progressHead}>
          <div>
            <h3 className={styles.progressTitle}>Overall Program Progress</h3>
            <p className={styles.progressCohort}>
              {modules.done} of {modules.total} modules completed
            </p>
          </div>
          <TrendingUpIcon size={32} className="text-slate-900" strokeWidth={2} />
        </div>
        <p className={styles.progressValue}>
          <span className={styles.progressPercent}>{perf.progress}%</span>
          <span className={styles.progressLabel}>Complete</span>
        </p>
        <Bar value={perf.progress} color="var(--color-success)" height={12} />
      </section>

      <div className={styles.stats}>
        <StatCard
          className={styles.statBlue}
          title="Assessments"
          icon={<FileTextIcon size={24} className="text-blue-600" />}
          value={`${assessments.done}/${assessments.total}`}
          caption="Completed"
          fill={assessments.total ? (assessments.done / assessments.total) * 100 : 0}
          color="var(--color-blue-600)"
        />
        <StatCard
          className={styles.statPurple}
          title="Mini Projects"
          icon={<BookOpenIcon size={24} className="text-purple-600" />}
          value={`${scored.length}/${perf.miniProjects.length}`}
          caption={`Graded · Avg: ${percent(miniAverage)}`}
          fill={perf.miniProjects.length ? (scored.length / perf.miniProjects.length) * 100 : 0}
          color="var(--color-purple-600)"
        />
        <StatCard
          className={styles.statGreen}
          title="Final Project"
          icon={<AwardIcon size={24} className="text-green-600" />}
          value={percent(finalProject.score)}
          caption={finalCaption}
          fill={finalProject.score ?? 0}
          color="var(--color-green-600)"
        />
        <StatCard
          className={styles.statOrange}
          title="Quiz Score"
          icon={<CircleCheckIcon size={24} className="text-orange-600" />}
          value={percent(quiz.percent)}
          caption={`${quiz.earned}/${quiz.possible} points · pass rate ${percent(quiz.passRate)}`}
          fill={quiz.percent ?? 0}
          color="var(--color-orange-600)"
        />
      </div>

      <div className={styles.breakdowns}>
        <MiniProjects items={perf.miniProjects} average={miniAverage} />

        <div className={styles.side}>
          <section className={styles.final} aria-label="Final project score">
            <div className={styles.finalHead}>
              <span className={styles.finalIcon}>
                <AwardIcon size={24} className="text-green-600" />
              </span>
              <div>
                <h3 className={styles.finalTitle}>Final Project Score</h3>
                <p className={styles.finalLabel}>
                  {finalProject.submittedAt ? `Submitted: ${formatDate(finalProject.submittedAt)}` : finalCaption}
                </p>
              </div>
            </div>
            <p className={styles.finalScore}>{percent(finalProject.score)}</p>
            <div className={styles.finalBar}>
              <Bar value={finalProject.score ?? 0} color="var(--color-green-600)" height={12} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function PerformancePanel({ studentId, enrollmentId }: { studentId: string; enrollmentId: string }) {
  const performance = usePerformance(studentId, enrollmentId);
  return (
    <QueryState query={performance} errorTitle="Couldn't load performance" loading={<LoadingState variant="block" />}>
      {(perf) => <PerformanceView perf={perf} />}
    </QueryState>
  );
}
