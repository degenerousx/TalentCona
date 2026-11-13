import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { mediaViewUrl, uploadMedia } from "@/lib/media";
import type { ChatMessage, FinalProjectStatus, Mentee, MenteeSessions } from "./data";

/*
 * The signed-in admin's mentees, their sessions and the chat with them. Shapes
 * are from the Postman examples, folders "mentorship / mentor's side",
 * "mentorship / sessions" and "mentorship / chatting".
 */

type ApiMentee = {
  mentorAssignmentId: string;
  enrollmentId: string;
  studentId: string;
  studentFullName: string;
  studentFirstName: string;
  studentLastName: string;
  profileAvatarUrl: string | null;
  programId: string;
  programTitle: string;
  /** See `ENROLLMENT_STATUS`. */
  enrollmentStatus: string;
  matchedAt: string | null;
  courseProgressPercent: number;
  sessionsCompletedCount: number;
  /** The next booked session (`title` is its topic), or null. */
  nextSession: { id: string; title: string; startsAt: string } | null;
  /** See `FINAL_PROJECT`. */
  finalProjectStatus: string | null;
  unreadCount: number;
};

type ApiSession = {
  id: string;
  topic: string;
  eventType: string;
  /** Seen: "PendingMentorApproval", "Confirmed", "Completed", "Cancelled". */
  status: string;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
};

type ApiChatMessage = {
  id: string;
  conversationId: string;
  senderUserId: string;
  body: string | null;
  createdAt: string;
  sender: { id: string; fullName: string; userType: string };
  attachments: { id: string; mediaAssetId: string; mediaAsset?: { resourceType?: string; mimeType?: string } }[];
};

type ApiConversation = { id: string };

type CursorPage<T> = { items: T[]; limit: number; hasNext: boolean; nextCursor: string | null };

/**
 * Which of the mentee's two conversations (mentor or advisor) is the admin's.
 * Admins take part as Program Advisors (`isProgramAdvisor` in Admin Management,
 * `advisorId` on the student's assignment); mentors use the mentor app.
 * `targetRole` is "Mentor" or "Advisor" (confirmed by the backend, 2026-11-10).
 */
const TARGET_ROLE = "Advisor";

const keys = {
  list: ["my-mentees", "list"] as const,
  detail: (id: string) => ["my-mentees", "detail", id] as const,
  sessions: (id: string) => ["my-mentees", "sessions", id] as const,
  messages: (id: string) => ["my-mentees", "messages", id] as const,
  image: (mediaAssetId: string) => ["my-mentees", "image", mediaAssetId] as const,
};

/* -------------------------------------------------------------------------- */
/* Mapping                                                                    */
/* -------------------------------------------------------------------------- */

/** The backend's `MentorFinalProjectCardStatus` enum (confirmed 2026-11-10). */
const FINAL_PROJECT: Record<string, FinalProjectStatus> = {
  NotAssigned: "Not Assigned", // no final project created for the mentee
  WizardDraft: "Draft", // created, still a draft on the mentor's side
  Published: "Not Started", // published to the mentee, not started
  StudentDraft: "In Progress", // the mentee is working on it
  PendingReview: "Pending Review", // submitted, waiting for review
  Graded: "Graded",
};

/** The backend's `EnrollmentStatus` enum (confirmed 2026-11-10). */
const ENROLLMENT_STATUS: Record<string, string> = {
  PendingPayment: "Pending Payment",
  PendingFunding: "Pending Funding",
  PendingLoanApproval: "Pending Loan Approval",
  PendingMentorMatch: "Awaiting Mentor",
  Active: "Active",
  Completed: "Completed",
  Withdrawn: "Withdrawn",
  Suspended: "Suspended",
  Cancelled: "Cancelled",
};

const EVENT_TYPES: Record<string, string> = {
  LearningSession: "Learning Session",
  MentorshipSession: "Mentorship Session",
  ProjectSession: "Project Session",
};

/** "InProgress" → "In Progress". */
const words = (code: string) => code.replace(/([a-z])([A-Z])/g, "$1 $2");

const THEMES: Mentee["theme"][] = ["blue", "purple", "teal"];

/** The same mentee always gets the same colours. */
function themeFor(id: string) {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return THEMES[hash % THEMES.length];
}

const time = (d: Date) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

const dayDiff = (d: Date) => {
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  return Math.round((start(d) - start(new Date())) / 86_400_000);
};

const sameYear = (d: Date) => d.getFullYear() === new Date().getFullYear();

/** "Today, 2:00 PM", "Tomorrow, 3:00 PM", "Jan 10, 2:00 PM". */
function when(iso: string) {
  const d = new Date(iso);
  const diff = dayDiff(d);
  const day =
    diff === 0
      ? "Today"
      : diff === 1
        ? "Tomorrow"
        : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: sameYear(d) ? undefined : "numeric" });
  return `${day}, ${time(d)}`;
}

/** "Jan 5, 2026 - 1 hour" / "- 45 min". */
function pastWhen(s: ApiSession) {
  const date = new Date(s.startsAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const m = s.durationMinutes;
  const length = m % 60 === 0 ? `${m / 60} hour${m === 60 ? "" : "s"}` : `${m} min`;
  return `${date} - ${length}`;
}

/** Separator label for a chat day: "Today", "Yesterday", "Mon, Jan 5". */
function chatDay(d: Date) {
  const diff = dayDiff(d);
  if (diff === 0) return "Today";
  if (diff === -1) return "Yesterday";
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: sameYear(d) ? undefined : "numeric",
  });
}

function toMentee(m: ApiMentee): Mentee {
  const next = m.nextSession?.startsAt;
  const finalProject = m.finalProjectStatus ? FINAL_PROJECT[m.finalProjectStatus] : "Not Assigned";
  if (!finalProject) console.warn(`[my-mentees] unknown final project status "${m.finalProjectStatus}"`);
  const name = m.studentFullName || `${m.studentFirstName} ${m.studentLastName}`.trim();
  return {
    id: m.mentorAssignmentId,
    name,
    firstName: m.studentFirstName || name.split(" ")[0],
    initials: [m.studentFirstName, m.studentLastName]
      .filter(Boolean)
      .map((w) => w[0].toUpperCase())
      .join(""),
    program: m.programTitle,
    theme: themeFor(m.mentorAssignmentId),
    progress: Math.round(m.courseProgressPercent ?? 0),
    sessionsCompleted: m.sessionsCompletedCount ?? 0,
    nextSession: next ? when(next) : null,
    finalProject: finalProject ?? "Not Assigned",
    status: ENROLLMENT_STATUS[m.enrollmentStatus] ?? words(m.enrollmentStatus),
    joined: m.matchedAt
      ? new Date(m.matchedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : "—",
  };
}

function toMenteeSessions(sessions: ApiSession[]): MenteeSessions {
  const now = Date.now();
  const title = (s: ApiSession) => s.topic || EVENT_TYPES[s.eventType] || words(s.eventType);
  return {
    upcoming: sessions
      .filter(
        (s) => (s.status === "Confirmed" || s.status === "PendingMentorApproval") && Date.parse(s.endsAt) >= now,
      )
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .map((s) => ({
        id: s.id,
        title: title(s),
        when: when(s.startsAt),
        status: s.status === "Confirmed" ? "Confirmed" : "Pending",
      })),
    history: sessions
      .filter((s) => s.status === "Completed")
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt))
      .map((s) => ({ id: s.id, title: title(s), when: pastWhen(s) })),
  };
}

function toMessage(m: ApiChatMessage): ChatMessage {
  const d = new Date(m.createdAt);
  const images = m.attachments
    .filter((a) => (a.mediaAsset?.resourceType ?? "image") === "image")
    .map((a) => ({ mediaAssetId: a.mediaAssetId }));
  return {
    id: m.id,
    // Everything the student didn't send is from the admin's side of the conversation.
    from: m.sender.userType === "Student" ? "mentee" : "me",
    time: time(d),
    day: chatDay(d),
    text: m.body?.trim() || undefined,
    images: images.length ? images : undefined,
  };
}

/* -------------------------------------------------------------------------- */
/* Queries                                                                    */
/* -------------------------------------------------------------------------- */

/** Every page of a cursor-paged list. */
async function fetchAll<T>(path: string, query: Record<string, string | number | boolean> = {}) {
  const items: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await api<CursorPage<T>>(path, { query: { ...query, limit: 100, cursor } });
    items.push(...page.items);
    cursor = page.hasNext && page.nextCursor ? page.nextCursor : undefined;
  } while (cursor);
  return items;
}

const assignmentPath = (id: string) => encodeURIComponent(id);

export function useMentees() {
  return useQuery({
    queryKey: keys.list,
    queryFn: async () => (await fetchAll<ApiMentee>("/mentorship/my-mentees")).map(toMentee),
  });
}

/** `id` is the mentor assignment id. */
export function useMentee(id: string) {
  return useQuery({
    queryKey: keys.detail(id),
    queryFn: async () => toMentee(await api<ApiMentee>(`/mentorship/my-mentees/${assignmentPath(id)}`)),
  });
}

/** The mentee's upcoming sessions (confirmed or awaiting the admin) and completed ones. */
export function useMenteeSessions(id: string) {
  return useQuery({
    queryKey: keys.sessions(id),
    queryFn: async () =>
      toMenteeSessions(await fetchAll<ApiSession>("/mentorship/sessions", { mentorAssignmentId: id })),
  });
}

/* -------------------------------------------------------------------------- */
/* Chat                                                                       */
/* -------------------------------------------------------------------------- */

/** Checked every 15 s while the chat is open — there is no push channel. */
const CHAT_POLL_MS = 15_000;

export function useChatMessages(id: string) {
  return useQuery({
    queryKey: keys.messages(id),
    queryFn: async () => {
      const items = await fetchAll<ApiChatMessage>(`/mentorship/my-assignments/${assignmentPath(id)}/chat/messages`, {
        targetRole: TARGET_ROLE,
      });
      return items.sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(toMessage);
    },
    refetchInterval: CHAT_POLL_MS,
  });
}

/** Clears the mentee's unread badge. Fire-and-forget: a failure only leaves the count. */
export function useMarkChatRead(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api(`/mentorship/my-assignments/${assignmentPath(id)}/chat/read`, {
        method: "POST",
        query: { targetRole: TARGET_ROLE },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.list }),
  });
}

/**
 * Send text and/or images. Images are uploaded to Cloudinary first
 * (`CHAT_ATTACHMENT`, scoped to the conversation, which is opened if new).
 */
export function useSendMessage(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ text, files = [] }: { text?: string; files?: File[] }) => {
      const attachments = [];
      if (files.length) {
        const conversation = await api<ApiConversation>(
          `/mentorship/my-assignments/${assignmentPath(id)}/chat/conversation`,
          { method: "POST", query: { targetRole: TARGET_ROLE } },
        );
        for (const file of files) {
          const uploaded = await uploadMedia({
            purpose: "CHAT_ATTACHMENT",
            context: { conversationId: conversation.id },
            file,
          });
          attachments.push({
            publicId: uploaded.publicId,
            url: uploaded.url,
            mimeType: uploaded.mimeType,
            resourceType: "image",
          });
        }
      }
      return api(`/mentorship/my-assignments/${assignmentPath(id)}/chat/messages`, {
        method: "POST",
        body: { targetRole: TARGET_ROLE, body: text ?? "", attachments },
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.messages(id) }),
  });
}

/** A viewable link for a chat image (they're stored privately; links last 15 minutes). */
export function useChatImageUrl(mediaAssetId: string) {
  return useQuery({
    queryKey: keys.image(mediaAssetId),
    queryFn: () => mediaViewUrl(mediaAssetId),
    staleTime: 10 * 60_000,
    gcTime: 14 * 60_000,
  });
}
