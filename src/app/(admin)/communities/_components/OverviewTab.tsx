"use client";

import { useState } from "react";
import { Flag, Hash, MessageSquare, Users, type LucideIcon } from "lucide-react";
import { EmptyState, QueryState } from "@/components/ui/States";
import { Initial } from "./shared";
import type { Community } from "./data";
import { useCommunityActivities, useCommunityOverview } from "./api";

function Stat({
  value,
  label,
  note,
  noteClass,
  icon: Icon,
  iconClass,
}: {
  value: string;
  label: string;
  note: string;
  noteClass: string;
  icon: LucideIcon;
  iconClass: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-2xl leading-8 font-bold text-gray-900">{value}</p>
        <Icon aria-hidden className={`size-6 ${iconClass}`} />
      </div>
      <p className="text-sm leading-5 text-gray-600">{label}</p>
      <p className={`text-xs leading-4 ${noteClass}`}>{note}</p>
    </div>
  );
}

/** Overview tab (Figma 293:32003). */
export function OverviewTab({ community }: { community: Community }) {
  const [activityPage, setActivityPage] = useState(1);
  const overviewQuery = useCommunityOverview(community.id);
  const activitiesQuery = useCommunityActivities(community.id, activityPage);

  return (
    <div className="flex flex-col gap-6">
      <QueryState query={overviewQuery} errorTitle="Couldn't load community overview">
        {(overview) => (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              value={overview.currentMembers.toLocaleString()}
              label="Total Members"
              note={`${overview.memberChangePercent >= 0 ? "+" : ""}${overview.memberChangePercent}% this month`}
              noteClass={overview.memberChangePercent >= 0 ? "text-green-600" : "text-red-600"}
              icon={Users}
              iconClass="text-blue-600"
            />
            <Stat
              value={overview.messagesToday.toLocaleString()}
              label="Messages Today"
              note="Active"
              noteClass="text-blue-600"
              icon={MessageSquare}
              iconClass="text-purple-600"
            />
            <Stat
              value={String(overview.activeChannels)}
              label="Active Channels"
              note={`${overview.totalChannels} total`}
              noteClass="text-gray-600"
              icon={Hash}
              iconClass="text-green-600"
            />
            <Stat
              value={String(overview.pendingFlags)}
              label="Flagged Messages"
              note={overview.pendingFlags ? "Needs review" : "All clear"}
              noteClass={overview.pendingFlags ? "text-orange-600" : "text-gray-600"}
              icon={Flag}
              iconClass="text-red-600"
            />
          </div>
        )}
      </QueryState>

      <section className="flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-6">
        <h3 className="text-lg leading-7 font-semibold text-gray-900">Recent Activity</h3>
        <QueryState
          query={activitiesQuery}
          isEmpty={(data) => data.items.length === 0}
          errorTitle="Couldn't load recent activity"
          empty={<EmptyState title="No recent activity" description="Community activity will appear here." />}
        >
          {(data) => (
            <>
              <ul className="flex flex-col gap-3">
                {data.items.map((activity) => (
                  <li key={activity.id} className="flex h-16 items-center gap-3 rounded-lg bg-gray-50 px-3">
                    <Initial name={activity.name} />
                    <div className="min-w-0">
                      <p className="truncate text-sm leading-5 text-gray-900">
                        <span className="font-semibold">{activity.name}</span> {activity.action}
                      </p>
                      <p className="text-xs leading-4 text-gray-500">{activity.time}</p>
                    </div>
                  </li>
                ))}
              </ul>
              {data.totalPages > 1 && (
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <span>Page {data.page} of {data.totalPages}</span>
                  <div className="flex gap-2">
                    <button type="button" disabled={activityPage <= 1} onClick={() => setActivityPage((page) => page - 1)} className="rounded border px-3 py-1 disabled:opacity-50">Previous</button>
                    <button type="button" disabled={activityPage >= data.totalPages} onClick={() => setActivityPage((page) => page + 1)} className="rounded border px-3 py-1 disabled:opacity-50">Next</button>
                  </div>
                </div>
              )}
            </>
          )}
        </QueryState>
      </section>
    </div>
  );
}
