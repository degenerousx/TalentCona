"use client";

import { useState } from "react";
import { Activity, Hash, Search, UserPlus, Users } from "lucide-react";
import { EmptyState, ErrorState, QueryState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { TabPanel } from "@/components/ui/Tabs";
import { cn } from "@/lib/cn";
import { ApiError } from "@/lib/api";
import { ChannelChat } from "./ChannelChat";
import { ChannelsTab } from "./ChannelsTab";
import { ChannelFormModal } from "./CommunityModals";
import { MembersTab } from "./MembersTab";
import { OverviewTab } from "./OverviewTab";
import { ActionMenu, IconTabs, StatusPill, type IconTab } from "./shared";
import {
  useCommunities,
  useCommunityChannels,
  useCreateChannel,
  useDeleteChannel,
  useUpdateChannel,
} from "./api";
import type { Channel, Community, CommunityPage } from "./data";

type TabId = "overview" | "channels" | "members";

const ID = "communities";
const tabs: IconTab<TabId>[] = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "channels", label: "Channels", icon: Hash },
  { id: "members", label: "Members", icon: Users },
];

type Dialog = { kind: "create-channel" } | { kind: "edit-channel"; channel: Channel };

function CommunityIcon({ community, size = "md" }: { community: Community; size?: "md" | "lg" }) {
  const dimension = size === "md" ? "size-10" : "size-16";
  return (
    <span
      role="img"
      aria-label={`${community.name} icon`}
      className={cn(
        "grid shrink-0 place-items-center rounded-xl bg-purple-100 bg-cover bg-center bg-no-repeat text-lg font-semibold text-purple-700",
        dimension,
        size === "lg" && "rounded-2xl text-2xl",
      )}
      style={community.iconUrl ? { backgroundImage: `url(${JSON.stringify(community.iconUrl)})` } : undefined}
    >
      {!community.iconUrl && community.name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function CommunityListItem({
  community,
  selected,
  onSelect,
}: {
  community: Community;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        aria-current={selected ? "true" : undefined}
        onClick={onSelect}
        className={cn(
          "flex w-full items-start gap-3 border-b border-gray-100 py-4 pr-4 pl-4 text-left transition-colors",
          selected ? "border-l-4 border-b-primary border-l-primary bg-purple-50 pl-3" : "hover:bg-gray-50",
        )}
      >
        <CommunityIcon community={community} />
        <span className="flex min-w-0 flex-col gap-1">
          <span className="truncate text-lg leading-6.75 font-semibold text-gray-900">{community.name}</span>
          <span className="flex items-center gap-3 text-sm leading-5 font-medium text-gray-600">
            <span className="flex items-center gap-1">
              <Users aria-hidden className="size-3.5" />
              {community.memberCount}
            </span>
            <span className="flex items-center gap-1">
              <Hash aria-hidden className="size-3.5" />
              {community.channelCount}
            </span>
          </span>
          <span className="mt-1">
            <StatusPill status={community.status}>
              {community.status === "active" ? "Active" : "Inactive"}
            </StatusPill>
          </span>
        </span>
      </button>
    </li>
  );
}

function CommunitiesContent({
  data,
  query,
  setQuery,
  page,
  setPage,
  selectedId,
  setSelectedId,
}: {
  data: CommunityPage;
  query: string;
  setQuery: (query: string) => void;
  page: number;
  setPage: (page: number) => void;
  selectedId: string | null;
  setSelectedId: (id: string) => void;
}) {
  const [tab, setTab] = useState<TabId>("overview");
  const [openChannelId, setOpenChannelId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);

  const communities = data.items;
  const community = communities.find((item) => item.id === selectedId) ?? communities[0];
  const communityId = community?.id ?? "";
  const channelsQuery = useCommunityChannels(communityId);
  const createChannel = useCreateChannel(communityId);
  const updateChannel = useUpdateChannel(communityId);
  const deleteChannel = useDeleteChannel(communityId);
  const closeDialog = () => setDialog(null);
  const channelMutationError = createChannel.error ?? updateChannel.error ?? deleteChannel.error;
  const channelMutationPending = createChannel.isPending || updateChannel.isPending || deleteChannel.isPending;

  if (!community) {
    return (
      <div className="flex min-h-193.25 flex-col items-center justify-center gap-4 rounded-lg border border-gray-200 bg-white p-10 text-center">
        <EmptyState title="No communities found" description={query ? "Try changing your search." : "No communities are available."} />
        <p className="max-w-xl text-sm text-gray-500">
          Community creation, editing, and deletion are unavailable until their backend contracts are documented.
        </p>
      </div>
    );
  }

  if (openChannelId) {
    return (
      <ChannelChat
        community={community}
        channels={channelsQuery.data ?? []}
        channelId={openChannelId}
        onBack={() => setOpenChannelId(null)}
        onSelectChannel={setOpenChannelId}
      />
    );
  }

  return (
    <div className="flex min-h-193.25 flex-col overflow-hidden rounded-lg border border-gray-200 bg-neutral-50 lg:flex-row">
      <aside className="flex shrink-0 flex-col border-b border-gray-200 bg-white lg:w-80 lg:border-r lg:border-b-0">
        <div className="flex flex-col gap-4 border-b border-gray-200 p-6">
          <h2 className="text-xl leading-7 font-bold text-gray-900">Communities</h2>
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4.5 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              aria-label="Search communities"
              placeholder="Search communities..."
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              className="h-10.5 w-full rounded-lg border border-gray-300 py-2 pr-4 pl-10 text-base text-gray-900 placeholder:text-[rgba(58,58,58,0.5)] focus:border-primary focus:outline-none"
            />
          </div>
        </div>
        <ul aria-label="Communities" className="max-h-141.5 flex-1 overflow-y-auto lg:max-h-none">
          {communities.map((item) => (
            <CommunityListItem
              key={item.id}
              community={item}
              selected={item.id === community.id}
              onSelect={() => {
                setSelectedId(item.id);
                setOpenChannelId(null);
              }}
            />
          ))}
        </ul>
        {data.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 text-xs text-gray-600">
            <span>Page {data.page} of {data.totalPages}</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded border px-2 py-1 disabled:opacity-50">Previous</button>
              <button type="button" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} className="rounded border px-2 py-1 disabled:opacity-50">Next</button>
            </div>
          </div>
        )}
        <div className="border-t border-gray-200 px-4 pt-4 pb-4">
          <Button
            disabled
            title="The community create request requires a documented icon asset payload."
            size="lg"
            className="h-11 w-full gap-1"
            icon={<UserPlus aria-hidden className="size-4.5" />}
          >
            Create Communities
          </Button>
          <p className="mt-2 text-xs leading-4 text-gray-500">Community creation is unavailable until the backend contract is clarified.</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-gray-200 bg-white px-8 pt-6 pb-6">
          <div className="min-w-0">
            <h1 className="flex items-center gap-3 text-2xl leading-8 font-bold text-gray-900">
              <CommunityIcon community={community} size="lg" />
              <span className="truncate">{community.name}</span>
            </h1>
            <p className="text-base leading-6 text-gray-600">
              {community.memberCount} members · {community.channelCount} channels
            </p>
          </div>
          <ActionMenu
            label={`Actions for ${community.name}`}
            items={[
              { label: "Edit", onSelect: () => {}, disabled: true, title: "The community update icon contract is undocumented." },
              { label: community.status === "active" ? "Deactivate" : "Activate", onSelect: () => {}, disabled: true, title: "No community status endpoint is documented." },
              { label: "Delete", onSelect: () => {}, danger: true, disabled: true, title: "No community delete endpoint is documented." },
            ]}
          />
        </header>

        <IconTabs idBase={ID} tabs={tabs} value={tab} onChange={setTab} />

        {channelMutationError && <ErrorState error={channelMutationError} title="Couldn't update channels" />}
        <TabPanel idBase={ID} id={tab} className="p-5">
          {tab === "overview" && <OverviewTab community={community} />}
          {tab === "channels" && (
            <QueryState
              query={channelsQuery}
              isEmpty={(channels) => channels.length === 0}
              errorTitle="Couldn't load channels"
              empty={<EmptyState title="No channels yet" description="Create a channel to get the conversation going." />}
            >
              {(channels) => (
                <ChannelsTab
                  channels={channels}
                  pending={channelMutationPending}
                  onCreate={() => setDialog({ kind: "create-channel" })}
                  onOpen={(channel) => setOpenChannelId(channel.id)}
                  onEdit={(channel) => setDialog({ kind: "edit-channel", channel })}
                  onToggle={(channel) =>
                    updateChannel.mutate({ ...channel, status: channel.status === "active" ? "inactive" : "active" })
                  }
                  onDelete={(channel) => deleteChannel.mutate(channel.id)}
                />
              )}
            </QueryState>
          )}
          {tab === "members" && <MembersTab communityId={community.id} />}
        </TabPanel>
      </div>

      {dialog?.kind === "create-channel" && (
        <ChannelFormModal
          onClose={closeDialog}
          pending={createChannel.isPending}
          error={createChannel.error}
          onSave={({ name, description }) =>
            createChannel.mutate(
              { name, description, sortOrder: channelsQuery.data?.length ?? 0 },
              { onSuccess: closeDialog },
            )
          }
        />
      )}
      {dialog?.kind === "edit-channel" && (
        <ChannelFormModal
          initial={{ name: dialog.channel.name, description: dialog.channel.description }}
          onClose={closeDialog}
          pending={updateChannel.isPending}
          error={updateChannel.error}
          onSave={({ name, description }) =>
            updateChannel.mutate({ ...dialog.channel, name, description }, { onSuccess: closeDialog })
          }
        />
      )}
    </div>
  );
}

export function CommunitiesView() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const communitiesQuery = useCommunities(query, page);

  if (communitiesQuery.data === undefined) {
    return (
      <>
        <QueryState
          query={communitiesQuery}
          errorTitle="Couldn't load communities"
          loading={<div className="h-96 animate-pulse rounded-lg border border-gray-200 bg-white" role="status">Loading communities…</div>}
        >
          {() => null}
        </QueryState>
        {communitiesQuery.error instanceof Error && (
          <p className="mt-2 break-words text-xs text-gray-500" role="note">
            Details: {communitiesQuery.error instanceof ApiError
              ? `HTTP ${communitiesQuery.error.status} (${communitiesQuery.error.code}): ${communitiesQuery.error.message}`
              : communitiesQuery.error.message}
          </p>
        )}
      </>
    );
  }

  return (
    <CommunitiesContent
      data={communitiesQuery.data}
      query={query}
      setQuery={setQuery}
      page={page}
      setPage={setPage}
      selectedId={selectedId}
      setSelectedId={setSelectedId}
    />
  );
}
