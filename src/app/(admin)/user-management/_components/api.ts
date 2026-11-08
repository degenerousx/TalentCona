"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

/**
 * User Management ↔ backend.
 * - Students (read-only): list, overview, one enrollment with its activity,
 *   engagement and performance — Postman "Admin App / User Management / Students".
 *   A student's fundraising campaign comes from the Financial Ops campaign list.
 * - Mentors: applications (review), assigning mentors to programs, availability
 *   and mentorship reports — Postman "mentor application/onboarding/admin" and
 *   "mentorship/admin".
 * The mentor roster and partners have no admin endpoints yet and stay on their mock screens.
 */

// ---- Backend shapes (from Postman examples) ---------------------------------

type CursorPage<T> = { items: T[]; limit: number; hasNext: boolean; nextCursor: string | null };
type Page<T> = { items: T[]; page: number; pageSize: number; total: number; totalPages: number };

export type Weekday = "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";

type ApiAvailability = {
  maxStudents: number | null;
  currentStudentCount?: number;
  slots?: Array<{ dayOfWeek: Weekday; slotIndex: number }>;
};

type ApiAsset = { id: string; secureUrl?: string; storageType?: string; mimeType?: string } | null;

type ApiApplication = {
  id: string;
  mentorUserId: string;
  status: string;
  legalFullName: string | null;
  professionalBio: string | null;
  country: string | null;
  idDocumentType: string | null;
  totalYearsExperience: number | null;
  linkedinOrPortfolioUrl: string | null;
  hasAcceptedTermsAndConditions?: boolean;
  hasAcceptedPrivacyPolicy?: boolean;
  hasAcceptedCodeOfConduct?: boolean;
  submittedAt: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  adminNotes: string | null;
  createdAt: string;
  mentorUser?: { id: string; email: string; fullName: string | null; mentorAvailability?: ApiAvailability | null };
  highestEducationalLevel?: { label: string } | null;
  selfieImageAsset?: ApiAsset;
  governmentIdImageAsset?: ApiAsset;
  expertiseSelections?: Array<{ yearsOfExperience: number | null; expertiseArea?: { label: string } | null }>;
};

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
  attachments?: Array<{ id?: string; mediaAssetId?: string; url?: string; secureUrl?: string; fileName?: string }>;
  // Names aren't in the examples; used when the backend includes them.
  student?: { fullName?: string | null; email?: string } | null;
  studentUser?: { fullName?: string | null; email?: string } | null;
  reportedUser?: { fullName?: string | null; email?: string } | null;
};

type ApiProgram = { id: string; title: string; school?: { name: string } | null };

// ---- UI types -------------------------------------------------------------------

/** "Draft" | "Submitted" | "ChangesRequested" | "Approved" | "Rejected" (Postman examples). */
export type ApplicationStatus = "Draft" | "Submitted" | "ChangesRequested" | "Approved" | "Rejected";

/** Weekday → the slot indexes (0–5) the mentor is free in. */
export type WeeklySlots = Record<Weekday, number[]>;

export type Availability = { maxStudents: number | null; currentStudents: number; slots: WeeklySlots };

export type MentorApplication = {
  id: string;
  mentorUserId: string;
  status: ApplicationStatus;
  name: string;
  email: string;
  bio: string;
  country: string | null;
  education: string | null;
  experience: number | null;
  expertise: Array<{ skill: string; years: number | null }>;
  link: string | null;
  idDocumentType: string | null;
  idDocumentAssetId: string | null;
  selfieAssetId: string | null;
  agreementsAccepted: boolean;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  rejectionReason: string | null;
  adminNotes: string | null;
  availability: Availability | null;
};

/** Mentorship report statuses; PATCH …/status accepts these four. */
export const REPORT_STATUSES = ["Submitted", "InReview", "Resolved", "Dismissed"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export type MentorshipReport = {
  id: string;
  mentorAssignmentId: string;
  reportedUserId: string;
  reporter: string;
  /** The reported mentor or advisor, when the backend sends a name. */
  reported: string | null;
  targetRole: string;
  category: string;
  description: string;
  status: ReportStatus;
  adminNotes: string;
  createdAt: Date;
  handledAt: Date | null;
  attachments: Array<{ label: string; assetId?: string; url?: string }>;
};

export type ProgramOption = { id: string; title: string; school: string | null };

// ---- Mapping --------------------------------------------------------------------

export const WEEKDAYS: Weekday[] = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

export const emptySlots = (): WeeklySlots =>
  Object.fromEntries(WEEKDAYS.map((d) => [d, [] as number[]])) as unknown as WeeklySlots;

function toAvailability(a: ApiAvailability | null | undefined): Availability | null {
  if (!a) return null;
  const slots = emptySlots();
  for (const s of a.slots ?? []) if (slots[s.dayOfWeek] && !slots[s.dayOfWeek].includes(s.slotIndex)) slots[s.dayOfWeek].push(s.slotIndex);
  for (const d of WEEKDAYS) slots[d].sort((x, y) => x - y);
  return { maxStudents: a.maxStudents ?? null, currentStudents: a.currentStudentCount ?? 0, slots };
}

const date = (iso: string | null | undefined) => (iso ? new Date(iso) : null);

function toApplication(a: ApiApplication): MentorApplication {
  return {
    id: a.id,
    mentorUserId: a.mentorUserId,
    status: a.status as ApplicationStatus,
    name: a.legalFullName?.trim() || a.mentorUser?.fullName?.trim() || a.mentorUser?.email || "Unnamed applicant",
    email: a.mentorUser?.email ?? "",
    bio: a.professionalBio ?? "",
    country: a.country,
    education: a.highestEducationalLevel?.label ?? null,
    experience: a.totalYearsExperience,
    expertise: (a.expertiseSelections ?? []).map((e) => ({ skill: e.expertiseArea?.label ?? "Expertise", years: e.yearsOfExperience })),
    link: a.linkedinOrPortfolioUrl,
    idDocumentType: a.idDocumentType,
    idDocumentAssetId: a.governmentIdImageAsset?.id ?? null,
    selfieAssetId: a.selfieImageAsset?.id ?? null,
    agreementsAccepted: !!(a.hasAcceptedTermsAndConditions && a.hasAcceptedPrivacyPolicy && a.hasAcceptedCodeOfConduct),
    submittedAt: date(a.submittedAt),
    reviewedAt: date(a.reviewedAt),
    rejectionReason: a.rejectionReason,
    adminNotes: a.adminNotes,
    availability: toAvailability(a.mentorUser?.mentorAvailability),
  };
}

const personName = (p: { fullName?: string | null; email?: string } | null | undefined, fallback: string) =>
  p?.fullName?.trim() || p?.email || fallback;

function toReport(r: ApiReport): MentorshipReport {
  return {
    id: r.id,
    mentorAssignmentId: r.mentorAssignmentId,
    reportedUserId: r.reportedUserId,
    reporter: personName(r.studentUser ?? r.student, "A student"),
    reported: r.reportedUser ? personName(r.reportedUser, "") || null : null,
    targetRole: r.targetRole,
    category: r.category,
    description: r.description ?? "",
    status: (REPORT_STATUSES as readonly string[]).includes(r.status) ? (r.status as ReportStatus) : "Submitted",
    adminNotes: r.adminNotes ?? "",
    createdAt: new Date(r.createdAt),
    handledAt: date(r.handledAt),
    attachments: (r.attachments ?? []).map((f, i) => ({
      label: f.fileName ?? `Attachment ${i + 1}`,
      assetId: f.mediaAssetId ?? f.id,
      url: f.secureUrl ?? f.url,
    })),
  };
}

/** "MissedSessionsNoShow" → "Missed sessions no show". */
export const humanize = (code: string) =>
  code.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase()).replace(/ ([A-Z])/g, (_, c: string) => ` ${c.toLowerCase()}`);

// ---- Queries --------------------------------------------------------------------

/** Every User Management query key starts with this — mutations refresh them all. */
const ROOT = "user-management";

/** Every page of a cursor-paged list (the mentor lists are small). */
async function fetchAllCursor<T>(path: string, query: Record<string, string | undefined> = {}): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | undefined;
  do {
    const res = await api<CursorPage<T>>(path, { query: { ...query, limit: 100, cursor } });
    items.push(...res.items);
    cursor = res.hasNext && res.nextCursor ? res.nextCursor : undefined;
  } while (cursor);
  return items;
}

/** All mentor applications, every status. The review page reads one from this list (there is no single-application endpoint). */
export function useMentorApplications() {
  return useQuery({
    queryKey: [ROOT, "applications"],
    queryFn: async () => (await fetchAllCursor<ApiApplication>("/mentor-application/admin")).map(toApplication),
  });
}

export function useMentorshipReports() {
  return useQuery({
    queryKey: [ROOT, "reports"],
    queryFn: async () => (await fetchAllCursor<ApiReport>("/mentorship/admin/reports")).map(toReport),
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

/** Approve, reject or send back an application. `reason` and `adminNotes` are optional. */
export const decideApplication = ({
  mentorUserId,
  decision,
  reason,
  adminNotes,
}: {
  mentorUserId: string;
  decision: Decision;
  reason?: string;
  adminNotes?: string;
}) =>
  api(`/mentor-application/admin/${mentorUserId}/${decision}`, {
    method: "POST",
    body: { reason: reason?.trim() || undefined, adminNotes: adminNotes?.trim() || undefined },
  });

/** One program per call; there's no role or unassign endpoint. */
export async function assignMentor({ mentorUserId, programIds }: { mentorUserId: string; programIds: string[] }) {
  for (const programId of programIds) {
    await api("/mentorship/admin/programs/assign-mentor", { method: "POST", body: { mentorUserId, programId } });
  }
}

/** Replaces the mentor's weekly slots (lowercase day keys → slot indexes) and capacity. */
export const updateAvailability = ({
  mentorUserId,
  slots,
  maxStudents,
}: {
  mentorUserId: string;
  slots: WeeklySlots;
  maxStudents: number | null;
}) =>
  api(`/mentorship/admin/mentors/${mentorUserId}/availability`, {
    method: "POST",
    body: {
      slots: Object.fromEntries(WEEKDAYS.map((d) => [d.toLowerCase(), slots[d]])),
      ...(maxStudents != null && { maxStudents }),
    },
  });

export const updateReportStatus = ({ id, status, adminNotes }: { id: string; status: ReportStatus; adminNotes: string }) =>
  api(`/mentorship/admin/reports/${id}/status`, {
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
