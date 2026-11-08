"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { AwardIcon, CircleXIcon, ClockIcon, SearchIcon, UserCheckIcon } from "@/components/icons";
import { Toaster } from "@/components/shadcn/sonner";
import { QueryState } from "@/components/ui/States";
import { humanize, useMentorApplications, type MentorApplication } from "../api";
import AvailabilityModal from "./AvailabilityModal";
import styles from "./MentorsPanel.module.css";

/**
 * Mentors tab, from the mentor applications API. The design's Assigned /
 * Unassigned tables need a mentor roster (mentees, ratings, programs) that the
 * backend doesn't have yet, so approved applications stand in for mentors.
 */

const reviewHref = (id: string) => `/user-management/mentors/review/${id}`;
const assignHref = (id: string) => `/user-management/mentors/assign/${id}`;

const shortDate = (d: Date | null) => (d ? d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—");

function Section({ title, tone, query, onQuery, children }: { title: string; tone: "pending" | "assigned" | "unassigned"; query: string; onQuery: (q: string) => void; children: ReactNode }) {
  return (
    <section className={styles.section} aria-label={title}>
      <h2 className={`${styles.sectionHeader} ${styles[tone]}`}>{title}</h2>
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <span className={styles.searchIcon}>
            <SearchIcon />
          </span>
          <input type="search" placeholder="Search mentors..." value={query} onChange={(e) => onQuery(e.target.value)} aria-label={`Search ${title.toLowerCase()}`} />
        </label>
      </div>
      <div className={styles.tableWrap}>{children}</div>
    </section>
  );
}

const matches = (q: string, a: MentorApplication) => {
  const s = q.trim().toLowerCase();
  return !s || [a.name, a.email, ...a.expertise.map((e) => e.skill)].some((v) => v.toLowerCase().includes(s));
};

function Tags({ items }: { items: string[] }) {
  return items.length ? (
    <span className={styles.tags}>
      {items.map((t) => (
        <span key={t} className={styles.tag}>
          {t}
        </span>
      ))}
    </span>
  ) : (
    <span className={styles.small}>—</span>
  );
}

function Name({ a }: { a: MentorApplication }) {
  return (
    <>
      <Link href={reviewHref(a.mentorUserId)} className={`${styles.name} ${styles.nameLink}`}>
        {a.name}
      </Link>
      {a.email && <span className="block text-xs text-slate-500">{a.email}</span>}
    </>
  );
}

const years = (n: number | null) => (n == null ? "—" : `${n} ${n === 1 ? "year" : "years"}`);

function EmptyRow({ cols, text }: { cols: number; text: string }) {
  return (
    <tr>
      <td colSpan={cols} className={styles.empty}>
        {text}
      </td>
    </tr>
  );
}

export default function MentorsPanel() {
  const applications = useMentorApplications();
  const [pendingQ, setPendingQ] = useState("");
  const [approvedQ, setApprovedQ] = useState("");
  const [otherQ, setOtherQ] = useState("");
  const [availabilityFor, setAvailabilityFor] = useState<MentorApplication | null>(null);

  return (
    <div className={styles.panel}>
      <QueryState query={applications} errorTitle="Couldn't load mentor applications">
        {(all) => {
          const pending = all.filter((a) => a.status === "Submitted");
          const approved = all.filter((a) => a.status === "Approved");
          const other = all.filter((a) => a.status === "ChangesRequested" || a.status === "Rejected");
          const stats = [
            { label: "Pending Review", value: pending.length, color: "#FB8C00", Icon: ClockIcon },
            { label: "Approved Mentors", value: approved.length, color: "#722FFF", Icon: UserCheckIcon },
            { label: "Changes Requested", value: all.filter((a) => a.status === "ChangesRequested").length, color: "#2196F3", Icon: AwardIcon },
            { label: "Rejected", value: all.filter((a) => a.status === "Rejected").length, color: "#F44336", Icon: CircleXIcon },
          ];
          const shownPending = pending.filter((a) => matches(pendingQ, a));
          const shownApproved = approved.filter((a) => matches(approvedQ, a));
          const shownOther = other.filter((a) => matches(otherQ, a));

          return (
            <>
              <div className={styles.stats}>
                {stats.map(({ label, value, color, Icon }) => (
                  <div key={label} className={styles.stat}>
                    <div>
                      <p className={styles.statLabel}>{label}</p>
                      <p className={styles.statValue} style={{ color }}>
                        {value}
                      </p>
                    </div>
                    <Icon size={32} color={color} strokeWidth={2} />
                  </div>
                ))}
              </div>

              <div className={styles.sections}>
                <Section title="Pending Reviews" tone="pending" query={pendingQ} onQuery={setPendingQ}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Mentor</th>
                        <th>Expertise</th>
                        <th>Total Experience</th>
                        <th>Submitted</th>
                        <th className={styles.thActions}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shownPending.map((a) => (
                        <tr key={a.id}>
                          <td><Name a={a} /></td>
                          <td><Tags items={a.expertise.map((e) => e.skill)} /></td>
                          <td><span className={styles.small}>{years(a.experience)}</span></td>
                          <td><span className={styles.small}>{shortDate(a.submittedAt)}</span></td>
                          <td className={styles.tdAction}>
                            <Link href={reviewHref(a.mentorUserId)} className={styles.greenButton}>
                              Review
                            </Link>
                          </td>
                        </tr>
                      ))}
                      {shownPending.length === 0 && <EmptyRow cols={5} text={pendingQ ? "No pending applications match." : "No mentors are waiting for review."} />}
                    </tbody>
                  </table>
                </Section>

                <Section title="Approved Mentors" tone="assigned" query={approvedQ} onQuery={setApprovedQ}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Mentor</th>
                        <th>Expertise</th>
                        <th>Total Experience</th>
                        <th>Capacity</th>
                        <th className={styles.thActions}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shownApproved.map((a) => (
                        <tr key={a.id}>
                          <td><Name a={a} /></td>
                          <td><Tags items={a.expertise.map((e) => e.skill)} /></td>
                          <td><span className={styles.small}>{years(a.experience)}</span></td>
                          <td>
                            <span className={styles.small}>
                              {a.availability ? `${a.availability.currentStudents}/${a.availability.maxStudents ?? "—"}` : "Not set"}
                            </span>
                          </td>
                          <td>
                            <div className="flex flex-wrap items-center gap-2">
                              <Link href={assignHref(a.mentorUserId)} className={styles.greenButton}>
                                Assign
                              </Link>
                              <button type="button" className={styles.manage} onClick={() => setAvailabilityFor(a)}>
                                Availability
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {shownApproved.length === 0 && <EmptyRow cols={5} text={approvedQ ? "No approved mentors match." : "No approved mentors yet."} />}
                    </tbody>
                  </table>
                </Section>

                <Section title="Sent Back & Rejected" tone="unassigned" query={otherQ} onQuery={setOtherQ}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Mentor</th>
                        <th>Status</th>
                        <th>Feedback</th>
                        <th>Reviewed</th>
                        <th className={styles.thActions}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shownOther.map((a) => (
                        <tr key={a.id}>
                          <td><Name a={a} /></td>
                          <td>
                            <span className={styles.tag}>{a.status === "ChangesRequested" ? "Changes requested" : humanize(a.status)}</span>
                          </td>
                          <td><span className={`${styles.small} line-clamp-2`}>{a.rejectionReason || "—"}</span></td>
                          <td><span className={styles.small}>{shortDate(a.reviewedAt)}</span></td>
                          <td>
                            <Link href={reviewHref(a.mentorUserId)} className={styles.manage}>
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                      {shownOther.length === 0 && <EmptyRow cols={5} text={otherQ ? "No applications match." : "None yet."} />}
                    </tbody>
                  </table>
                </Section>
              </div>
            </>
          );
        }}
      </QueryState>

      {availabilityFor && (
        <AvailabilityModal
          mentorUserId={availabilityFor.mentorUserId}
          name={availabilityFor.name}
          current={availabilityFor.availability}
          onClose={() => setAvailabilityFor(null)}
          onSaved={() => {
            toast.success(`${availabilityFor.name}'s availability was saved`);
            setAvailabilityFor(null);
          }}
        />
      )}
      <Toaster />
    </div>
  );
}
