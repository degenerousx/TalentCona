export type ActiveState = "active" | "inactive";
export type MemberStatus = "active" | "muted" | "suspended" | "removed";

export type Community = {
  id: string;
  name: string;
  iconUrl: string | null;
  description: string;
  category: string;
  status: ActiveState;
  memberCount: number;
  channelCount: number;
  activeChannelCount: number;
  flagged: number;
};

export type CommunityPage = {
  items: Community[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type Channel = {
  id: string;
  name: string;
  description: string;
  members: number;
  messages: number;
  status: ActiveState;
  sortOrder: number;
  unread: number;
};

export type Member = {
  id: string;
  userId: string;
  name: string;
  email: string;
  joined: string;
  messages: number;
  status: MemberStatus;
  muted: boolean;
};

export type MemberPage = {
  items: Member[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type JoinRequest = {
  id: string;
  name: string;
  email: string;
  requested: string;
};

export type Activity = { id: string; name: string; action: string; time: string };

export type ActivityPage = {
  items: Activity[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type CommunityOverview = {
  messagesToday: number;
  pendingFlags: number;
  totalChannels: number;
  activeChannels: number;
  currentMembers: number;
  memberChangePercent: number;
};

export type Reaction = { emoji: string; count: number };

/** Reactions offered by the picker. Chosen by the frontend: the backend has no reaction-keys endpoint. */
export const REACTION_EMOJIS = ["👍", "❤️", "😂", "🎉", "😮", "😢", "🙏", "🔥"] as const;

export type Post = {
  id: string;
  channelId: string;
  initials: string;
  author: string;
  time: string;
  text: string;
  reactions: Reaction[];
  replies: number;
  pinned: boolean;
};

export type MessagePage = {
  items: Post[];
  limit: number;
  hasNext: boolean;
  nextCursor?: string | null;
};

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");
