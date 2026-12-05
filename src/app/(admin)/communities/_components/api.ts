import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { uploadMedia } from "@/lib/media";
import type {
  Activity,
  ActivityPage,
  Channel,
  Community,
  CommunityOverview,
  CommunityPage,
  JoinRequest,
  Member,
  MemberPage,
  Post,
} from "./data";
import { initials } from "./data";

type ApiCommunity = {
  id: string;
  name: string;
  isActive: boolean;
  categoryTag: string;
  description: string;
  memberCount: number;
  channelCount: number;
  activeChannelCount: number;
  pendingFlagCount: number;
  iconMediaAsset: { secureUrl: string } | null;
};

type ApiCommunityPage = {
  page: number;
  items: ApiCommunity[];
  total: number;
  pageSize: number;
  totalPages: number;
};

type ApiOverview = {
  messagesTodayUtc: number;
  pendingFlagCount: number;
  totalChannelCount: number;
  activeChannelCount: number;
  currentMemberCount: number;
  percentChangeNewMembersVsPreviousMonth: number;
};

type ApiActivity = {
  id: string;
  actor: { fullName: string };
  createdAt: string;
  activityType: string;
};

type ApiActivityPage = {
  page: number;
  items: ApiActivity[];
  total: number;
  pageSize: number;
  totalPages: number;
};

type ApiChannel = {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
  sortOrder: number;
  unreadCount: number;
  messageCount: number;
  communityMemberCount: number;
};

type ApiMember = {
  id: string;
  user: { id: string; email: string; fullName: string };
  status: "Active" | "Muted" | "Suspended" | "Removed";
  userId: string;
  joinedAt: string;
  messageCount: number;
  mutedUntil?: string | null;
};

type ApiMemberPage = {
  page: number;
  items: ApiMember[];
  total: number;
  pageSize: number;
  totalPages: number;
};

type ApiJoinRequest = {
  id: string;
  status: string;
  student: { email: string; fullName: string };
  createdAt: string;
};

export type ApiMessage = {
  id: string;
  body: string;
  author: { fullName: string };
  channelId: string;
  createdAt: string;
  replyCount: number;
  reactionCounts: Record<string, number>;
};

type ApiMessagePage = {
  items: ApiMessage[];
  limit: number;
  hasNext: boolean;
  nextCursor?: string | null;
};

type ApiPin = { messageId: string };

const queryKeys = {
  communities: ["communities"] as const,
  communityList: (search: string, page: number) => ["communities", "list", { search, page }] as const,
  overview: (communityId: string) => ["communities", communityId, "overview"] as const,
  activities: (communityId: string, page: number) => ["communities", communityId, "activities", { page }] as const,
  channels: (communityId: string) => ["communities", communityId, "channels"] as const,
  members: (communityId: string, page: number, search: string, status: string) =>
    ["communities", communityId, "members", { page, search, status }] as const,
  joinRequests: (communityId: string) => ["communities", communityId, "join-requests"] as const,
  messages: (channelId: string, search: string) => ["communities", "channel", channelId, "messages", search] as const,
  pins: (channelId: string) => ["communities", "channel", channelId, "pins"] as const,
  reactionKeys: ["communities", "reaction-keys"] as const,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isApiCommunity(value: unknown): value is ApiCommunity {
  if (!isRecord(value)) return false;
  const icon = value.iconMediaAsset;
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.isActive === "boolean" &&
    typeof value.categoryTag === "string" &&
    typeof value.description === "string" &&
    typeof value.memberCount === "number" &&
    typeof value.channelCount === "number" &&
    typeof value.activeChannelCount === "number" &&
    typeof value.pendingFlagCount === "number" &&
    (icon === null || (isRecord(icon) && typeof icon.secureUrl === "string"))
  );
}

function toCommunity(community: ApiCommunity): Community {
  return {
    id: community.id,
    name: community.name,
    iconUrl: community.iconMediaAsset?.secureUrl ?? null,
    description: community.description,
    category: community.categoryTag,
    status: community.isActive ? "active" : "inactive",
    memberCount: community.memberCount,
    channelCount: community.channelCount,
    activeChannelCount: community.activeChannelCount,
    flagged: community.pendingFlagCount,
  };
}

function toChannel(channel: ApiChannel): Channel {
  return {
    id: channel.id,
    name: channel.name,
    description: channel.description,
    members: channel.communityMemberCount,
    messages: channel.messageCount,
    status: channel.isActive ? "active" : "inactive",
    sortOrder: channel.sortOrder,
    unread: channel.unreadCount,
  };
}

function toMember(member: ApiMember): Member {
  const statuses: Record<ApiMember["status"], Member["status"]> = {
    Active: "active",
    Muted: "muted",
    Suspended: "suspended",
    Removed: "removed",
  };
  return {
    id: member.id,
    userId: member.userId,
    name: member.user.fullName,
    email: member.user.email,
    joined: new Date(member.joinedAt).toLocaleDateString(),
    messages: member.messageCount,
    status: statuses[member.status],
    muted: member.status === "Muted" || Boolean(member.mutedUntil),
  };
}

function toActivity(activity: ApiActivity): Activity {
  return {
    id: activity.id,
    name: activity.actor.fullName,
    action: activity.activityType.replace(/([a-z0-9])([A-Z])/g, "$1 $2"),
    time: new Date(activity.createdAt).toLocaleString(),
  };
}

function toPost(message: ApiMessage, pinnedMessageIds: Set<string>): Post {
  return {
    id: message.id,
    channelId: message.channelId,
    initials: initials(message.author.fullName),
    author: message.author.fullName,
    time: new Date(message.createdAt).toLocaleString(),
    text: message.body,
    reactions: Object.entries(message.reactionCounts).map(([emoji, count]) => ({ emoji, count })),
    replies: message.replyCount,
    pinned: pinnedMessageIds.has(message.id),
  };
}

export function useCommunities(search: string, page: number) {
  return useQuery<CommunityPage>({
    queryKey: queryKeys.communityList(search, page),
    queryFn: async () => {
      const result = await api<ApiCommunityPage>("/communities/admin", {
        query: { page, pageSize: 20, search },
      });
      if (!isRecord(result) || !Array.isArray(result.items) || !result.items.every(isApiCommunity)) {
        throw new Error(
          "The communities endpoint returned an unexpected response. Expected a paginated result with community items.",
        );
      }
      return { ...result, items: result.items.map(toCommunity) };
    },
  });
}

export function useCommunityOverview(communityId: string) {
  return useQuery<CommunityOverview>({
    queryKey: queryKeys.overview(communityId),
    enabled: Boolean(communityId),
    queryFn: async () => {
      const result = await api<ApiOverview>(`/communities/admin/${encodeURIComponent(communityId)}/overview`);
      return {
        messagesToday: result.messagesTodayUtc,
        pendingFlags: result.pendingFlagCount,
        totalChannels: result.totalChannelCount,
        activeChannels: result.activeChannelCount,
        currentMembers: result.currentMemberCount,
        memberChangePercent: result.percentChangeNewMembersVsPreviousMonth,
      };
    },
  });
}

export function useCommunityActivities(communityId: string, page: number) {
  return useQuery<ActivityPage>({
    queryKey: queryKeys.activities(communityId, page),
    enabled: Boolean(communityId),
    queryFn: async () => {
      const result = await api<ApiActivityPage>(`/communities/admin/${encodeURIComponent(communityId)}/activities`, {
        query: { page, pageSize: 20 },
      });
      return { ...result, items: result.items.map(toActivity) };
    },
  });
}

export function useCommunityChannels(communityId: string) {
  return useQuery<Channel[]>({
    queryKey: queryKeys.channels(communityId),
    enabled: Boolean(communityId),
    queryFn: async () => {
      const result = await api<ApiChannel[]>(`/communities/admin/${encodeURIComponent(communityId)}/channels`);
      return result.map(toChannel);
    },
  });
}

export function useCommunityMembers(communityId: string, page: number, search: string, status: string) {
  return useQuery<MemberPage>({
    queryKey: queryKeys.members(communityId, page, search, status),
    enabled: Boolean(communityId),
    queryFn: async () => {
      const result = await api<ApiMemberPage>(`/communities/admin/${encodeURIComponent(communityId)}/members`, {
        query: { page, pageSize: 20, search, status: status || undefined },
      });
      return { ...result, items: result.items.map(toMember) };
    },
  });
}

export function useCommunityJoinRequests(communityId: string) {
  return useQuery<JoinRequest[]>({
    queryKey: queryKeys.joinRequests(communityId),
    enabled: Boolean(communityId),
    queryFn: async () => {
      const result = await api<ApiJoinRequest[]>(`/communities/admin/${encodeURIComponent(communityId)}/join-requests`);
      return result
        .filter((request) => request.status === "Pending")
        .map((request) => ({
          id: request.id,
          name: request.student.fullName,
          email: request.student.email,
          requested: new Date(request.createdAt).toLocaleDateString(),
        }));
    },
  });
}

export function useCommunityChat(channelId: string, search: string) {
  return useInfiniteQuery({
    queryKey: queryKeys.messages(channelId, search),
    enabled: Boolean(channelId),
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) =>
      api<ApiMessagePage>(`/communities/admin/channels/${encodeURIComponent(channelId)}/messages`, {
        query: { cursor: pageParam, limit: 20, search },
      }),
    getNextPageParam: (lastPage) => (lastPage.hasNext ? lastPage.nextCursor ?? undefined : undefined),
  });
}

export function useCommunityPins(channelId: string) {
  return useQuery<ApiPin[]>({
    queryKey: queryKeys.pins(channelId),
    enabled: Boolean(channelId),
    queryFn: () => api<ApiPin[]>(`/communities/admin/channels/${encodeURIComponent(channelId)}/pins`),
  });
}

export function useCommunityReactionKeys() {
  return useQuery<{ reactionKeys: string[] }>({
    queryKey: queryKeys.reactionKeys,
    queryFn: () => api<{ reactionKeys: string[] }>("/communities/admin/reaction-keys"),
  });
}

/** What the Create / Edit Community form sends. A new `icon` file is uploaded first; leave it out to keep the current icon. */
export type CommunityInput = { name: string; description: string; category: string; icon?: File };

/**
 * Uploads the community icon (purpose COMMUNITY_ICON). A new community has no
 * id yet, so its icon is uploaded with an empty context (the backend files it
 * under ".../icon/new/"); an existing one passes its id.
 */
async function uploadCommunityIcon(file: File, communityId?: string) {
  const asset = await uploadMedia({ purpose: "COMMUNITY_ICON", context: communityId ? { communityId } : {}, file });
  return { ...asset, resourceType: "image" };
}

/** POST /communities/admin — name, description and category; the icon is optional. Returns the new community. */
export function useCreateCommunity() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: CommunityInput) => {
      const icon = input.icon ? await uploadCommunityIcon(input.icon) : undefined;
      const created = await api<ApiCommunity>("/communities/admin", {
        method: "POST",
        body: { name: input.name, description: input.description, categoryTag: input.category, ...(icon && { icon }) },
      });
      return toCommunity(created);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.communities }),
  });
}

/** PATCH /communities/admin/:id — edit the details, or switch the community on / off (`isActive`). */
export function useUpdateCommunity() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input, isActive }: { id: string; input?: CommunityInput; isActive?: boolean }) => {
      const icon = input?.icon ? await uploadCommunityIcon(input.icon, id) : undefined;
      return api(`/communities/admin/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: {
          ...(input && { name: input.name, description: input.description, categoryTag: input.category }),
          ...(icon && { icon }),
          ...(isActive !== undefined && { isActive }),
        },
      });
    },
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.communities }),
  });
}

export function useCreateChannel(communityId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (draft: { name: string; description: string; sortOrder: number }) =>
      api(`/communities/admin/${encodeURIComponent(communityId)}/channels`, { method: "POST", body: draft }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.channels(communityId) }),
        client.invalidateQueries({ queryKey: queryKeys.communityList("", 1).slice(0, 2) }),
        client.invalidateQueries({ queryKey: queryKeys.overview(communityId) }),
      ]);
    },
  });
}

export function useUpdateChannel(communityId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (channel: Channel) =>
      api(`/communities/admin/channels/${encodeURIComponent(channel.id)}`, {
        method: "PATCH",
        body: {
          name: channel.name,
          isActive: channel.status === "active",
          sortOrder: channel.sortOrder,
          description: channel.description,
        },
      }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.channels(communityId) }),
        client.invalidateQueries({ queryKey: queryKeys.communityList("", 1).slice(0, 2) }),
        client.invalidateQueries({ queryKey: queryKeys.overview(communityId) }),
      ]);
    },
  });
}

export function useDeleteChannel(communityId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (channelId: string) =>
      api(`/communities/admin/channels/${encodeURIComponent(channelId)}`, { method: "DELETE" }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.channels(communityId) }),
        client.invalidateQueries({ queryKey: queryKeys.communityList("", 1).slice(0, 2) }),
        client.invalidateQueries({ queryKey: queryKeys.overview(communityId) }),
      ]);
    },
  });
}

export function useJoinRequestAction(communityId: string, action: "approve" | "reject") {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, feedback }: { requestId: string; feedback?: string }) =>
      api(`/communities/admin/join-requests/${encodeURIComponent(requestId)}/${action}`, {
        method: "POST",
        ...(action === "reject" ? { body: { feedback: feedback ?? "" } } : {}),
      }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.joinRequests(communityId) }),
        client.invalidateQueries({ queryKey: ["communities", communityId, "members"] }),
        client.invalidateQueries({ queryKey: queryKeys.overview(communityId) }),
        client.invalidateQueries({ queryKey: ["communities", "list"] }),
      ]);
    },
  });
}

export function useCommunityMemberAction(
  communityId: string,
  action: "mute" | "unmute" | "suspend" | "unsuspend" | "remove",
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) =>
      api(
        `/communities/admin/${encodeURIComponent(communityId)}/members/${encodeURIComponent(userId)}/${action}`,
        { method: "POST" },
      ),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["communities", communityId, "members"] }),
        client.invalidateQueries({ queryKey: queryKeys.overview(communityId) }),
        client.invalidateQueries({ queryKey: ["communities", "list"] }),
      ]);
    },
  });
}

export function useSendCommunityMessage(communityId: string, channelId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (text: string) =>
      api(`/communities/admin/channels/${encodeURIComponent(channelId)}/messages`, {
        method: "POST",
        body: JSON.stringify({ body: text, attachments: [] }),
      }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["communities", "channel", channelId, "messages"] }),
        client.invalidateQueries({ queryKey: queryKeys.pins(channelId) }),
        client.invalidateQueries({ queryKey: queryKeys.channels(communityId) }),
        client.invalidateQueries({ queryKey: queryKeys.overview(communityId) }),
        client.invalidateQueries({ queryKey: ["communities", "list"] }),
      ]);
    },
  });
}

export function useCommunityMessageAction(
  communityId: string,
  channelId: string,
  action: "react" | "pin" | "unpin" | "delete",
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ messageId, reactionKey }: { messageId: string; reactionKey?: string }) => {
      const encodedMessageId = encodeURIComponent(messageId);
      if (action === "react") {
        return api(`/communities/admin/messages/${encodedMessageId}/reactions`, {
          method: "POST",
          body: { reactionKey: reactionKey ?? "" },
        });
      }
      if (action === "pin") return api(`/communities/admin/messages/${encodedMessageId}/pin`, { method: "POST" });
      if (action === "unpin") {
        return api(`/communities/admin/channels/${encodeURIComponent(channelId)}/pins/${encodedMessageId}`, {
          method: "DELETE",
        });
      }
      return api(`/communities/admin/messages/${encodedMessageId}`, { method: "DELETE" });
    },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ["communities", "channel", channelId, "messages"] }),
        client.invalidateQueries({ queryKey: queryKeys.pins(channelId) }),
        client.invalidateQueries({ queryKey: queryKeys.channels(communityId) }),
        client.invalidateQueries({ queryKey: queryKeys.overview(communityId) }),
        client.invalidateQueries({ queryKey: ["communities", "list"] }),
      ]);
    },
  });
}

export { toPost };
