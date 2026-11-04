"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useHashTab } from "@/lib/useHashTab";
import { FunnelIcon, LaptopIcon, SearchIcon } from "@/components/icons";
import { EmptyState, QueryState } from "@/components/ui/States";
import { formatMoney, useStudents, type StudentRow } from "./api";
import { formatDate } from "./data/students";
import FilterPanel from "./shared/FilterPanel";
import MentorsPanel from "./mentors/MentorsPanel";
import PartnersPanel from "./partners/PartnersPanel";
import ReportsPanel from "./reports/ReportsPanel";
import { EMPTY_FILTERS, activeFilterCount, applyFilters, filterOptions, methodOf, type StudentFilters } from "./data/studentFilters";
import styles from "./UserManagement.module.css";

const TABS = ["students", "mentors", "partners", "reports"] as const;

/** Payment methods seen so far are "Direct"; Loan and Fundraising follow the design's colours. */
const PAYMENT_CLASS: Record<string, string> = {
  Direct: styles.pillGreen,
  Loan: styles.pillOrange,
  Fundraising: styles.pillBlue,
  Funding: styles.pillBlue,
};

const STATUS_CLASS: Record<string, string> = {
  Active: styles.pillGreen,
  Suspended: styles.pillOrange,
};

function StudentsTable({ students, query, filters }: { students: StudentRow[]; query: string; filters: StudentFilters }) {
  const router = useRouter();
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = applyFilters(students, filters);
    if (!q) return filtered;
    return filtered.filter((s) => [s.name, s.email, ...s.programs.map((p) => p.title)].some((v) => v.toLowerCase().includes(q)));
  }, [students, query, filters]);

  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <colgroup>
          <col style={{ width: 230 }} />
          <col style={{ width: 150 }} />
          <col style={{ width: 165 }} />
          <col style={{ width: 110 }} />
          <col />
          <col style={{ width: 120 }} />
          <col />
          <col />
        </colgroup>
        <thead>
          <tr>
            <th>Student</th>
            <th>Program</th>
            <th>Method of Payment</th>
            <th>Amount Paid</th>
            <th className={styles.thLaptop}>Laptop</th>
            <th className={styles.thShift}>Joined</th>
            <th className={styles.thShift}>Status</th>
            <th className={styles.thActions}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => {
            const method = methodOf(s);
            return (
            <tr key={s.id} className={styles.row} onClick={() => router.push(`/user-management/${s.id}`)}>
              <td className={styles.tdStudent}>
                <Link href={`/user-management/${s.id}`} className={styles.name} title={s.name} onClick={(e) => e.stopPropagation()}>
                  {s.name}
                </Link>
                <span className={styles.email} title={s.email}>
                  {s.email}
                </span>
              </td>
              <td className={styles.tdProgram}>
                {s.programs.length ? (
                  <span className={styles.program}>{s.programs.map((p) => p.title).join(" & ")}</span>
                ) : (
                  <span className={styles.email}>Not enrolled</span>
                )}
              </td>
              <td>
                <span className={`${styles.pill} ${PAYMENT_CLASS[method] ?? styles.pillGray}`} title={s.payment?.plan ? `${method} · ${s.payment.plan}` : undefined}>
                  {method}
                </span>
              </td>
              <td className={styles.amount}>{s.payment?.paid ? formatMoney(s.payment.paid) : "—"}</td>
              <td>
                <span className={`${styles.pill} ${styles.pillLaptop} ${s.payment?.laptop ? styles.pillGreen : styles.pillGray}`}>
                  <LaptopIcon />
                  {s.payment?.laptop ? "Yes" : "No"}
                </span>
              </td>
              <td className={styles.joined}>{formatDate(s.joinedAt)}</td>
              <td>
                <span className={`${styles.pill} ${STATUS_CLASS[s.status] ?? styles.pillGray}`}>{s.status}</span>
              </td>
              <td>
                <Link href={`/user-management/${s.id}`} className={styles.manage} onClick={(e) => e.stopPropagation()}>
                  Manage
                </Link>
              </td>
            </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={8} className={styles.empty}>
                {query.trim() ? <>No students match “{query}”.</> : "No students match the selected filters."}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function UserManagement() {
  const [tab, setTab] = useHashTab(TABS);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<StudentFilters>(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filterCount = activeFilterCount(filters);
  const students = useStudents();
  const options = useMemo(() => filterOptions(students.data ?? []), [students.data]);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>User Management</h1>
        <p className={styles.subtitle}>Manage students, mentors, partners and mentorship reports</p>
      </header>

      <section className={styles.card}>
        <div className={styles.tabs} role="tablist" aria-label="User type">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              id={`tab-${t}`}
              aria-selected={tab === t}
              aria-controls={tab === t ? `panel-${t}` : undefined}
              className={`${styles.tab} ${tab === t ? styles.tabActive : ""}`}
              onClick={() => {
                setTab(t);
                setQuery("");
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {(tab === "students" || tab === "partners") && (
          <div className={styles.toolbar}>
            <label className={styles.search}>
              <span className={styles.searchIcon}>
                <SearchIcon />
              </span>
              <input
                type="search"
                placeholder={`Search ${tab}...`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label={`Search ${tab}`}
              />
            </label>
            {/* Only students have filters; the Partners design has search alone. */}
            {tab === "students" && (
              <button
                type="button"
                className={styles.filters}
                onClick={() => setFiltersOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={filtersOpen}
              >
                <FunnelIcon />
                <span>Filters</span>
                {filterCount > 0 && <span className={styles.filterCount}>{filterCount}</span>}
              </button>
            )}
          </div>
        )}

        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === "students" ? (
            <QueryState
              query={students}
              errorTitle="Couldn't load students"
              isEmpty={(d) => d.length === 0}
              empty={<EmptyState title="No students yet" description="Students appear here once they sign up." />}
            >
              {(all) => <StudentsTable students={all} query={query} filters={filters} />}
            </QueryState>
          ) : tab === "mentors" ? (
            <MentorsPanel />
          ) : tab === "reports" ? (
            <ReportsPanel />
          ) : (
            <PartnersPanel query={query} />
          )}
        </div>
      </section>

      {filtersOpen && (
        <FilterPanel
          initial={filters}
          options={options}
          onClose={() => setFiltersOpen(false)}
          onApply={(f) => {
            setFilters(f);
            setFiltersOpen(false);
          }}
        />
      )}
    </div>
  );
}
