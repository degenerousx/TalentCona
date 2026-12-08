"use client";

import Link from "next/link";
import { useCallback, useState, type ReactNode } from "react";
import { AwardIcon, ClockIcon, FunnelIcon, GraduationCapIcon, SearchIcon, StarIcon, TrophyIcon, UserCheckIcon } from "@/components/icons";
import { QueryState } from "@/components/ui/States";
import {
  useAssignedMentors,
  useMentorSummary,
  useOtherApplications,
  usePendingMentors,
  useUnassignedMentors,
  type ApplicationStatus,
  type MentorCandidate,
} from "../api";
import {
  EMPTY_ASSIGNED_FILTERS,
  EMPTY_CANDIDATE_FILTERS,
  applyAssignedFilters,
  applyCandidateFilters,
  assignedFilterCount,
  candidateFilterCount,
  expertiseOptions,
  menteesOf,
  programOptions,
} from "../data/mentorFilters";
import { AssignedFilterPanel, CandidateFilterPanel } from "./MentorFilterPanel";
import styles from "./MentorsPanel.module.css";

/** Mentors tab: summary cards, then Pending Reviews, Assigned and Unassigned Mentors (`/mentors/admin`). */

const mentorHref = (id: string) => `/user-management/mentors/${id}`;
const reviewHref = (id: string) => `/user-management/mentors/review/${id}`;
const assignHref = (id: string) => `/user-management/mentors/assign/${id}`;

const CAPACITY_CLASS: Record<string, string> = {
  Available: styles.capAvailable,
  "Near Full": styles.capNear,
  Full: styles.capFull,
};

const OTHER_STATUS: Partial<Record<ApplicationStatus, string>> = {
  ChangesRequested: "Changes requested",
  Rejected: "Rejected",
  Draft: "Not submitted",
};

const shortDate = (d: Date | null) => (d ? d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—");
const years = (n: number | null) => (n == null ? "—" : `${n} ${n === 1 ? "year" : "years"}`);

const matches = (q: string, ...values: string[]) => {
  const s = q.trim().toLowerCase();
  return !s || values.some((v) => v.toLowerCase().includes(s));
};

function Rating({ value, admin = false }: { value: number | null; admin?: boolean }) {
  if (value == null) return <span className={styles.small}>—</span>;
  return (
    <span className={styles.rating} aria-label={`${admin ? "Admin" : "System"} rating ${value}`}>
      {admin ? <TrophyIcon /> : <StarIcon />}
      <span>{Number.isInteger(value) ? value : value.toFixed(1)}</span>
    </span>
  );
}

/** The first three skills and "+N"; the full list is in the tooltip. */
function Tags({ items }: { items: string[] }) {
  const extra = items.length - 3;
  return items.length ? (
    <span className={styles.tags} title={extra > 0 ? items.join(", ") : undefined}>
      {items.slice(0, 3).map((t) => (
        <span key={t} className={styles.tag}>
          {t}
        </span>
      ))}
      {extra > 0 && <span className={styles.tag}>+{extra}</span>}
    </span>
  ) : (
    <span className={styles.small}>—</span>
  );
}

function Name({ name, email, href }: { name: string; email: string; href: string }) {
  return (
    <>
      <Link href={href} className={`${styles.name} ${styles.nameLink}`}>
        {name}
      </Link>
      {email && <span className="block text-xs text-slate-500">{email}</span>}
    </>
  );
}

/** Opens the section's filter drawer; shows how many filters are active. */
function FiltersButton({ count, open, onOpen }: { count: number; open: boolean; onOpen: () => void }) {
  return (
    <button type="button" className={styles.filters} aria-haspopup="dialog" aria-expanded={open} onClick={onOpen}>
      <FunnelIcon />
      <span>Filters</span>
      {count > 0 && <span className={styles.filterCount}>{count}</span>}
    </button>
  );
}

function Section({
  title,
  tone,
  query,
  onQuery,
  filter,
  children,
}: {
  title: string;
  tone: "pending" | "assigned" | "unassigned";
  query: string;
  onQuery: (q: string) => void;
  filter?: ReactNode;
  children: ReactNode;
}) {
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
        {filter}
      </div>
      <div className={styles.tableWrap}>{children}</div>
    </section>
  );
}

function EmptyRow({ cols, text }: { cols: number; text: string }) {
  return (
    <tr>
      <td colSpan={cols} className={styles.empty}>
        {text}
      </td>
    </tr>
  );
}

function CandidateTable({ rows, admin, action, hrefFor, nameHref, empty }: {
  rows: MentorCandidate[];
  admin: boolean;
  action: string;
  hrefFor: (id: string) => string;
  nameHref: (id: string) => string;
  empty: string;
}) {
  return (
    <table className={`${styles.table} ${admin ? styles.unassignedTable : styles.pendingTable}`}>
      <thead>
        <tr>
          <th>Mentor</th>
          <th>Expertise</th>
          <th>Total Experience</th>
          <th>System Rating</th>
          {admin && <th>Admin Rating</th>}
          <th className={styles.thActions}>Actions</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((m) => (
          <tr key={m.id}>
            <td><Name name={m.name} email={m.email} href={nameHref(m.id)} /></td>
            <td><Tags items={m.expertise} /></td>
            <td><span className={styles.small}>{years(m.experience)}</span></td>
            <td><Rating value={m.systemRating} /></td>
            {admin && <td><Rating value={m.adminRating} admin /></td>}
            <td className={styles.tdAction}>
              <Link href={hrefFor(m.id)} className={styles.greenButton}>
                {action}
              </Link>
            </td>
          </tr>
        ))}
        {rows.length === 0 && <EmptyRow cols={admin ? 6 : 5} text={empty} />}
      </tbody>
    </table>
  );
}

function Stats() {
  const summary = useMentorSummary();
  const s = summary.data;
  const stats = [
    { label: "Pending Review", value: s?.pending, tone: "text-warning", Icon: ClockIcon },
    { label: "Total Mentors", value: s?.total, tone: "text-accent", Icon: UserCheckIcon },
    { label: "Instructors", value: s?.instructors, tone: "text-info", Icon: GraduationCapIcon },
    { label: "Program Advisors", value: s?.advisors, tone: "text-success", Icon: AwardIcon },
  ];
  return (
    <div className={styles.stats} aria-busy={summary.isPending}>
      {stats.map(({ label, value, tone, Icon }) => (
        <div key={label} className={styles.stat}>
          <div>
            <p className={styles.statLabel}>{label}</p>
            <p className={`${styles.statValue} ${tone}`}>
              {value ?? (summary.isError ? "—" : <span aria-label="Loading" className="inline-block h-7 w-10 animate-pulse rounded bg-gray-200 align-middle" />)}
            </p>
          </div>
          <Icon size={32} className={tone} strokeWidth={2} />
        </div>
      ))}
    </div>
  );
}

export default function MentorsPanel() {
  const pending = usePendingMentors();
  const assigned = useAssignedMentors();
  const unassigned = useUnassignedMentors();
  const other = useOtherApplications();

  const [pendingQ, setPendingQ] = useState("");
  const [pendingF, setPendingF] = useState(EMPTY_CANDIDATE_FILTERS);
  const [assignedQ, setAssignedQ] = useState("");
  const [assignedF, setAssignedF] = useState(EMPTY_ASSIGNED_FILTERS);
  const [unassignedQ, setUnassignedQ] = useState("");
  const [unassignedF, setUnassignedF] = useState(EMPTY_CANDIDATE_FILTERS);
  const [otherQ, setOtherQ] = useState("");
  const [drawer, setDrawer] = useState<"pending" | "assigned" | "unassigned" | null>(null);
  const closeDrawer = useCallback(() => setDrawer(null), []);

  return (
    <div className={styles.panel}>
      <Stats />

      <div className={styles.sections}>
        <Section
          title="Pending Reviews"
          tone="pending"
          query={pendingQ}
          onQuery={setPendingQ}
          filter={<FiltersButton count={candidateFilterCount(pendingF)} open={drawer === "pending"} onOpen={() => setDrawer("pending")} />}
        >
          <QueryState query={pending} errorTitle="Couldn't load pending applications">
            {(all) => (
              <CandidateTable
                rows={applyCandidateFilters(all, pendingF).filter((m) => matches(pendingQ, m.name, m.email, ...m.expertise))}
                admin={false}
                action="Review"
                hrefFor={reviewHref}
                nameHref={reviewHref}
                empty={pendingQ || candidateFilterCount(pendingF) ? "No pending applications match." : "No mentors are waiting for review."}
              />
            )}
          </QueryState>
        </Section>

        <Section
          title="Assigned Mentors"
          tone="assigned"
          query={assignedQ}
          onQuery={setAssignedQ}
          filter={<FiltersButton count={assignedFilterCount(assignedF)} open={drawer === "assigned"} onOpen={() => setDrawer("assigned")} />}
        >
          <QueryState query={assigned} errorTitle="Couldn't load assigned mentors">
            {(all) => {
              const rows = applyAssignedFilters(all, assignedF).filter((m) => matches(assignedQ, m.name, m.email, ...m.programs.map((p) => p.title)));
              return (
                <table className={`${styles.table} ${styles.assignedTable}`}>
                  <thead>
                    <tr>
                      <th>Mentor</th>
                      <th>Programs</th>
                      <th>Mentees</th>
                      <th>Average Rating</th>
                      <th>Capacity</th>
                      <th className={styles.thActions}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((m) => (
                      <tr key={m.id}>
                        <td><Name name={m.name} email={m.email} href={mentorHref(m.id)} /></td>
                        <td>
                          <span className={styles.programs} title={m.programs.length > 2 ? m.programs.map((p) => `${p.title} (${p.roles.join(" & ")})`).join("\n") : undefined}>
                            {m.programs.slice(0, 2).map((p) => (
                              <span key={p.programId} className="mb-1 block">
                                {p.title}
                                <span className="block text-xs text-slate-500">{p.roles.join(" & ")}</span>
                              </span>
                            ))}
                            {m.programs.length > 2 && <span className="block text-xs text-slate-500">+{m.programs.length - 2} more</span>}
                          </span>
                        </td>
                        <td>
                          <span className={styles.small}>
                            {m.maxStudents != null ? `${m.students}/${m.maxStudents}` : menteesOf(m)}
                          </span>
                        </td>
                        <td>
                          <Rating value={m.averageRating} />
                          {m.ratingCount > 0 && <span className="block text-xs text-slate-500">{m.ratingCount} {m.ratingCount === 1 ? "rating" : "ratings"}</span>}
                        </td>
                        <td>
                          {m.capacity ? <span className={`${styles.capacity} ${CAPACITY_CLASS[m.capacity] ?? ""}`}>{m.capacity}</span> : <span className={styles.small}>—</span>}
                        </td>
                        <td>
                          <Link href={mentorHref(m.id)} className={styles.manage}>
                            Manage
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {rows.length === 0 && (
                      <EmptyRow cols={6} text={assignedQ || assignedFilterCount(assignedF) ? "No assigned mentors match." : "No mentors are assigned to a program yet."} />
                    )}
                  </tbody>
                </table>
              );
            }}
          </QueryState>
        </Section>

        <Section
          title="Unassigned Mentors"
          tone="unassigned"
          query={unassignedQ}
          onQuery={setUnassignedQ}
          filter={<FiltersButton count={candidateFilterCount(unassignedF)} open={drawer === "unassigned"} onOpen={() => setDrawer("unassigned")} />}
        >
          <QueryState query={unassigned} errorTitle="Couldn't load unassigned mentors">
            {(all) => (
              <CandidateTable
                rows={applyCandidateFilters(all, unassignedF).filter((m) => matches(unassignedQ, m.name, m.email, ...m.expertise))}
                admin
                action="Assign"
                hrefFor={assignHref}
                nameHref={mentorHref}
                empty={unassignedQ || candidateFilterCount(unassignedF) ? "No unassigned mentors match." : "Every approved mentor has a program."}
              />
            )}
          </QueryState>
        </Section>

        {/* Not in the design: applications that were sent back, rejected or never submitted. */}
        <Section title="Other Applications" tone="unassigned" query={otherQ} onQuery={setOtherQ}>
          <QueryState query={other} errorTitle="Couldn't load other applications">
            {(all) => {
              const rows = all.filter((m) => matches(otherQ, m.name, m.email, ...m.expertise));
              return (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Mentor</th>
                      <th>Status</th>
                      <th>Expertise</th>
                      <th>Last Update</th>
                      <th className={styles.thActions}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((m) => (
                      <tr key={m.id}>
                        <td><Name name={m.name} email={m.email} href={reviewHref(m.id)} /></td>
                        <td><span className={styles.tag}>{(m.status && OTHER_STATUS[m.status]) ?? "—"}</span></td>
                        <td><Tags items={m.expertise} /></td>
                        <td><span className={styles.small}>{shortDate(m.reviewedAt ?? m.submittedAt)}</span></td>
                        <td>
                          <Link href={reviewHref(m.id)} className={styles.manage}>
                            View
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {rows.length === 0 && <EmptyRow cols={5} text={otherQ ? "No applications match." : "None."} />}
                  </tbody>
                </table>
              );
            }}
          </QueryState>
        </Section>
      </div>

      {drawer === "pending" && (
        <CandidateFilterPanel
          initial={pendingF}
          expertise={expertiseOptions(pending.data ?? [])}
          withAdminRating={false}
          onClose={closeDrawer}
          onApply={(f) => {
            setPendingF(f);
            closeDrawer();
          }}
        />
      )}
      {drawer === "assigned" && (
        <AssignedFilterPanel
          initial={assignedF}
          programs={programOptions(assigned.data ?? [])}
          onClose={closeDrawer}
          onApply={(f) => {
            setAssignedF(f);
            closeDrawer();
          }}
        />
      )}
      {drawer === "unassigned" && (
        <CandidateFilterPanel
          initial={unassignedF}
          expertise={expertiseOptions(unassigned.data ?? [])}
          withAdminRating
          onClose={closeDrawer}
          onApply={(f) => {
            setUnassignedF(f);
            closeDrawer();
          }}
        />
      )}
    </div>
  );
}
