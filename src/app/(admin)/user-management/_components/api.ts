"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

/**
 * User Management ↔ backend (Postman "Admin App / User Management").
 * - Students: list, overview, one enrollment with its activity, engagement and
 *   performance; notify, suspend / reinstate, and the enrollment's mentor and
 *   advisor. A student's fundraising campaign comes from the Financial Ops
 *   campaign list.
 * - Mentors (`/mentors/admin`): summary, the pending / assigned / unassigned
 *   lists, one mentor with their application and programs, a program's mentees
 *   and performance, review decisions, program assignment, admin rating,
 *   notify, suspend / reinstate and mentorship reports.
 * Partners have no admin endpoints yet and stay on their mock screen.
 */

// ---- Backend shapes (from Postman examples and staging, 2026-12-04) --------------

type CursorPage<T> = { items: T[]; limit: number; hasNext: boolean; nextCursor: string | null };
type Page<T> = { items: T[]; page: number; pageSize: number; total: number; totalPages: number };

type ApiMentorProgram = {
  programId: string;
  title: string;
  mentor: boolean;
  advisor: boolean;
  assignedAt: string | null;
  menteeCount: number;
};

/** A row of the pending / unassigned lists, or of the status-filtered list. */
type ApiMentorRow = {
  id: string;
  fullName: string | null;
  email: string;
  profileAvatarUrl: string | null;
  applicationStatus?: string;
  expertise: string[];
  totalYearsExperience: number | null;
  systemRating: number | null;
  adminRating?: number | null;
  submittedAt?: string | null;
  reviewedAt?: string | null;
};

type ApiAssignedMentor = {
  id: string;
  fullName: string | null;
  email: string;
  profileAvatarUrl: string | null;
  programs: ApiMentorProgram[];
  currentStudentCount: number;
  maxStudents: number | null;
  capacity: string | null;
  averageRating: number | null;
  ratingCount: number;
};

type ApiMentorSummary = { pendingReviewCount: number; totalMentors: number; mentorCount: number; programAdvisorCount: number };

type ApiAssetRef = { id: string; secureUrl?: string } | null;

type ApiMentor = {
  id: string;
  fullName: string | null;
  email: string;
  profileAvatarUrl: string | null;
  accountLabel: string;
  suspensionReason: string | null;
  suspendedAt: string | null;
  application: {
    id: string;
    status: string;
    legalFullName: string | null;
    professionalBio: string | null;
    country: string | null;
    totalYearsExperience: number | null;
    linkedinOrPortfolioUrl: string | null;
    introVideoUrl: string | null;
    systemRating: number | null;
    adminRating: number | null;
    submittedAt: string | null;
    reviewedAt: string | null;
    rejectionReason: string | null;
    highestEducationalLevel: { label: string } | null;
    expertise: Array<{ label: string; yearsOfExperience: number | null }>;
    selfieImage: ApiAssetRef;
    governmentIdImage: ApiAssetRef;
    certificates?: Array<{ id: string; mediaAsset: ApiAssetRef }>;
  } | null;
  currentStudentCount?: number;
  maxStudents?: number | null;
  capacity?: string | null;
  averageRating?: number | null;
  ratingCount?: number;
  programs?: ApiMentorProgram[];
};

/** Session and feedback items aren't documented and staging has none yet: read defensively. */
type ApiActivityEntry = Record<string, unknown>;

type ApiMentorProgramDetail = {
  activity: { sessions: ApiActivityEntry[]; feedback: ApiActivityEntry[] };
  performance: {
    sessionsCompletedCount: number;
    averageDurationMinutes: number | null;
    averageResponseTimeMinutes: number | null;
    averageRating: number | null;
  };
  mentees: Array<{ id: string; fullName: string | null; profileAvatarUrl: string | null; courseProgressPercent: number | null; lastSessionAt: string | null }>;
};

type ApiPerson = { id?: string; fullName?: string | null; email?: string } | null | undefined;

type ApiReport = {
  id: string;
  mentorAssignmentId: string;
  studentUserId: string;
  reportedUserId: string;
  targetRole: string;
  category: string;
  description: string | null;
  status: string;
  adminNotes: string | null;
  handledAt: string | null;
  createdAt: string;
  student?: ApiPerson;
  reportedUser?: ApiPerson;
  attachments?: Array<{ id?: string; mediaAssetId?: string; mediaAsset?: { id: string; mimeType?: string } | null }>;
};

type ApiProgram = { id: string; title: string; school?: { name: string } | null };

// ---- UI types -------------------------------------------------------------------

/** "Draft" | "Submitted" | "ChangesRequested" | "Approved" | "Rejected" (Postman examples). */
export type ApplicationStatus = "Draft" | "Submitted" | "ChangesRequested" | "Approved" | "Rejected";

/** The design's names for the API's `mentor` / `advisor` flags. */
export type MentorRole = "Instructor" | "Program Advisor";

export type MentorProgram = {
  programId: string;
  title: string;
  roles: MentorRole[];
  assignedAt: Date | null;
  mentees: number;
};

/** A mentor in the Pending Reviews, Unassigned or "other applications" lists. */
export type MentorCandidate = {
  id: string;
  name: string;
  email: string;
  status: ApplicationStatus | null;
  expertise: string[];
  experience: number | null;
  systemRating: number | null;
  adminRating: number | null;
  submittedAt: Date | null;
  reviewedAt: Date | null;
};

/** "Available" | "Near Full" | "Full" — the backend's `capacity`, split into words. */
export type Capacity = string;

export type AssignedMentor = {
  id: string;
  name: string;
  email: string;
  programs: MentorProgram[];
  students: number;
  maxStudents: number | null;
  capacity: Capacity | null;
  /** Average student rating out of 5; null when nobody has rated yet. */
  averageRating: number | null;
  ratingCount: number;
};

export type MentorSummary = { pending: number; total: number; instructors: number; advisors: number };

export type MentorDetail = {
  id: string;
  name: string;
  email: string;
  /** "Active" | "Suspended" (`accountLabel`). */
  status: string;
  suspensionReason: string | null;
  applicationStatus: ApplicationStatus | null;
  bio: string;
  country: string | null;
  education: string | null;
  experience: number | null;
  expertise: Array<{ skill: string; years: number | null }>;
  link: string | null;
  introVideo: string | null;
  systemRating: number | null;
  adminRating: number | null;
  averageRating: number | null;
  ratingCount: number;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  rejectionReason: string | null;
  idDocumentAssetId: string | null;
  selfieAssetId: string | null;
  certificateAssetIds: string[];
  students: number;
  maxStudents: number | null;
  capacity: Capacity | null;
  programs: MentorProgram[];
};

export type MentorActivity = { id: string; kind: "session" | "feedback"; title: string; at: Date | null; status: string | null };

export type MentorProgramDetail = {
  activity: MentorActivity[];
  sessionsCompleted: number;
  avgDurationMinutes: number | null;
  avgResponseMinutes: number | null;
  averageRating: number | null;
  mentees: Array<{ id: string; name: string; progress: number; lastSessionAt: Date | null }>;
};

/** Mentorship report statuses; PATCH …/status accepts these four. */
export const REPORT_STATUSES = ["Submitted", "InReview", "Resolved", "Dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export type MentorshipReport = {
  id: string;
  mentorAssignmentId: string;
  reportedUserId: string;
  reporter: string;
  reported: string;
  targetRole: string;
  category: string;
  description: string;
  status: ReportStatus;
  adminNotes: string;
  createdAt: Date;
  handledAt: Date | null;
  attachments: Array<{ label: string; assetId?: string }>;
};

export type ProgramOption = { id: string; title: string; school: string | null };

// ---- Mapping --------------------------------------------------------------------

const date = (iso: string | null | undefined) => (iso ? new Date(iso) : null);

/** "MissedSessionsNoShow" → "Missed sessions no show". */
export const humanize = (code: string) =>
  code.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase()).replace(/ ([A-Z])/g, (_, c: string) => ` ${c.toLowerCase()}`);

const APPLICATION_STATUSES: ApplicationStatus[] = ["Draft", "Submitted", "ChangesRequested", "Approved", "Rejected"];
const toStatus = (s: string | null | undefined) => (APPLICATION_STATUSES.includes(s as ApplicationStatus) ? (s as ApplicationStatus) : null);

/** "NearFull" → "Near Full". */
const toCapacity = (c: string | null | undefined) => (c ? c.replace(/([a-z])([A-Z])/g, "$1 $2") : null);

/** A rating of 0 with no raters means "not rated yet". */
const toRating = (value: number | null | undefined, count?: number) => (value == null || (count === 0 && !value) ? null : value);

const nameOf = (p: { fullName?: string | null; email?: string } | null | undefined, fallback: string) =>
  p?.fullName?.trim() || p?.email || fallback;

const toMentorProgram = (p: ApiMentorProgram): MentorProgram => ({
  programId: p.programId,
  title: p.title,
  roles: [p.mentor && ("Instructor" as const), p.advisor && ("Program Advisor" as const)].filter(Boolean) as MentorRole[],
  assignedAt: date(p.assignedAt),
  mentees: p.menteeCount,
});

const toCandidate = (m: ApiMentorRow): MentorCandidate => ({
  id: m.id,
  name: nameOf(m, "Unnamed mentor"),
  email: m.email,
  status: toStatus(m.applicationStatus),
  expertise: m.expertise ?? [],
  experience: m.totalYearsExperience,
  systemRating: m.systemRating,
  adminRating: m.adminRating ?? null,
  submittedAt: date(m.submittedAt),
  reviewedAt: date(m.reviewedAt),
});

const toAssigned = (m: ApiAssignedMentor): AssignedMentor => ({
  id: m.id,
  name: nameOf(m, "Unnamed mentor"),
  email: m.email,
  programs: m.programs.map(toMentorProgram),
  students: m.currentStudentCount,
  maxStudents: m.maxStudents,
  capacity: toCapacity(m.capacity),
  averageRating: toRating(m.averageRating, m.ratingCount),
  ratingCount: m.ratingCount,
});

function toMentor(m: ApiMentor): MentorDetail {
  const a = m.application;
  return {
    id: m.id,
    name: nameOf(m, a?.legalFullName?.trim() || "Unnamed mentor"),
    email: m.email,
    status: m.accountLabel,
    suspensionReason: m.suspensionReason,
    applicationStatus: toStatus(a?.status),
    bio: a?.professionalBio ?? "",
    country: a?.country ?? null,
    education: a?.highestEducationalLevel?.label ?? null,
    experience: a?.totalYearsExperience ?? null,
    expertise: (a?.expertise ?? []).map((e) => ({ skill: e.label, years: e.yearsOfExperience })),
    link: a?.linkedinOrPortfolioUrl ?? null,
    introVideo: a?.introVideoUrl ?? null,
    systemRating: a?.systemRating ?? null,
    adminRating: a?.adminRating ?? null,
    averageRating: toRating(m.averageRating, m.ratingCount),
    ratingCount: m.ratingCount ?? 0,
    submittedAt: date(a?.submittedAt),
    reviewedAt: date(a?.reviewedAt),
    rejectionReason: a?.rejectionReason ?? null,
    idDocumentAssetId: a?.governmentIdImage?.id ?? null,
    selfieAssetId: a?.selfieImage?.id ?? null,
    certificateAssetIds: (a?.certificates ?? []).map((c) => c.mediaAsset?.id ?? c.id),
    students: m.currentStudentCount ?? 0,
    maxStudents: m.maxStudents ?? null,
    capacity: toCapacity(m.capacity),
    programs: (m.programs ?? []).map(toMentorProgram),
  };
}

/** The first of these fields that holds text / a date. */
const pick = (e: ApiActivityEntry, keys: string[]) => {
  for (const k of keys) if (typeof e[k] === "string" && e[k]) return e[k] as string;
  return null;
};

function toActivityEntry(kind: MentorActivity["kind"], e: ApiActivityEntry, i: number): MentorActivity {
  const student = e.student as ApiPerson;
  const title =
    pick(e, ["title", "label", "topic", "comment", "summary"]) ??
    (kind === "session" ? `Session${student ? ` with ${nameOf(student, "a student")}` : ""}` : "Feedback");
  return {
    id: pick(e, ["id"]) ?? `${kind}-${i}`,
    kind,
    title,
    at: date(pick(e, ["endedAt", "startsAt", "scheduledAt", "createdAt", "submittedAt"])),
    status: pick(e, ["status"]),
  };
}

function toMentorProgramDetail(d: ApiMentorProgramDetail): MentorProgramDetail {
  const activity = [
    ...d.activity.sessions.map((e, i) => toActivityEntry("session", e, i)),
    ...d.activity.feedback.map((e, i) => toActivityEntry("feedback", e, i)),
  ].sort((a, b) => (b.at?.getTime() ?? 0) - (a.at?.getTime() ?? 0));
  return {
    activity,
    sessionsCompleted: d.performance.sessionsCompletedCount,
    avgDurationMinutes: d.performance.averageDurationMinutes,
    avgResponseMinutes: d.performance.averageResponseTimeMinutes,
    averageRating: d.performance.averageRating,
    mentees: d.mentees.map((m) => ({
      id: m.id,
      name: m.fullName?.trim() || "Student",
      progress: Math.min(100, Math.max(0, Math.round(m.courseProgressPercent ?? 0))),
      lastSessionAt: date(m.lastSessionAt),
    })),
  };
}

function toReport(r: ApiReport): MentorshipReport {
  return {
    id: r.id,
    mentorAssignmentId: r.mentorAssignmentId,
    reportedUserId: r.reportedUserId,
    reporter: nameOf(r.student, "A student"),
    reported: nameOf(r.reportedUser, `Unknown ${r.targetRole.toLowerCase()}`),
    targetRole: r.targetRole,
    category: r.category,
    description: r.description ?? "",
    status: (REPORT_STATUSES as readonly string[]).includes(r.status) ? (r.status as ReportStatus) : "Submitted",
    adminNotes: r.adminNotes ?? "",
    createdAt: new Date(r.createdAt),
    handledAt: date(r.handledAt),
    attachments: (r.attachments ?? []).map((f, i) => ({
      label: `Attachment ${i + 1}`,
      assetId: f.mediaAsset?.id ?? f.mediaAssetId ?? f.id,
    })),
  };
}

// ---- Queries --------------------------------------------------------------------

/** Every User Management query key starts with this — mutations refresh them all. */
const ROOT = "user-management";

/** Every page of a cursor-paged list (the mentor lists are small). */
async function fetchAllCursor<T>(path: string, query: Record<string, string | undefined> = {}): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | undefined;
  do {
    const res = await api<CursorPage<T>>(path, { query: { ...query, limit: 50, cursor } });
    items.push(...res.items);
    cursor = res.hasNext && res.nextCursor ? res.nextCursor : undefined;
  } while (cursor);
  return items;
}

export function useMentorSummary() {
  return useQuery({
    queryKey: [ROOT, "mentors", "summary"],
    queryFn: async (): Promise<MentorSummary> => {
      const s = await api<ApiMentorSummary>("/mentors/admin/summary");
      return { pending: s.pendingReviewCount, total: s.totalMentors, instructors: s.mentorCount, advisors: s.programAdvisorCount };
    },
  });
}

/** Applications waiting for review (`section=pending`). Search and filters run in the browser. */
export function usePendingMentors() {
  return useQuery({
    queryKey: [ROOT, "mentors", "pending"],
    queryFn: async () => (await fetchAllCursor<ApiMentorRow>("/mentors/admin", { section: "pending" })).map(toCandidate),
  });
}

/** Approved mentors with at least one program (`section=assigned`). */
export function useAssignedMentors() {
  return useQuery({
    queryKey: [ROOT, "mentors", "assigned"],
    queryFn: async () => (await fetchAllCursor<ApiAssignedMentor>("/mentors/admin", { section: "assigned" })).map(toAssigned),
  });
}

/** Approved mentors without a program yet (`section=unassigned`). */
export function useUnassignedMentors() {
  return useQuery({
    queryKey: [ROOT, "mentors", "unassigned"],
    queryFn: async () => (await fetchAllCursor<ApiMentorRow>("/mentors/admin", { section: "unassigned" })).map(toCandidate),
  });
}

/** Applications sent back, rejected or not submitted yet (the free `statuses` filter). */
export function useOtherApplications() {
  return useQuery({
    queryKey: [ROOT, "mentors", "other"],
    queryFn: async () =>
      (await fetchAllCursor<ApiMentorRow>("/mentors/admin", { statuses: "ChangesRequested,Rejected,Draft" })).map(toCandidate),
  });
}

/** One mentor: application, ratings, capacity and programs. */
export function useMentor(mentorId: string) {
  return useQuery({
    queryKey: [ROOT, "mentors", mentorId],
    queryFn: async () => toMentor(await api<ApiMentor>(`/mentors/admin/${encodeURIComponent(mentorId)}`)),
  });
}

/** A mentor's work in one program: activity, performance and mentees. */
export function useMentorProgram(mentorId: string, programId: string) {
  return useQuery({
    queryKey: [ROOT, "mentors", mentorId, "programs", programId],
    queryFn: async () =>
      toMentorProgramDetail(
        await api<ApiMentorProgramDetail>(`/mentors/admin/${encodeURIComponent(mentorId)}/programs/${encodeURIComponent(programId)}`),
      ),
  });
}

export function useMentorshipReports() {
  return useQuery({
    queryKey: [ROOT, "reports"],
    queryFn: async () => (await fetchAllCursor<ApiReport>("/mentors/admin/reports")).map(toReport),
  });
}

/** Programs to assign a mentor to. The Manage Programs list, which needs MANAGE_PROGRAMS. */
export function useProgramOptions() {
  return useQuery({
    queryKey: [ROOT, "programs"],
    queryFn: async (): Promise<ProgramOption[]> => {
      const res = await api<Page<ApiProgram>>("/programs/admin", { query: { page: 1, pageSize: 100 } });
      return res.items.map((p) => ({ id: p.id, title: p.title, school: p.school?.name ?? null }));
    },
    staleTime: 5 * 60_000,
  });
}

/** Wrap any write below: refreshes every User Management query on success. */
export function useUserMutation<TVars, TResult = unknown>(fn: (vars: TVars) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [ROOT] }),
  });
}

// ---- Writes ---------------------------------------------------------------------

export type Decision = "approve" | "reject" | "request-changes";

const mentorPath = (mentorId: string) => `/mentors/admin/${encodeURIComponent(mentorId)}`;

/** Approve (no body), reject or send back an application. */
export const decideApplication = ({ mentorId, decision, reason }: { mentorId: string; decision: Decision; reason?: string }) =>
  api(`${mentorPath(mentorId)}/${decision}`, {
    method: "POST",
    body: decision === "approve" ? undefined : { reason: reason?.trim() ?? "" },
  });

/**
 * Replaces the mentor's program assignments with `programs` — a program left
 * out is unassigned. Each program needs at least one role.
 */
export const setMentorPrograms = ({ mentorId, programs }: { mentorId: string; programs: Array<{ programId: string; roles: MentorRole[] }> }) =>
  api(`${mentorPath(mentorId)}/programs`, {
    method: "PUT",
    body: {
      programs: programs.map((p) => ({ programId: p.programId, mentor: p.roles.includes("Instructor"), advisor: p.roles.includes("Program Advisor") })),
    },
  });

/** Admin rating, 1–5. */
export const rateMentor = ({ mentorId, rating }: { mentorId: string; rating: number }) =>
  api(`${mentorPath(mentorId)}/rating`, { method: "PATCH", body: { adminRating: rating } });

export const notifyMentor = ({ id, subject, message }: { id: string; subject: string; message: string }) =>
  api(`${mentorPath(id)}/notify`, { method: "POST", body: { subject, message } });

export const suspendMentor = ({ id, reason }: { id: string; reason: string }) =>
  api(`${mentorPath(id)}/suspend`, { method: "POST", body: { reason } });

export const reinstateMentor = ({ id }: { id: string }) => api(`${mentorPath(id)}/reinstate`, { method: "POST" });

export const updateReportStatus = ({ id, status, adminNotes }: { id: string; status: ReportStatus; adminNotes: string }) =>
  api(`/mentors/admin/reports/${encodeURIComponent(id)}/status`, {
    method: "PATCH",
    body: { status, adminNotes: adminNotes.trim() || undefined },
  });

// ---- Students ---------------------------------------------------------------------

type ApiMoney = { amountPaidMinor: number | null; currency: string | null; minorUnit: number | null };

type ApiStudentRow = ApiMoney & {
  id: string;
  fullName: string | null;
  email: string;
  profileAvatarUrl: string | null;
  joinedAt: string;
  accountLabel: string;
  programs: Array<{ enrollmentId: string; programId: string; title: string; status: string }>;
  paymentLabel: string | null;
  laptopIncluded: boolean | null;
};

type ApiEnrollmentSummary = {
  enrollmentId: string;
  programId: string;
  title: string;
  status: string;
  courseProgressPercent: number | null;
  completedAt: string | null;
  finalScorePercent: number | null;
};

type ApiStudent = {
  id: string;
  fullName: string | null;
  email: string;
  phoneNumber: string | null;
  city: string | null;
  stateRegion: string | null;
  country: string | null;
  profileAvatarUrl: string | null;
  joinedAt: string;
  accountLabel: string;
  suspensionReason: string | null;
  suspendedAt: string | null;
  programs: { current: ApiEnrollmentSummary[]; completed: ApiEnrollmentSummary[]; closed: ApiEnrollmentSummary[] };
};

type ApiActivity = { id: string; action: string; label: string; createdAt: string };

type ApiEnrollment = ApiMoney & {
  enrollmentId: string;
  programId: string;
  programTitle: string;
  status: string;
  courseProgressPercent: number | null;
  mentor: { id: string; fullName: string | null } | null;
  advisor: { id: string; fullName: string | null } | null;
  paymentLabel: string | null;
  laptopIncluded: boolean | null;
  lastActiveAt: string | null;
  activity: CursorPage<ApiActivity>;
};

type ApiEngagement = { sessionsCompletedCount: number; communitiesCount: number; lastActiveAt: string | null };

type ApiPerformance = {
  metrics: {
    programCompletionPercent: number | null;
    completedModulesCount: number;
    totalModulesCount: number;
    mcqPointsEarned: number;
    mcqPointsPossible: number;
    mcqPointsPercent: number | null;
    mcqPassRatePercent: number | null;
    mcqAttemptCount: number;
    assessmentsCompleted: number;
    assessmentsTotal: number;
  };
  miniProjects: Array<{
    submissionId: string;
    title: string;
    status: string;
    submittedAt: string | null;
    gradedAt: string | null;
    scorePercent: number | null;
  }>;
  finalProject: { status: string | null; submittedAt: string | null; scorePercent: number | null; gradedAt: string | null } | null;
};

type ApiCampaign = {
  id: string;
  studentId: string;
  goalAmount: number;
  raisedAmount: number;
  currency: string;
  minorUnit: number;
  status: string;
  personalMessage: string | null;
  fundingLink: string | null;
  createdAt: string;
  paidContributionCount: number;
  progressPercent: number | null;
};

/** An amount in major units (naira, not kobo) with its currency. */
export type Money = { amount: number; currency: string };

/** `paymentLabel` "Direct-Full" → method "Direct", plan "Full". */
export type Payment = { method: string; plan: string | null; paid: Money | null; laptop: boolean | null };

export type StudentProgram = { enrollmentId: string; programId: string; title: string; status: string };

export type StudentRow = {
  id: string;
  name: string;
  email: string;
  joinedAt: Date;
  /** "Active" | "Inactive" on staging; "Suspended" is expected once suspension exists. */
  status: string;
  programs: StudentProgram[];
  payment: Payment | null;
};

export type EnrollmentSummary = {
  enrollmentId: string;
  title: string;
  status: string;
  progress: number;
  completedAt: Date | null;
  finalScore: number | null;
};

export type StudentDetail = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  location: string | null;
  joinedAt: Date;
  status: string;
  suspensionReason: string | null;
  current: EnrollmentSummary[];
  completed: EnrollmentSummary[];
  closed: EnrollmentSummary[];
};

export type ActivityItem = { id: string; action: string; label: string; at: Date };

export type Enrollment = {
  enrollmentId: string;
  title: string;
  status: string;
  progress: number;
  mentor: string | null;
  advisor: string | null;
  payment: Payment | null;
  lastActiveAt: Date | null;
  activity: ActivityItem[];
  nextActivityCursor: string | null;
};

export type Engagement = { sessions: number; communities: number; lastActiveAt: Date | null };

export type Performance = {
  progress: number;
  modules: { done: number; total: number };
  quiz: { earned: number; possible: number; percent: number | null; passRate: number | null; attempts: number };
  assessments: { done: number; total: number };
  miniProjects: Array<{ id: string; title: string; status: string; submittedAt: Date | null; score: number | null }>;
  finalProject: { status: string | null; submittedAt: Date | null; score: number | null };
};

export type Campaign = {
  id: string;
  status: string;
  raised: Money;
  goal: Money;
  percent: number;
  supporters: number;
  story: string;
  link: string | null;
  createdAt: Date;
};

const money = (minor: number | null | undefined, minorUnit: number | null | undefined, currency: string | null | undefined): Money | null =>
  minor == null || !currency ? null : { amount: minor / (minorUnit || 1), currency };

export const formatMoney = (m: Money) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: m.currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(m.amount);

function toPayment(p: ApiMoney & { paymentLabel: string | null; laptopIncluded: boolean | null }): Payment | null {
  if (!p.paymentLabel) return null;
  const [method, ...plan] = p.paymentLabel.split("-");
  return { method, plan: plan.join("-") || null, paid: money(p.amountPaidMinor, p.minorUnit, p.currency), laptop: p.laptopIncluded };
}

const pct = (n: number | null | undefined) => Math.min(100, Math.max(0, Math.round(n ?? 0)));

function toStudentRow(s: ApiStudentRow): StudentRow {
  return {
    id: s.id,
    name: s.fullName?.trim() || s.email,
    email: s.email,
    joinedAt: new Date(s.joinedAt),
    status: s.accountLabel,
    programs: s.programs,
    payment: toPayment(s),
  };
}

const toSummary = (e: ApiEnrollmentSummary): EnrollmentSummary => ({
  enrollmentId: e.enrollmentId,
  title: e.title,
  status: e.status,
  progress: pct(e.courseProgressPercent),
  completedAt: date(e.completedAt),
  finalScore: e.finalScorePercent,
});

function toStudent(s: ApiStudent): StudentDetail {
  return {
    id: s.id,
    name: s.fullName?.trim() || s.email,
    email: s.email,
    phone: s.phoneNumber,
    location: [s.city, s.stateRegion, s.country].filter((v) => v?.trim()).join(", ") || null,
    joinedAt: new Date(s.joinedAt),
    status: s.accountLabel,
    suspensionReason: s.suspensionReason,
    current: s.programs.current.map(toSummary),
    completed: s.programs.completed.map(toSummary),
    closed: s.programs.closed.map(toSummary),
  };
}

const toActivity = (a: ApiActivity): ActivityItem => ({ id: a.id, action: a.action, label: a.label, at: new Date(a.createdAt) });

function toEnrollment(e: ApiEnrollment): Enrollment {
  return {
    enrollmentId: e.enrollmentId,
    title: e.programTitle,
    status: e.status,
    progress: pct(e.courseProgressPercent),
    mentor: e.mentor?.fullName?.trim() || null,
    advisor: e.advisor?.fullName?.trim() || null,
    payment: toPayment(e),
    lastActiveAt: date(e.lastActiveAt),
    activity: e.activity.items.map(toActivity),
    nextActivityCursor: e.activity.hasNext ? e.activity.nextCursor : null,
  };
}

function toPerformance({ metrics: m, miniProjects, finalProject: f }: ApiPerformance): Performance {
  return {
    progress: pct(m.programCompletionPercent),
    modules: { done: m.completedModulesCount, total: m.totalModulesCount },
    quiz: { earned: m.mcqPointsEarned, possible: m.mcqPointsPossible, percent: m.mcqPointsPercent, passRate: m.mcqPassRatePercent, attempts: m.mcqAttemptCount },
    assessments: { done: m.assessmentsCompleted, total: m.assessmentsTotal },
    // The Postman example has a placeholder row of empty strings; skip rows without an id.
    miniProjects: miniProjects
      .filter((p) => p.submissionId)
      .map((p) => ({ id: p.submissionId, title: p.title, status: p.status, submittedAt: date(p.submittedAt), score: p.scorePercent })),
    finalProject: { status: f?.status ?? null, submittedAt: date(f?.submittedAt), score: f?.scorePercent ?? null },
  };
}

function toCampaign(c: ApiCampaign): Campaign {
  const raised = { amount: c.raisedAmount / (c.minorUnit || 1), currency: c.currency };
  const goal = { amount: c.goalAmount / (c.minorUnit || 1), currency: c.currency };
  return {
    id: c.id,
    status: c.status,
    raised,
    goal,
    percent: pct(c.progressPercent ?? (goal.amount ? (raised.amount / goal.amount) * 100 : 0)),
    supporters: c.paidContributionCount,
    story: c.personalMessage ?? "",
    link: c.fundingLink,
    createdAt: new Date(c.createdAt),
  };
}

/** Every student. The list has no status, program or payment filter, so those are applied in the browser. */
export function useStudents() {
  return useQuery({
    queryKey: [ROOT, "students"],
    queryFn: async () => (await fetchAllCursor<ApiStudentRow>("/students/admin")).map(toStudentRow),
  });
}

export function useStudent(studentId: string) {
  return useQuery({
    queryKey: [ROOT, "students", studentId],
    queryFn: async () => toStudent(await api<ApiStudent>(`/students/admin/${studentId}`)),
  });
}

const enrollmentPath = (studentId: string, enrollmentId: string) => `/students/admin/${studentId}/enrollments/${enrollmentId}`;

/** One enrollment plus the first page of its activity. */
export function useEnrollment(studentId: string, enrollmentId: string) {
  return useQuery({
    queryKey: [ROOT, "students", studentId, enrollmentId],
    queryFn: async () => toEnrollment(await api<ApiEnrollment>(enrollmentPath(studentId, enrollmentId), { query: { limit: 10 } })),
  });
}

/** The next page of an enrollment's activity ("Show more"). */
export async function fetchMoreActivity(studentId: string, enrollmentId: string, cursor: string) {
  const res = await api<ApiEnrollment>(enrollmentPath(studentId, enrollmentId), { query: { limit: 10, cursor } });
  return { items: res.activity.items.map(toActivity), next: res.activity.hasNext ? res.activity.nextCursor : null };
}

export function useEngagement(studentId: string, enrollmentId: string) {
  return useQuery({
    queryKey: [ROOT, "students", studentId, enrollmentId, "engagement"],
    queryFn: async (): Promise<Engagement> => {
      const e = await api<ApiEngagement>(`${enrollmentPath(studentId, enrollmentId)}/engagement`);
      return { sessions: e.sessionsCompletedCount, communities: e.communitiesCount, lastActiveAt: date(e.lastActiveAt) };
    },
  });
}

export function usePerformance(studentId: string, enrollmentId: string) {
  return useQuery({
    queryKey: [ROOT, "students", studentId, enrollmentId, "performance"],
    queryFn: async () => toPerformance(await api<ApiPerformance>(`${enrollmentPath(studentId, enrollmentId)}/performance`)),
  });
}

/**
 * The student's fundraising campaigns, newest first. There is no per-student
 * endpoint yet (Postman's "Student Single Enrollment Campaign" is unfinished),
 * so this filters the Financial Ops campaign list by `studentId`.
 */
export function useStudentCampaigns(studentId: string) {
  return useQuery({
    queryKey: [ROOT, "campaigns"],
    queryFn: () => fetchAllCursor<ApiCampaign>("/funding/admin/campaigns"),
    select: (all) =>
      all
        .filter((c) => c.studentId === studentId)
        .map(toCampaign)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    staleTime: 60_000,
  });
}

// ---- Student actions and mentor assignment -----------------------------------------

const studentPath = (studentId: string) => `/students/admin/${encodeURIComponent(studentId)}`;

export const notifyStudent = ({ id, subject, message }: { id: string; subject: string; message: string }) =>
  api(`${studentPath(id)}/notify`, { method: "POST", body: { subject, message } });

export const suspendStudent = ({ id, reason }: { id: string; reason: string }) =>
  api(`${studentPath(id)}/suspend`, { method: "POST", body: { reason } });

export const reinstateStudent = ({ id }: { id: string }) => api(`${studentPath(id)}/reinstate`, { method: "POST" });

type ApiAssignee = { id: string; fullName: string | null; email: string; userType: string };

/** Someone who can be an enrollment's mentor or advisor. Names repeat on staging, so the label carries the email. */
export type Assignee = { id: string; name: string; label: string };

const toAssignee = (p: ApiAssignee): Assignee => {
  const name = p.fullName?.trim() || p.email;
  return { id: p.id, name, label: `${name} (${p.email})` };
};

export type EnrollmentAssignment = { mentor: Assignee | null; advisor: Assignee | null };

/** The enrollment's current mentor and advisor, both null when it isn't matched yet. */
export function useEnrollmentAssignment(studentId: string, enrollmentId: string | null) {
  return useQuery({
    queryKey: [ROOT, "students", studentId, enrollmentId, "assignment"],
    enabled: !!enrollmentId,
    queryFn: async (): Promise<EnrollmentAssignment> => {
      const a = await api<{ mentor: ApiAssignee | null; advisor: ApiAssignee | null } | null>(
        `${enrollmentPath(studentId, enrollmentId!)}/assignment`,
      );
      return { mentor: a?.mentor ? toAssignee(a.mentor) : null, advisor: a?.advisor ? toAssignee(a.advisor) : null };
    },
  });
}

/** Who can be picked as this enrollment's mentor and advisor. */
export function useAssignmentOptions(studentId: string, enrollmentId: string | null) {
  return useQuery({
    queryKey: [ROOT, "students", studentId, enrollmentId, "assignment-options"],
    enabled: !!enrollmentId,
    queryFn: async () => {
      const o = await api<{ mentors: ApiAssignee[]; advisors: ApiAssignee[] }>(`${enrollmentPath(studentId, enrollmentId!)}/assignment-options`);
      return { mentors: o.mentors.map(toAssignee), advisors: o.advisors.map(toAssignee) };
    },
  });
}

/** Sets the enrollment's mentor and/or advisor; an id left out isn't changed. */
export const updateEnrollmentAssignment = ({
  studentId,
  enrollmentId,
  mentorId,
  advisorId,
}: {
  studentId: string;
  enrollmentId: string;
  mentorId: string | null;
  advisorId: string | null;
}) =>
  api(`${enrollmentPath(studentId, enrollmentId)}/assignment`, {
    method: "PATCH",
    body: { ...(mentorId && { mentorId }), ...(advisorId && { advisorId }) },
  });
