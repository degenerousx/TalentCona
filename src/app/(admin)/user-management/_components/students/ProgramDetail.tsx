"use client";

import { BackLink } from "@/components/ui/PageHeader";
import { useState } from "react";
import { ActivityIcon, CalendarIcon, ClockIcon, DollarSignIcon, FileTextIcon, LaptopIcon, MessageSquareIcon, VideoIcon } from "@/components/icons";
import { LoadingState, QueryState, describeError } from "@/components/ui/States";
import CampaignPanel from "./CampaignPanel";
import EngagementPanel from "./EngagementPanel";
import PerformancePanel from "./PerformancePanel";
import StudentHero from "./StudentHero";
import { fetchMoreActivity, formatMoney, useEnrollment, useStudent, type ActivityItem, type Enrollment } from "../api";
import { formatDate, formatTime, initials } from "../data/students";
import styles from "./ProgramDetail.module.css";

/**
 * The design's Loan tab is left out: `/admin/loans` can't be filtered by
 * student and has no documented item shape yet.
 */
const TABS = ["overview", "performance", "engagement", "campaign"] as const;
type Tab = (typeof TABS)[number];

/** Icon by activity `action` (only MENTORSHIP_SESSION_COMPLETED seen so far). */
function activityIcon(action: string) {
  if (action.includes("SESSION")) return <VideoIcon size={16} className="text-green-600" />;
  if (action.includes("PAYMENT")) return <DollarSignIcon size={16} className="text-green-600" />;
  if (action.includes("SUBMI") || action.includes("PROJECT")) return <FileTextIcon size={16} className="text-blue-600" />;
  if (action.includes("MESSAGE")) return <MessageSquareIcon size={16} className="text-blue-600" />;
  return <ActivityIcon size={16} className="text-gray-600" />;
}

function PersonCard({ name, role, tone }: { name: string | null; role: string; tone: "mentor" | "advisor" }) {
  return (
    <div className={styles.person}>
      <div className={`${styles.photo} ${styles[tone]}`}>
        <span className={`${styles.photoEmpty} ${name ? styles.photoInitials : ""}`} aria-hidden="true">
          {name ? initials(name) : "?"}
        </span>
      </div>
      <p className={name ? styles.personName : `${styles.personName} ${styles.unassigned}`}>{name ?? "Unassigned"}</p>
      <span className={`${styles.role} ${styles[`${tone}Role`]}`}>{role}</span>
    </div>
  );
}

function Overview({ studentId, enrollment: e }: { studentId: string; enrollment: Enrollment }) {
  const [more, setMore] = useState<ActivityItem[]>([]);
  const [cursor, setCursor] = useState(e.nextActivityCursor);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const activity = [...e.activity, ...more];

  const loadMore = async () => {
    if (!cursor) return;
    setLoading(true);
    setError(null);
    try {
      const page = await fetchMoreActivity(studentId, e.enrollmentId, cursor);
      setMore((m) => [...m, ...page.items]);
      setCursor(page.next);
    } catch (err) {
      setError(describeError(err).message);
    } finally {
      setLoading(false);
    }
  };

  const payment = e.payment;
  const funding = payment ? [payment.method, payment.plan].filter(Boolean).join(" · ") : "No payment yet";

  return (
    <div className={styles.overview}>
      <div className={styles.activity}>
        <h2 className={styles.heading}>Recent Activity</h2>
        {activity.length === 0 ? (
          <p className={styles.noActivity}>No activity in this program yet.</p>
        ) : (
          <ul className={styles.activityList}>
            {activity.map((a) => (
              <li key={a.id} className={styles.activityItem}>
                <span className={styles.activityIcon}>{activityIcon(a.action)}</span>
                <div className={styles.activityBody}>
                  <p className={styles.activityTitle}>{a.label}</p>
                  <p className={styles.activityMeta}>
                    <CalendarIcon size={14} className="text-gray-600" strokeWidth={1.67} />
                    <time dateTime={a.at.toISOString()}>{formatDate(a.at)}</time>
                    <ClockIcon size={14} className="text-gray-600" strokeWidth={1.67} />
                    <span>{formatTime(a.at)}</span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
        {error && <p role="alert" className={styles.moreError}>{error}</p>}
        {cursor && (
          <button type="button" className={styles.more} onClick={loadMore} disabled={loading}>
            {loading ? "Loading…" : "Show more"}
          </button>
        )}
      </div>

      <aside className={styles.side}>
        <div className={styles.people}>
          <PersonCard name={e.mentor} role="Mentor" tone="mentor" />
          <PersonCard name={e.advisor} role="Program Advisor" tone="advisor" />
        </div>

        <div className={`${styles.info} ${styles.infoFunding}`}>
          <h3 className={styles.infoTitle}>
            <DollarSignIcon size={18} className="text-purple-600" />
            <span>Funding</span>
          </h3>
          <p className={styles.infoText}>
            {funding}
            {payment?.paid && <> ({formatMoney(payment.paid)} paid)</>}
          </p>
        </div>

        <div className={`${styles.info} ${styles.infoLaptop}`}>
          <h3 className={styles.infoTitle}>
            <LaptopIcon size={18} color="#00A63E" />
            <span>Laptop</span>
          </h3>
          <p className={styles.infoText}>{payment?.laptop ? "Included" : "Not included"}</p>
        </div>

        <div className={`${styles.info} ${styles.infoActive}`}>
          <h3 className={styles.infoTitle}>
            <ActivityIcon size={18} className="text-gray-600" strokeWidth={1.5} />
            <span>Last Active</span>
          </h3>
          <p className={styles.infoText}>{e.lastActiveAt ? `${formatDate(e.lastActiveAt)}, ${formatTime(e.lastActiveAt)}` : "No activity yet"}</p>
        </div>
      </aside>
    </div>
  );
}

export default function ProgramDetail({ studentId, enrollmentId }: { studentId: string; enrollmentId: string }) {
  const [tab, setTab] = useState<Tab>("overview");
  const student = useStudent(studentId);
  const enrollment = useEnrollment(studentId, enrollmentId);

  return (
    <div className={styles.page}>
      <div className={styles.backRow}>
        <BackLink href={`/user-management/${studentId}`} />
      </div>

      <QueryState query={student} errorTitle="Couldn't load this student" loading={<LoadingState variant="block" label="Loading student…" />}>
        {(s) => (
          <>
            <StudentHero student={s} subtitle={enrollment.data?.title} enrollmentId={enrollmentId} />

            <section className={styles.card} aria-label={`${enrollment.data?.title ?? "Program"} details`}>
              <div className={styles.tabs} role="tablist" aria-label="Program details">
                {TABS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="tab"
                    id={`tab-${t}`}
                    aria-selected={tab === t}
                    aria-controls={`panel-${t}`}
                    className={`${styles.tab} ${styles[`tab_${t}`]}`}
                    onClick={() => setTab(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* Only the open tab is rendered, so each tab loads its data when first opened. */}
              <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {tab === "overview" ? (
                  <QueryState query={enrollment} errorTitle="Couldn't load this program" loading={<LoadingState variant="block" />}>
                    {(e) => <Overview studentId={studentId} enrollment={e} />}
                  </QueryState>
                ) : tab === "performance" ? (
                  <PerformancePanel studentId={studentId} enrollmentId={enrollmentId} />
                ) : tab === "engagement" ? (
                  <EngagementPanel studentName={s.name} studentId={studentId} enrollmentId={enrollmentId} />
                ) : (
                  <CampaignPanel studentId={studentId} />
                )}
              </div>
            </section>
          </>
        )}
      </QueryState>
    </div>
  );
}
