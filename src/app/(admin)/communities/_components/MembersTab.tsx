"use client";

import { useState } from "react";
import { CircleCheck, CircleX, Search } from "lucide-react";
import { EmptyState, ErrorState, QueryState } from "@/components/ui/States";
import { PersonCell, SelectMenu, StatusPill, tableClasses as t } from "./shared";
import type { JoinRequest, Member, MemberStatus } from "./data";
import {
  useCommunityJoinRequests,
  useCommunityMemberAction,
  useCommunityMembers,
  useJoinRequestAction,
} from "./api";
import { JoinRequestRejectModal, ManageMemberModal } from "./CommunityModals";

type StatusFilter = "all" | MemberStatus;

const statusOptions: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "All Statuses" },
  { id: "active", label: "Active" },
  { id: "muted", label: "Muted" },
  { id: "suspended", label: "Suspended" },
  { id: "removed", label: "Removed" },
];

/** Members tab (Figma 293:33173): members table plus pending join requests. */
export function MembersTab({ communityId }: { communityId: string }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [rejecting, setRejecting] = useState<JoinRequest | null>(null);
  const membersQuery = useCommunityMembers(communityId, page, query, status === "all" ? "" : statusLabel(status));
  const requestsQuery = useCommunityJoinRequests(communityId);
  const approveRequest = useJoinRequestAction(communityId, "approve");
  const rejectRequest = useJoinRequestAction(communityId, "reject");
  const muteMember = useCommunityMemberAction(communityId, "mute");
  const unmuteMember = useCommunityMemberAction(communityId, "unmute");
  const suspendMember = useCommunityMemberAction(communityId, "suspend");
  const unsuspendMember = useCommunityMemberAction(communityId, "unsuspend");
  const removeMember = useCommunityMemberAction(communityId, "remove");
  const actionError =
    approveRequest.error ??
    rejectRequest.error ??
    muteMember.error ??
    unmuteMember.error ??
    suspendMember.error ??
    unsuspendMember.error ??
    removeMember.error;
  const actionPending =
    approveRequest.isPending ||
    rejectRequest.isPending ||
    muteMember.isPending ||
    unmuteMember.isPending ||
    suspendMember.isPending ||
    unsuspendMember.isPending ||
    removeMember.isPending;

  const runMemberAction = (mutation: ReturnType<typeof useCommunityMemberAction>) => {
    if (!selectedMember) return;
    mutation.mutate(selectedMember.userId, { onSuccess: () => setSelectedMember(null) });
  };

  return (
    <div className="flex flex-col gap-6">
      {actionError && <ErrorState error={actionError} title="Couldn't update community member" />}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl leading-7 font-bold text-gray-900">Communities Members</h2>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-59.5">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              aria-label="Search members"
              placeholder="Search members..."
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              className="h-10.5 w-full rounded-lg border border-gray-300 bg-white py-2 pr-4 pl-10 text-base text-gray-900 placeholder:text-[rgba(58,58,58,0.5)] focus:border-primary focus:outline-none"
            />
          </div>
          <SelectMenu
            label="Filter by status"
            options={statusOptions}
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <QueryState
        query={membersQuery}
        isEmpty={(data) => data.items.length === 0}
        errorTitle="Couldn't load community members"
        empty={<EmptyState title="No members found" description="No members match the selected search and status." />}
      >
        {(data) => (
          <>
            <div className={t.wrap}>
              <table className={t.table}>
                <thead className={t.head}>
                  <tr>
                    <th className={`${t.th} py-5`}>Member</th>
                    <th className={`${t.th} py-5`}>Join Date</th>
                    <th className={`${t.th} py-5`}>Messages</th>
                    <th className={`${t.th} py-5`}>Status</th>
                    <th className={`${t.th} py-5`}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((member) => (
                    <tr key={member.id} className={t.row}>
                      <td className={t.td}><PersonCell name={member.name} email={member.email} /></td>
                      <td className={t.td}>{member.joined}</td>
                      <td className={t.td}>{member.messages}</td>
                      <td className={t.td}>
                        <StatusPill status={member.status}>{member.status}</StatusPill>
                      </td>
                      <td className={t.td}>
                        <button
                          type="button"
                          disabled={actionPending}
                          onClick={() => setSelectedMember(member)}
                          className="h-7 rounded-lg bg-purple-600 px-3 text-sm leading-5 font-medium text-white hover:bg-purple-700 disabled:opacity-50"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.totalPages > 1 && (
              <div className="flex items-center justify-between text-sm text-gray-600">
                <span>Page {data.page} of {data.totalPages}</span>
                <div className="flex gap-2">
                  <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded border px-3 py-1 disabled:opacity-50">Previous</button>
                  <button type="button" disabled={page >= data.totalPages} onClick={() => setPage((current) => current + 1)} className="rounded border px-3 py-1 disabled:opacity-50">Next</button>
                </div>
              </div>
            )}
          </>
        )}
      </QueryState>

      <h3 className="bg-linear-to-r from-orange-50 to-amber-50 p-6 text-base leading-4 text-neutral-950">Pending Reviews</h3>

      <QueryState
        query={requestsQuery}
        isEmpty={(requests) => requests.length === 0}
        errorTitle="Couldn't load community join requests"
        empty={<EmptyState title="No pending requests" description="New community join requests will appear here." />}
      >
        {(requests) => (
          <div className={t.wrap}>
            <table className={t.table}>
              <thead className={t.head}>
                <tr>
                  <th className={`${t.th} py-5`}>Member</th>
                  <th className={`${t.th} py-5`}>Request Sent</th>
                  <th className={`${t.th} py-5`}>Program</th>
                  <th className={`${t.th} w-51.25 py-5`}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request) => (
                  <tr key={request.id} className={t.row}>
                    <td className={t.td}><PersonCell name={request.name} email={request.email} /></td>
                    <td className={t.td}>{request.requested}</td>
                    <td className={t.td}>—</td>
                    <td className={t.td}>
                      <div className="flex items-center gap-2.5 text-base leading-6 font-medium">
                        <button
                          type="button"
                          disabled={actionPending}
                          onClick={() => setRejecting(request)}
                          aria-label={`Reject ${request.name}`}
                          className="flex items-center gap-2 text-[#f44336] hover:underline disabled:opacity-50"
                        >
                          <CircleX aria-hidden className="size-4" />Reject
                        </button>
                        <button
                          type="button"
                          disabled={actionPending}
                          onClick={() => approveRequest.mutate({ requestId: request.id })}
                          aria-label={`Approve ${request.name}`}
                          className="flex items-center gap-2 text-success hover:underline disabled:opacity-50"
                        >
                          <CircleCheck aria-hidden className="size-4" />Approve
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </QueryState>

      {selectedMember && (
        <ManageMemberModal
          member={selectedMember}
          onClose={() => setSelectedMember(null)}
          pending={actionPending}
          error={actionError}
          onToggleMute={() => runMemberAction(selectedMember.muted ? unmuteMember : muteMember)}
          onToggleSuspend={() =>
            runMemberAction(selectedMember.status === "suspended" ? unsuspendMember : suspendMember)
          }
          onRemove={() => runMemberAction(removeMember)}
        />
      )}
      {rejecting && (
        <JoinRequestRejectModal
          name={rejecting.name}
          onClose={() => setRejecting(null)}
          pending={rejectRequest.isPending}
          error={rejectRequest.error}
          onReject={(feedback) =>
            rejectRequest.mutate({ requestId: rejecting.id, feedback }, { onSuccess: () => setRejecting(null) })
          }
        />
      )}
    </div>
  );
}

function statusLabel(status: StatusFilter) {
  if (status === "all") return "";
  return status.charAt(0).toUpperCase() + status.slice(1);
}
