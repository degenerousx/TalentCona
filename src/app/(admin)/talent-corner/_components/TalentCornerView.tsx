"use client";

import { useMemo, useState } from "react";
import { Building2, CircleCheck, Clock, Search } from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { EmptyState, ErrorState, QueryState } from "@/components/ui/States";
import { TabPanel, Tabs, type TabItem } from "@/components/ui/Tabs";
import { FilterChips, ListToolbar, SearchInput } from "@/components/ui/Toolbar";
import { downloadCsv } from "@/lib/csv";
import { RequestCard } from "./RequestCard";
import { RequestDetailsModal } from "./RequestDetailsModal";
import { useFulfillTalentRequest, useTalentPool, useTalentProfile, useTalentRequests } from "./api";
import { TalentCard } from "./TalentCard";
import { TalentProfileModal } from "./TalentProfileModal";
import {
  shortDate,
  totalPositions,
  type Talent,
  type RequestStatus,
  type TalentRequest,
} from "./data";

type TabId = "talents" | "requests";

const tabs: TabItem<TabId>[] = [
  { id: "talents", label: "Available Talents" },
  { id: "requests", label: "Talent Request" },
];

const ID = "talent-corner";
const EMPTY_REQUESTS: TalentRequest[] = [];
const EMPTY_TALENTS: Talent[] = [];
const matches = (query: string, fields: string[]) =>
  fields.some((f) => f.toLowerCase().includes(query.trim().toLowerCase()));

function TalentsPanel() {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const talentsQuery = useTalentPool();
  const profileQuery = useTalentProfile(selectedId);
  const requestsQuery = useTalentRequests();
  const talents = talentsQuery.data ?? EMPTY_TALENTS;
  const requests = requestsQuery.data?.items ?? EMPTY_REQUESTS;
  const selectedTalent = talents.find((talent) => talent.id === selectedId) ?? null;
  const visible = useMemo(() => {
    const search = query.trim().toLowerCase();
    if (!search) return talents;
    return talents.filter((talent) =>
      [talent.name, talent.program, talent.targetRole, talent.location, ...talent.skills, ...talent.certifications]
        .some((value) => value.toLowerCase().includes(search)),
    );
  }, [talents, query]);

  return (
    <>
      <QueryState
        query={talentsQuery}
        isEmpty={(items) => items.length === 0}
        errorTitle="Couldn't load available talents"
        empty={<EmptyState title="No available talents" description="Talent pool profiles will appear here when available." />}
      >
        {() => (
          <div className="flex flex-col gap-6">
            <SearchInput
              label="Search available talents"
              placeholder="Search by name, program, role, location, or skill..."
              value={query}
              onChange={setQuery}
            />
            {visible.length > 0 ? (
              <ul aria-label="Available talents" className="flex flex-col gap-4">
                {visible.map((talent) => (
                  <TalentCard key={talent.id} talent={talent} onViewProfile={() => setSelectedId(talent.id)} />
                ))}
              </ul>
            ) : (
              <EmptyState icon={Search} title="No results" description="Try a different search." />
            )}
          </div>
        )}
      </QueryState>
      <TalentProfileModal
        talent={selectedTalent}
        profile={profileQuery.data ?? null}
        requests={requests}
        isLoading={profileQuery.isPending}
        error={profileQuery.isError ? profileQuery.error : null}
        onRetry={() => void profileQuery.refetch()}
        retrying={profileQuery.isFetching}
        onClose={() => setSelectedId(null)}
      />
    </>
  );
}

function RequestsPanel() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | RequestStatus>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const requestsQuery = useTalentRequests();
  const fulfillMutation = useFulfillTalentRequest();
  const requests = requestsQuery.data?.items ?? EMPTY_REQUESTS;

  const count = (s: RequestStatus) => requests.filter((r) => r.status === s).length;

  const visible = useMemo(
    () =>
      requests.filter(
        (r) =>
          (filter === "all" || r.status === filter) &&
          matches(query, [r.company, r.contact, r.location, ...r.roles.map((role) => role.title)]),
      ),
    [requests, filter, query],
  );

  const exportList = () =>
    downloadCsv(
      "talent-requests.csv",
      visible.map((r) => ({
        "Request ID": r.code,
        Company: r.company,
        Contact: r.contact,
        Email: r.email,
        Phone: r.phone,
        Location: r.location,
        Requested: shortDate(r.requestedOn),
        Deadline: shortDate(r.deadline),
        "Employment Type": r.employmentType,
        Positions: totalPositions(r),
        Status: r.status === "pending" ? "Pending" : "Fulfilled",
      })),
    );

  return (
    <QueryState
      query={requestsQuery}
      isEmpty={(data) => data.items.length === 0}
      errorTitle="Couldn't load talent requests"
      empty={<EmptyState title="No talent requests yet" description="New company requests will appear here." />}
    >
      {(data) => {
        return (
          <div className="flex flex-col gap-6">
            <div className="grid gap-6 md:grid-cols-3">
              <StatCard
                label="Total Requests"
                labelClassName="text-slate-500"
                value={data.summary.total}
                icon={<Building2 className="text-accent" strokeWidth={2.67} />}
              />
              <StatCard
                label="Pending"
                labelClassName="text-slate-500"
                value={data.summary.pending}
                valueClassName="text-warning"
                icon={<Clock className="text-warning" strokeWidth={2.67} />}
              />
              <StatCard
                label="Fulfilled"
                labelClassName="text-slate-500"
                value={data.summary.fulfilled}
                valueClassName="text-success"
                icon={<CircleCheck className="text-success" strokeWidth={2.67} />}
              />
            </div>

            <ListToolbar
              search={
                <SearchInput
                  label="Search talent requests"
                  placeholder="Search by company, contact, location, or role..."
                  value={query}
                  onChange={setQuery}
                />
              }
              filters={
                <FilterChips
                  label="Filter by status"
                  value={filter}
                  onChange={setFilter}
                  options={[
                    { id: "all", label: `All (${requests.length})` },
                    { id: "pending", label: `Pending (${count("pending")})` },
                    { id: "fulfilled", label: `Fulfilled (${count("fulfilled")})` },
                  ]}
                />
              }
              exportLabel="Export"
              onExport={exportList}
            />

            {visible.length > 0 ? (
              <ul aria-label="Talent requests" className="flex flex-col gap-4">
                {visible.map((r) => (
                  <RequestCard
                    key={r.id}
                    request={r}
                    onViewDetails={() => {
                      fulfillMutation.reset();
                      setSelectedId(r.id);
                    }}
                  />
                ))}
              </ul>
            ) : (
              <EmptyState icon={Search} title="No results" description="Try changing your search or filters." />
            )}

            <RequestDetailsModal
              request={requests.find((r) => r.id === selectedId) ?? null}
              onClose={() => {
                setSelectedId(null);
                fulfillMutation.reset();
              }}
              onMarkFulfilled={(id) => fulfillMutation.mutate(id)}
              isFulfillPending={fulfillMutation.isPending}
              fulfillError={fulfillMutation.error}
            />
            {fulfillMutation.error && !selectedId && (
              <ErrorState error={fulfillMutation.error} title="Couldn't fulfill talent request" />
            )}
          </div>
        );
      }}
    </QueryState>
  );
}

export function TalentCornerView() {
  // Keep the existing default tab while loading talent profiles from the API.
  const [tab, setTab] = useState<TabId>("requests");

  return (
    <div className="flex flex-col gap-6">
      <Tabs idBase={ID} label="Talent Corner sections" tabs={tabs} value={tab} onChange={setTab} />
      <TabPanel idBase={ID} id={tab}>
        {tab === "talents" ? <TalentsPanel /> : <RequestsPanel />}
      </TabPanel>
    </div>
  );
}
