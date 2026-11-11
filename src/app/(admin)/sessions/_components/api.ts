import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { WEEK_DAYS, type Session, type SessionRequest, type SessionStatus, type WeekDay, type WeeklyAvailability } from "./data";

/*
 * Mentorship sessions, seen from the facilitator's side (the signed-in admin is
 * the mentor). Shapes are from the Postman examples, folder "mentorship / sessions".
 */

type ApiPerson = { id: string; fullName: string; profileAvatarUrl?: string | null };

type ApiSession = {
  id: string;
  mentorAssignmentId: string;
  studentUserId: string;
  facilitatorUserId: string;
  facilitatorRole: "Mentor" | "Advisor";
  /** "LearningSession" | "MentorshipSession" | "ProjectSession" | "Other" */
  eventType: string;
  topic: string;
  discussionNotes: string | null;
  /** Seen: "PendingMentorApproval", "Confirmed", "Completed", "Cancelled". */
  status: string;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  meetingUrl: string | null;
  /** List endpoints embed the people; the single-session endpoint doesn't. */
  student?: ApiPerson;
  /** Ratings left on the session (history embeds them). */
  participantFeedback?: { authorUserId: string; technicalQualityRating: number | null }[];
};

type ApiSessionRequest = {
  id: string;
  sessionId: string;
  kind: "NewBooking" | "Reschedule" | "Cancellation";
  status: string;
  initiatorUserId: string;
  proposedStartsAt: string | null;
  proposedEndsAt: string | null;
  reason: string | null;
  cancellationReason: string | null;
  cancellationOtherText: string | null;
  session: ApiSession;
};

type ApiHistoryItem = { session: ApiSession };

type ApiSessionDetail = {
  session: ApiSession;
  join: { allowed: boolean; meetingUrl: string | null; startsAt: string; endsAt: string };
  serverTime: string;
};

/** Only the fields used to name the student and program of a session. */
type ApiMentee = { mentorAssignmentId: string; studentFullName: string; programTitle: string };

type CursorPage<T> = { items: T[]; limit: number; hasNext: boolean; nextCursor: string | null };

type ApiAvailableDays = { items: { date: string; hasAvailability: boolean }[] };

type ApiAvailableSlots = {
  date: string;
  timeZone: string;
  /** Length of each slot. */
  durationMinutes: number;
  items: { startLocal: string; endLocal: string; startUtc: string; endUtc: string }[];
};

const keys = {
  all: ["sessions"] as const,
  upcoming: ["sessions", "upcoming"] as const,
  requests: ["sessions", "requests"] as const,
  recent: ["sessions", "recent"] as const,
  detail: (id: string) => ["sessions", "detail", id] as const,
  mentees: ["sessions", "mentees"] as const,
  myAvailability: ["sessions", "my-availability"] as const,
  days: (assignmentId: string, role: string, month: string) => ["sessions", "days", assignmentId, role, month] as const,
  slots: (assignmentId: string, role: string, date: string) => ["sessions", "slots", assignmentId, role, date] as const,
};

/* -------------------------------------------------------------------------- */
/* Mapping                                                                    */
/* -------------------------------------------------------------------------- */

const STATUS: Record<string, SessionStatus> = {
  PendingMentorApproval: "Pending",
  Confirmed: "Confirmed",
  Completed: "Completed",
  Cancelled: "Cancelled",
  Declined: "Declined",
};

const EVENT_TYPES: Record<string, string> = {
  LearningSession: "Learning Session",
  MentorshipSession: "Mentorship Session",
  ProjectSession: "Project Session",
  Other: "Other",
};

/** Facilitator cancel reasons. "Student requested" has no enum of its own on this side, so it goes as Other. */
const CANCEL_REASONS: Record<string, { reason: string; otherText?: string }> = {
  "Unexpected scheduling conflict": { reason: "UnexpectedSchedulingConflict" },
  "Personal emergency": { reason: "PersonalEmergency" },
  "Student requested cancellation": { reason: "Other", otherText: "Student requested cancellation" },
  "Technical difficulties": { reason: "TechnicalDifficulties" },
  Other: { reason: "Other" },
};

const CANCEL_REASON_LABELS: Record<string, string> = {
  UnexpectedSchedulingConflict: "Unexpected scheduling conflict",
  PersonalEmergency: "Personal emergency",
  FacilitatorRequestedCancellation: "Mentor requested cancellation",
  TechnicalDifficulties: "Technical difficulties",
  Other: "Other",
};

/** "LearningSession" → "Learning Session" for codes not listed above. */
const words = (code: string) => code.replace(/([a-z])([A-Z])/g, "$1 $2");

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

const time = (d: Date) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

const dayDiff = (d: Date) => {
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  return Math.round((start(d) - start(new Date())) / 86_400_000);
};

/** "Jan 10" this year, "Jan 10, 2027" otherwise. */
const shortDate = (d: Date) =>
  d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: d.getFullYear() === new Date().getFullYear() ? undefined : "numeric",
  });

/** "Today, 2:00 PM", "Tomorrow, 3:00 PM", "Jan 10, 2:00 PM". */
function when(iso: string) {
  const d = new Date(iso);
  const diff = dayDiff(d);
  const day = diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : diff === -1 ? "Yesterday" : shortDate(d);
  return `${day}, ${time(d)}`;
}

/** Names come from the session when embedded, else from the mentee list. */
type MenteeLookup = Map<string, { name: string; program: string }>;

function toSession(s: ApiSession, mentees: MenteeLookup, past = false): Session {
  const mentee = s.student?.fullName || mentees.get(s.mentorAssignmentId)?.name || "Student";
  const status = STATUS[s.status] ?? (words(s.status) as SessionStatus);
  const mine = s.participantFeedback?.find((f) => f.authorUserId === s.facilitatorUserId);
  return {
    id: s.id,
    mentee,
    initials: initialsOf(mentee),
    topic: s.topic || EVENT_TYPES[s.eventType] || words(s.eventType),
    when: past
      ? new Date(s.startsAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : when(s.startsAt),
    status,
    assignmentId: s.mentorAssignmentId,
    facilitatorRole: s.facilitatorRole,
    startsAt: s.startsAt,
    endsAt: s.endsAt,
    durationMinutes: s.durationMinutes,
    // Unknown (undefined) when the endpoint doesn't embed feedback.
    feedback: s.participantFeedback ? (mine ? { rating: mine.technicalQualityRating } : null) : undefined,
  };
}

function toRequest(r: ApiSessionRequest, mentees: MenteeLookup): SessionRequest | null {
  const s = r.session;
  const base = {
    id: r.id,
    student: s.student?.fullName || mentees.get(s.mentorAssignmentId)?.name || "Student",
    program: mentees.get(s.mentorAssignmentId)?.program ?? "",
    topic: s.topic || EVENT_TYPES[s.eventType] || words(s.eventType),
  };

  if (r.kind === "NewBooking") {
    const start = new Date(r.proposedStartsAt ?? s.startsAt);
    return {
      ...base,
      kind: "session",
      date: start.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }),
      time: `${time(start)} (${s.durationMinutes} minutes)`,
      eventType: EVENT_TYPES[s.eventType] ?? words(s.eventType),
      discuss: s.discussionNotes?.trim() || "None",
    };
  }
  if (r.kind === "Reschedule") {
    const proposed = new Date(r.proposedStartsAt ?? s.startsAt);
    return {
      ...base,
      kind: "reschedule",
      reason: r.reason?.trim() || "No reason given.",
      currentTime: when(s.startsAt),
      proposedDate: proposed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      proposedTime: time(proposed),
    };
  }
  if (r.kind === "Cancellation") {
    const code = r.cancellationReason ?? r.reason ?? "";
    const label = CANCEL_REASON_LABELS[code] ?? (code ? words(code) : "");
    const other = r.cancellationOtherText?.trim();
    return {
      ...base,
      kind: "cancellation",
      when: when(s.startsAt),
      reason: [label === "Other" && other ? "" : label, other].filter(Boolean).join(" — ") || "No reason given.",
    };
  }
  console.warn(`[sessions] skipped request ${r.id} with unknown kind "${r.kind}"`);
  return null;
}

/* -------------------------------------------------------------------------- */
/* Fetching                                                                   */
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

/**
 * The admin's mentees, to name the student and program of a session: requests
 * and the single-session endpoint don't carry the program (or, for a single
 * session, the student).
 */
function useMenteeLookup() {
  return useQuery<MenteeLookup>({
    queryKey: keys.mentees,
    queryFn: async () => {
      const mentees = await fetchAll<ApiMentee>("/mentorship/my-mentees");
      return new Map(
        mentees.map((m) => [m.mentorAssignmentId, { name: m.studentFullName, program: m.programTitle }]),
      );
    },
    staleTime: 5 * 60_000,
  });
}

const byStart = (a: Session, b: Session) => a.startsAt.localeCompare(b.startsAt);

/** Confirmed sessions still to come. Pending bookings show under requests instead. */
export function useUpcomingSessions() {
  const mentees = useMenteeLookup();
  return useQuery({
    queryKey: keys.upcoming,
    queryFn: () => fetchAll<ApiSession>("/mentorship/sessions", { upcomingOnly: true }),
    select: (items) =>
      items
        .filter((s) => s.status === "Confirmed")
        .map((s) => toSession(s, mentees.data ?? new Map()))
        .sort(byStart),
  });
}

/** Booking, reschedule and cancellation requests from students, waiting for the admin. */
export function usePendingRequests() {
  const mentees = useMenteeLookup();
  return useQuery({
    queryKey: keys.requests,
    queryFn: () => fetchAll<ApiSessionRequest>("/mentorship/sessions/pending-requests"),
    select: (items) =>
      items
        // Requests the admin raised wait on the student, not on the admin.
        .filter((r) => r.status === "Pending" && r.initiatorUserId !== r.session.facilitatorUserId)
        .map((r) => toRequest(r, mentees.data ?? new Map()))
        .filter((r): r is SessionRequest => r !== null),
  });
}

/** The latest past sessions (one page, newest first). */
export function useRecentSessions() {
  const mentees = useMenteeLookup();
  return useQuery({
    queryKey: keys.recent,
    queryFn: async () =>
      (await api<CursorPage<ApiHistoryItem>>("/mentorship/sessions/history", { query: { limit: 20 } })).items,
    select: (items) =>
      items
        .map((i) => toSession(i.session, mentees.data ?? new Map(), true))
        .sort((a, b) => byStart(b, a)),
  });
}

/** One session, for the call and "session ended" screens. */
export function useSessionDetail(sessionId: string) {
  const mentees = useMenteeLookup();
  return useQuery({
    queryKey: keys.detail(sessionId),
    queryFn: () => api<ApiSessionDetail>(`/mentorship/sessions/${encodeURIComponent(sessionId)}`),
    select: (d) => ({
      session: toSession(d.session, mentees.data ?? new Map()),
      /** Whether the backend lets the admin join yet, and the meeting link once it does. */
      join: { allowed: d.join.allowed, meetingUrl: d.join.meetingUrl ?? d.session.meetingUrl },
    }),
  });
}

/** Only web links are opened — the URL comes from the backend's conference provider. */
function webUrl(value: string | null | undefined) {
  try {
    const url = new URL(value ?? "");
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * How early a Confirmed session can be joined (the backend's
 * MENTORSHIP_JOIN_EARLY_MINUTES, default 10). Joining is open from then until
 * `endsAt`. The backend has the final say through `join.allowed`.
 */
const JOIN_EARLY_MINUTES = 10;

/** When the Join button starts working, e.g. 1:50 PM for a 2:00 PM session. */
export const joinOpensAt = (startsAt: string) => new Date(new Date(startsAt).getTime() - JOIN_EARLY_MINUTES * 60_000);

/** "Today, 1:50 PM", "Tomorrow, 2:50 PM", "Jan 10, 1:50 PM". */
export const joinOpensLabel = (startsAt: string) => when(joinOpensAt(startsAt).toISOString());

/**
 * Join a session: open its meeting link in `tab`, a tab the caller opened in
 * the click handler (a tab opened after an await is blocked as a popup). The
 * backend decides when joining is allowed, so the session is fetched first.
 * Closes the tab and throws when the session can't be joined.
 */
export async function joinSession(sessionId: string, tab: Window | null) {
  try {
    const { join, session, serverTime } = await api<ApiSessionDetail>(
      `/mentorship/sessions/${encodeURIComponent(sessionId)}`,
    );
    const url = webUrl(join.meetingUrl ?? session.meetingUrl);
    if (!join.allowed) {
      // Judged on the server's clock, which is what `allowed` uses.
      const now = new Date(serverTime ?? Date.now());
      if (session.status !== "Confirmed") throw new Error("Only confirmed sessions can be joined.");
      if (now >= new Date(session.endsAt)) throw new Error("This session has already ended.");
      throw new Error(
        `You can join from ${joinOpensLabel(session.startsAt)}, ${JOIN_EARLY_MINUTES} minutes before the start.`,
      );
    }
    if (!url) throw new Error("The meeting link isn't ready yet. Try again in a moment.");
    if (tab) {
      tab.opener = null;
      tab.location.href = url;
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  } catch (err) {
    tab?.close();
    throw err;
  }
}

/* -------------------------------------------------------------------------- */
/* Availability (for reschedule)                                              */
/* -------------------------------------------------------------------------- */

/** The browser's time zone, e.g. "Africa/Lagos" — days and slots are worked out in it. */
const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** "2026-01-09" for a local date. */
export const dateKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * Which days of `month` the session's facilitator (the admin) has free time,
 * as a set of `dateKey`s. Availability is per mentor assignment and role.
 */
export function useAvailableDays(session: Session, month: Date) {
  const from = new Date(month.getFullYear(), month.getMonth(), 1);
  const to = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  return useQuery({
    queryKey: keys.days(session.assignmentId, session.facilitatorRole, dateKey(from)),
    queryFn: () =>
      api<ApiAvailableDays>(`/mentorship/sessions/assignments/${encodeURIComponent(session.assignmentId)}/availability/days`, {
        query: { from: dateKey(from), to: dateKey(to), timeZone: timeZone(), facilitatorRole: session.facilitatorRole },
      }),
    select: (d) => new Set(d.items.filter((i) => i.hasAvailability).map((i) => i.date)),
  });
}

export type StartTime = { label: string; startsAt: Date };

/**
 * Bookable start times on `date` for the session's length. The backend carves
 * them out of the facilitator's 3-hour availability windows, stepping by
 * `durationMinutes` (default 60; 30–120 in steps of 15), and checks that the
 * whole session fits inside one window — so each item is a ready start time.
 */
export function useStartTimes(session: Session, date: Date | null) {
  const day = date ? dateKey(date) : "";
  return useQuery({
    queryKey: [...keys.slots(session.assignmentId, session.facilitatorRole, day), session.durationMinutes],
    queryFn: () =>
      api<ApiAvailableSlots>(`/mentorship/sessions/assignments/${encodeURIComponent(session.assignmentId)}/availability/slots`, {
        query: {
          date: day,
          timeZone: timeZone(),
          facilitatorRole: session.facilitatorRole,
          // Query name not documented; taken from the response's own `durationMinutes`.
          durationMinutes: session.durationMinutes,
        },
      }),
    enabled: !!date,
    select: (d): StartTime[] => {
      if (d.durationMinutes !== session.durationMinutes) {
        console.warn(
          `[sessions] asked for ${session.durationMinutes}-minute slots, got ${d.durationMinutes}; the backend checks the length on save`,
        );
      }
      const now = Date.now();
      return d.items
        .map((s) => new Date(s.startUtc))
        .filter((start) => start.getTime() > now)
        .map((startsAt) => ({ label: time(startsAt), startsAt }));
    },
  });
}

/* -------------------------------------------------------------------------- */
/* My availability (program advisors)                                         */
/* -------------------------------------------------------------------------- */

type ApiMyAvailability = {
  maxStudents: number | null;
  currentStudentCount: number;
  /** Weekday → slot indexes; days without availability may be missing. */
  slots: Partial<Record<WeekDay, number[]>>;
};

/**
 * What each slot index stands for: six fixed 3-hour windows, 06:00–24:00
 * (backend, 2026-11-11). Which time zone they're in isn't confirmed.
 */
export const SLOT_BLOCKS = ["6 – 9 AM", "9 AM – 12 PM", "12 – 3 PM", "3 – 6 PM", "6 – 9 PM", "9 PM – 12 AM"];

/** The signed-in advisor's weekly availability. 403 for admins who aren't program advisors. */
export function useMyAvailability() {
  return useQuery({
    queryKey: keys.myAvailability,
    queryFn: () => api<ApiMyAvailability>("/mentorship/me/availability"),
    select: (d): WeeklyAvailability =>
      Object.fromEntries(WEEK_DAYS.map((day) => [day, [...(d.slots[day] ?? [])].sort((a, b) => a - b)])) as WeeklyAvailability,
  });
}

/** Replace the whole week: every day is sent, an empty list clears that day. */
export function useSaveAvailability() {
  return useSessionMutation((week: WeeklyAvailability) =>
    api<ApiMyAvailability>("/mentorship/me/availability", { method: "PATCH", body: { slots: week } }),
  );
}

/* -------------------------------------------------------------------------- */
/* Actions                                                                    */
/* -------------------------------------------------------------------------- */

function useSessionMutation<V>(mutationFn: (vars: V) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: keys.all });
      // A mentee's profile lists their sessions too.
      void queryClient.invalidateQueries({ queryKey: ["my-mentees"] });
    },
  });
}

/** Approve a booking, a reschedule or a cancellation request. */
export function useApproveRequest() {
  return useSessionMutation((requestId: string) =>
    api(`/mentorship/sessions/requests/${encodeURIComponent(requestId)}/approve`, {
      method: "POST",
      body: { resolutionNote: "" },
    }),
  );
}

/** Decline a request. For a cancellation request this keeps the session. */
export function useDeclineRequest() {
  return useSessionMutation((requestId: string) =>
    api(`/mentorship/sessions/requests/${encodeURIComponent(requestId)}/decline`, {
      method: "POST",
      body: { reason: "" },
    }),
  );
}

/** Move a session to `startsAt`, keeping its length. The student is notified by the backend. */
export function useRescheduleSession() {
  return useSessionMutation(
    ({ session, startsAt, reason }: { session: Session; startsAt: Date; reason: string }) =>
      api(`/mentorship/sessions/${encodeURIComponent(session.id)}/facilitator/reschedule`, {
        method: "POST",
        body: {
          startsAt: startsAt.toISOString(),
          endsAt: new Date(startsAt.getTime() + session.durationMinutes * 60_000).toISOString(),
          reason,
        },
      }),
  );
}

/**
 * The facilitator's rating of the call ("How was the audio and video?", 1–5).
 * A facilitator must send at least one of `technicalQualityRating` (1–5),
 * `studentPerformanceRating` (1–5) or a non-empty `messageToStudent`; this
 * screen only asks for the first (backend, 2026-11-11).
 */
export function useSubmitFeedback(sessionId: string) {
  return useSessionMutation((technicalQualityRating: number) =>
    api(`/mentorship/sessions/${encodeURIComponent(sessionId)}/feedback`, {
      method: "POST",
      body: { technicalQualityRating },
    }),
  );
}

/** `reason` is one of the labels in `cancelReasons` (data.ts). */
export function useCancelSession() {
  return useSessionMutation(
    ({ sessionId, reason, otherText }: { sessionId: string; reason: string; otherText: string }) => {
      const mapped = CANCEL_REASONS[reason] ?? { reason: "Other", otherText: reason };
      return api(`/mentorship/sessions/${encodeURIComponent(sessionId)}/facilitator/cancel`, {
        method: "POST",
        body: { reason: mapped.reason, otherText: otherText.trim() || mapped.otherText || "" },
      });
    },
  );
}
