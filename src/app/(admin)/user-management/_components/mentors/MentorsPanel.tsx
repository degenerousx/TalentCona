"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { SearchIcon } from "@/components/icons";
import { useCan } from "@/lib/permissions";
import { useMentorApplications } from "../api";
import styles from "./MentorsPanel.module.css";

const reviewHref = (id: string) => `/user-management/mentors/review/${id}`;
const assignHref = (id: string) => `/user-management/mentors/assign/${id}`;
const matches = (query: string, values: string[]) => {
  const search = query.trim().toLowerCase();
  return !search || values.some((value) => value.toLowerCase().includes(search));
};

export default function MentorsPanel() {
  const [query, setQuery] = useState("");
  const canManagePrograms = useCan("MANAGE_PROGRAMS");
  const applicationsQuery = useMentorApplications();
  const applications = applicationsQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const pending = applications.filter((application) => application.status.toLowerCase() === "pending");
  const approved = applications.filter((application) => application.status.toLowerCase() === "approved");
  const visible = useMemo(
    () =>
      pending.filter((application) =>
        matches(query, [
          application.name,
          application.email,
          ...application.expertise.map((item) => item.skill),
        ]),
      ),
    [pending, query],
  );
  const visibleApproved = useMemo(
    () =>
      approved.filter((application) =>
        matches(query, [
          application.name,
          application.email,
          ...application.expertise.map((item) => item.skill),
        ]),
      ),
    [approved, query],
  );

  return (
    <div className={styles.panel}>
      <div className={styles.stats}>
        <div className={styles.stat}>
          <div>
            <p className={styles.statLabel}>Pending Reviews (loaded)</p>
            <p className={styles.statValue}>{pending.length}</p>
          </div>
        </div>
        <div className={styles.stat}>
          <div>
            <p className={styles.statLabel}>Approved Applications (loaded)</p>
            <p className={styles.statValue}>{approved.length}</p>
          </div>
        </div>
      </div>

      <div className={styles.sections}>
        <section className={styles.section} aria-label="Pending Reviews">
          <h2 className={`${styles.sectionHeader} ${styles.pending}`}>Pending Reviews</h2>
          <div className={styles.toolbar}>
            <label className={styles.search}>
              <span className={styles.searchIcon}>
                <SearchIcon />
              </span>
              <input
                type="search"
                placeholder="Search mentors..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search pending mentor applications"
              />
            </label>
          </div>

          <div className={styles.tableWrap}>
            {applicationsQuery.isPending ? (
              <LoadingState rows={3} />
            ) : applicationsQuery.isError && !applicationsQuery.data ? (
              <ErrorState
                error={applicationsQuery.error}
                title="Couldn't load mentor applications"
                onRetry={() => void applicationsQuery.refetch()}
                retrying={applicationsQuery.isFetching}
              />
            ) : visible.length === 0 ? (
              <EmptyState
                title={query.trim() ? "No results" : "No mentors are waiting for review"}
                description={query.trim() ? "Try changing your search." : undefined}
              />
            ) : (
              <table className={`${styles.table} ${styles.pendingTable}`}>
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
                  {visible.map((application) => (
                    <tr key={application.id}>
                      <td>
                        <Link href={reviewHref(application.mentorUserId)} className={`${styles.name} ${styles.nameLink}`}>
                          {application.name}
                        </Link>
                        <span className={styles.small}>{application.email}</span>
                      </td>
                      <td>
                        <span className={styles.tags}>
                          {application.expertise.length
                            ? application.expertise.map((item) => (
                                <span key={item.skill} className={styles.tag}>
                                  {item.skill}
                                </span>
                              ))
                            : "—"}
                        </span>
                      </td>
                      <td>
                        <span className={styles.small}>
                          {application.experience} {application.experience === 1 ? "year" : "years"}
                        </span>
                      </td>
                      <td>
                        <span className={styles.small}>
                          {new Date(application.submittedAt).toLocaleDateString("en", { timeZone: "UTC" })}
                        </span>
                      </td>
                      <td className={styles.tdAction}>
                        <Link href={reviewHref(application.mentorUserId)} className={styles.greenButton}>
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {applicationsQuery.isError && applicationsQuery.data && (
            <ErrorState
              error={applicationsQuery.error}
              title="Couldn't refresh mentor applications"
              onRetry={() => void applicationsQuery.refetch()}
              retrying={applicationsQuery.isFetching}
            />
          )}

          {!applicationsQuery.isError && applicationsQuery.hasNextPage && (
            <div className={styles.pagination}>
              <Button
                variant="outline"
                size="md"
                onClick={() => void applicationsQuery.fetchNextPage()}
                disabled={applicationsQuery.isFetchingNextPage}
              >
                {applicationsQuery.isFetchingNextPage ? "Loading…" : "Load more"}
              </Button>
            </div>
          )}
          {applicationsQuery.data?.pages.at(-1)?.hasNext &&
            !applicationsQuery.data.pages.at(-1)?.nextCursor && (
              <p role="status" className="px-6 pb-4 text-sm text-muted">
                The API reports more applications but did not return a cursor to load them.
              </p>
            )}
        </section>

        <section className={styles.section} aria-label="Assigned Mentors">
          <h2 className={`${styles.sectionHeader} ${styles.assigned}`}>Assigned Mentors</h2>
          <EmptyState
            title="Mentor directory isn't connected yet"
            description="The documented API doesn't provide an admin list of assigned mentors or their program metrics."
          />
        </section>

        <section className={styles.section} aria-label="Approved Mentor Applications">
          <h2 className={`${styles.sectionHeader} ${styles.unassigned}`}>Approved Applications</h2>
          <p className="px-6 text-sm text-muted">
            These are approved applications, not a confirmed list of unassigned mentors. The API does not expose
            existing program assignments.
          </p>
          <div className={styles.tableWrap}>
            {applicationsQuery.isPending ? (
              <LoadingState rows={3} />
            ) : applicationsQuery.isError && !applicationsQuery.data ? (
              <ErrorState
                error={applicationsQuery.error}
                title="Couldn't load mentor applications"
                onRetry={() => void applicationsQuery.refetch()}
                retrying={applicationsQuery.isFetching}
              />
            ) : visibleApproved.length === 0 ? (
              <EmptyState
                title={query.trim() ? "No results" : "No approved mentor applications"}
                description={query.trim() ? "Try changing your search." : undefined}
              />
            ) : (
              <table className={`${styles.table} ${styles.pendingTable}`}>
                <thead>
                  <tr>
                    <th>Mentor</th>
                    <th>Expertise</th>
                    <th>Total Experience</th>
                    <th>Approved Application</th>
                    <th className={styles.thActions}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleApproved.map((application) => (
                    <tr key={application.id}>
                      <td>
                        <span className={styles.name}>{application.name}</span>
                        <span className={styles.small}>{application.email}</span>
                      </td>
                      <td>
                        <span className={styles.tags}>
                          {application.expertise.length
                            ? application.expertise.map((item) => (
                                <span key={item.skill} className={styles.tag}>
                                  {item.skill}
                                </span>
                              ))
                            : "—"}
                        </span>
                      </td>
                      <td>
                        <span className={styles.small}>
                          {application.experience} {application.experience === 1 ? "year" : "years"}
                        </span>
                      </td>
                      <td>
                        <span className={styles.small}>
                          {new Date(application.submittedAt).toLocaleDateString("en", { timeZone: "UTC" })}
                        </span>
                      </td>
                      <td className={styles.tdAction}>
                        {canManagePrograms ? (
                          <Link href={assignHref(application.mentorUserId)} className={styles.greenButton}>
                            Assign to program
                          </Link>
                        ) : (
                          <span className={styles.small} title="Requires MANAGE_PROGRAMS privilege">
                            Requires program access
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
