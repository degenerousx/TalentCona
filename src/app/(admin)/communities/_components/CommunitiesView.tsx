"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Activity, Hash, Search, UserPlus, Users } from "lucide-react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState, ErrorState, LoadingState, QueryState } from "@/components/ui/States";
import { Button } from "@/components/ui/Button";
import { TabPanel } from "@/components/ui/Tabs";
import { cn } from "@/lib/cn";
import { ApiError } from "@/lib/api";
import { ChannelChat } from "./ChannelChat";
import { ChannelsTab } from "./ChannelsTab";
import { ChannelFormModal, CommunityFormModal } from "./CommunityModals";
import { MembersTab } from "./MembersTab";
import { OverviewTab } from "./OverviewTab";
import { ActionMenu, IconTabs, StatusPill, type IconTab } from "./shared";
import {
  useCommunities,
  useCommunityChannels,
  useCreateChannel,
  useCreateCommunity,
  useDeleteChannel,
  useUpdateChannel,
  useUpdateCommunity,
} from "./api";
import type { Channel, Community, CommunityPage } from "./data";

type TabId = "overview" | "channels" | "members";

const ID = "communities";
const tabs: IconTab<TabId>[] = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "channels", label: "Channels", icon: Hash },
  { id: "members", label: "Members", icon: Users },
];

type Dialog =
  | { kind: "create-channel" }
  | { kind: "edit-channel"; channel: Channel }
  | { kind: "create-community" }
  | { kind: "edit-community" }
  | { kind: "toggle-community" }
  | { kind: "delete-channel"; channel: Channel };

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
  const createCommunity = useCreateCommunity();
  const updateCommunity = useUpdateCommunity();
  const categories = [...new Set(communities.map((c) => c.category).filter(Boolean))].sort();

  const createButton = (
    <Button
      size="lg"
      className="h-11 w-full gap-1"
      icon={<UserPlus aria-hidden className="size-4.5" />}
      onClick={() => {
        createCommunity.reset();
        setDialog({ kind: "create-community" });
      }}
    >
      Create Community
    </Button>
  );

  const createDialog = dialog?.kind === "create-community" && (
    <CommunityFormModal
      categories={categories}
      pending={createCommunity.isPending}
      error={createCommunity.error}
      onClose={closeDialog}
      onSave={(input) =>
        createCommunity.mutate(input, {
          onSuccess: (created) => {
            closeDialog();
            setSelectedId(created.id);
            toast.success(`${created.name} was created.`);
          },
        })
      }
    />
  );

  if (!community) {
    return (
      <>
        <div className="flex min-h-193.25 flex-col items-center justify-center gap-4 rounded-lg border border-gray-200 bg-white p-10 text-center">
          <EmptyState title="No communities found" description={query ? "Try changing your search." : "Create the first community to get started."} />
          {!query && <div className="w-full max-w-xs">{createButton}</div>}
        </div>
        {/* Outside the centred block, so the form isn't centred too. */}
        {createDialog}
      </>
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
          {createButton}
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
              { label: "Edit", onSelect: () => { updateCommunity.reset(); setDialog({ kind: "edit-community" }); } },
              { label: community.status === "active" ? "Deactivate" : "Activate", onSelect: () => setDialog({ kind: "toggle-community" }) },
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
              empty={
                <EmptyState
                  title="No channels yet"
                  description="Create a channel to get the conversation going."
                  action={
                    <Button
                      onClick={() => setDialog({ kind: "create-channel" })}
                      className="h-10 gap-3 px-4 font-semibold"
                      icon={<Hash aria-hidden className="size-4.5" />}
                    >
                      Create Channel
                    </Button>
                  }
                />
              }
            >
              {(channels) => (
                <ChannelsTab
                  channels={channels}
                  pending={channelMutationPending}
                  onCreate={() => setDialog({ kind: "create-channel" })}
                  onOpen={(channel) => setOpenChannelId(channel.id)}
                  onEdit={(channel) => setDialog({ kind: "edit-channel", channel })}
                  onToggle={(channel) => {
                    const status = channel.status === "active" ? "inactive" : "active";
                    updateChannel.mutate(
                      { ...channel, status },
                      { onSuccess: () => toast.success(`#${channel.name} is now ${status}.`) },
                    );
                  }}
                  onDelete={(channel) => setDialog({ kind: "delete-channel", channel })}
                />
              )}
            </QueryState>
          )}
          {tab === "members" && <MembersTab communityId={community.id} />}
        </TabPanel>
      </div>

      {createDialog}
      {dialog?.kind === "edit-community" && (
        <CommunityFormModal
          initial={{ name: community.name, description: community.description, category: community.category, hasIcon: !!community.iconUrl }}
          categories={categories}
          pending={updateCommunity.isPending}
          error={updateCommunity.error}
          onClose={closeDialog}
          onSave={(input) =>
            updateCommunity.mutate(
              { id: community.id, input },
              {
                onSuccess: () => {
                  closeDialog();
                  toast.success(`${input.name} was updated.`);
                },
              },
            )
          }
        />
      )}
      {dialog?.kind === "toggle-community" && (
        <ConfirmModal
          title={community.status === "active" ? "Deactivate Community" : "Activate Community"}
          confirmLabel={community.status === "active" ? "Deactivate" : "Activate"}
          danger={community.status === "active"}
          onClose={closeDialog}
          onConfirm={async () => {
            const active = community.status !== "active";
            await updateCommunity.mutateAsync({ id: community.id, isActive: active });
            closeDialog();
            toast.success(`${community.name} is now ${active ? "active" : "inactive"}.`);
          }}
        >
          {community.status === "active"
            ? `Members won't be able to use ${community.name} until it's activated again.`
            : `${community.name} becomes available to its members again.`}
        </ConfirmModal>
      )}
      {dialog?.kind === "delete-channel" && (
        <ConfirmModal
          title="Delete Channel"
          confirmLabel="Delete"
          pendingLabel="Deleting…"
          danger
          onClose={closeDialog}
          onConfirm={async () => {
            await deleteChannel.mutateAsync(dialog.channel.id);
            closeDialog();
            toast.success(`#${dialog.channel.name} was deleted.`);
          }}
        >
          Delete #{dialog.channel.name} and its messages? This can&apos;t be undone.
        </ConfirmModal>
      )}
      {dialog?.kind === "create-channel" && (
        <ChannelFormModal
          onClose={closeDialog}
          pending={createChannel.isPending}
          error={createChannel.error}
          onSave={({ name, description }) =>
            createChannel.mutate(
              { name, description, sortOrder: channelsQuery.data?.length ?? 0 },
              {
                onSuccess: () => {
                  closeDialog();
                  toast.success(`#${name} was created.`);
                },
              },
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
            updateChannel.mutate(
              { ...dialog.channel, name, description },
              {
                onSuccess: () => {
                  closeDialog();
                  toast.success(`#${name} was updated.`);
                },
              },
            )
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
          loading={<LoadingState variant="block" label="Loading communities…" />}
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
