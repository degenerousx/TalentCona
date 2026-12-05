import { useMutation, useQuery } from "@tanstack/react-query";
import { api, apiDownload } from "@/lib/api";
import type {
  CostKey,
  FinancialSummary,
  MentorRow,
  MentorStatus,
  MentorSummary,
  Money,
  Overview,
  ProgramRevenue,
  ProgramRow,
  RangeId,
  ResponseDay,
  StudentSummary,
  TrendPoint,
} from "./data";

const BASE = "/admin/reports/insights";

// ---- Backend shapes (Postman examples, 2026-11-18) -------------------------------
// Money is in minor units (kobo): amount = minor / minorUnit.

type ApiMoneyBlock = { amountMinor: number; currency: string; minorUnit: number; changePercent: number | null };

type ApiOverview = {
  totalRevenueYtd: ApiMoneyBlock;
  totalRevenueMtd: ApiMoneyBlock;
  platformGrowth: {
    enrollmentChangePercent: number | null;
    currentEnrollments: number;
    priorEnrollments: number;
    label: string | null;
  };
  completionRate: { ratePercent: number | null; changePercent: number | null; completed: number; cohortTotal: number };
  currency: string;
  minorUnit: number;
};

type ApiFinancialSummary = {
  currency: string;
  minorUnit: number;
  totalRevenueMinor: number;
  highestRevenue: { programId: string; programTitle: string; revenueMinor: number } | null;
  avgRevenuePerStudentMinor: number;
  bestValue: { programId: string; programTitle: string; revenuePerStudentMinor: number } | null;
  pie: { platformFeesMinor: number; mentorPayoutsMinor: number; referralCostsMinor: number };
  netOperatingIncomeMinor: number;
};

type ApiRevenueByProgram = {
  currency: string;
  minorUnit: number;
  programs: {
    programId: string;
    programTitle: string;
    revenueMinor: number;
    studentCount: number;
    revenuePerStudentMinor: number;
  }[];
};

type ApiStudentSummary = {
  totalEnrolled: number;
  totalCompleted: number;
  inProgress: number;
  droppedOut: number;
  completionRatePercent: number | null;
  dropoutRatePercent: number | null;
};

type ApiProgramRow = {
  programId: string;
  programTitle: string;
  totalEnrolled: number;
  completed: number;
  inProgress: number;
  dropped: number;
  completionRatePercent: number | null;
  avgDurationMonths: number | null;
};

type ApiTrend = {
  points: { period: string; completionRatePercent: number | null; completed: number; cohortTotal: number }[];
};

type ApiMentorSummary = {
  averageLatencyMs: number | null;
  responseRatePercent: number | null;
  answeredQueries: number;
  pendingQueries: number;
  totalQueries: number;
};

type ApiMentorRow = {
  mentorUserId: string;
  mentorName: string;
  programTitle: string | null;
  answeredQueries: number;
  pendingQueries: number;
  totalQueries: number;
  responseRatePercent: number | null;
  averageLatencyMs: number | null;
  status: string | null;
};

type ApiSeries = { points: { day: string; averageLatencyMs: number | null; sampleCount: number }[] };

/** Both lists page with a cursor and also send hasPrevious / prevCursor. */
type CursorPage<T> = { items: T[]; limit: number; hasNext: boolean; nextCursor: string | null };

// ---- Mapping ----------------------------------------------------------------------

const money = (minor: number | null | undefined, minorUnit: number, currency: string): Money => ({
  amount: (minor ?? 0) / (minorUnit || 1),
  currency,
});

const msToHours = (ms: number | null | undefined) => (ms == null ? null : Math.round(ms / 360_000) / 10);

const STATUSES: MentorStatus[] = ["Excellent", "Good", "Needs Attention"];

/**
 * The backend's status: Excellent ≥ 95%, Good ≥ 89%, Needs Attention < 89%, null
 * when the mentor had no queries (backend, 2026-11-20). An unknown label falls
 * back to the same rule.
 */
function mentorStatus(status: string | null, rate: number | null): MentorStatus | null {
  const known = STATUSES.find((s) => s.toLowerCase() === status?.toLowerCase());
  if (known) return known;
  if (rate == null) return null;
  return rate >= 95 ? "Excellent" : rate >= 89 ? "Good" : "Needs Attention";
}

function toOverview(o: ApiOverview): Overview {
  return {
    revenueYtd: money(o.totalRevenueYtd.amountMinor, o.totalRevenueYtd.minorUnit, o.totalRevenueYtd.currency),
    revenueYtdChange: o.totalRevenueYtd.changePercent,
    revenueMtd: money(o.totalRevenueMtd.amountMinor, o.totalRevenueMtd.minorUnit, o.totalRevenueMtd.currency),
    revenueMtdChange: o.totalRevenueMtd.changePercent,
    enrollmentGrowth: o.platformGrowth.enrollmentChangePercent,
    enrollmentLabel: o.platformGrowth.label || "Student enrollment",
    completionRate: o.completionRate.ratePercent,
    completionRateChange: o.completionRate.changePercent,
  };
}

function toFinancialSummary(f: ApiFinancialSummary): FinancialSummary {
  const m = (minor: number) => money(minor, f.minorUnit, f.currency);
  const costs: Record<CostKey, Money> = {
    platformFees: m(f.pie.platformFeesMinor),
    mentorPayouts: m(f.pie.mentorPayoutsMinor),
    referralCosts: m(f.pie.referralCostsMinor),
  };
  return {
    totalRevenue: m(f.totalRevenueMinor),
    highestRevenue: f.highestRevenue
      ? { program: f.highestRevenue.programTitle, revenue: m(f.highestRevenue.revenueMinor) }
      : null,
    avgRevenuePerStudent: m(f.avgRevenuePerStudentMinor),
    bestValue: f.bestValue
      ? { program: f.bestValue.programTitle, perStudent: m(f.bestValue.revenuePerStudentMinor) }
      : null,
    costs,
    netOperatingIncome: m(f.netOperatingIncomeMinor),
  };
}

const toProgramRevenue = (r: ApiRevenueByProgram): ProgramRevenue[] =>
  r.programs.map((p) => ({
    id: p.programId,
    program: p.programTitle,
    revenue: money(p.revenueMinor, r.minorUnit, r.currency),
    students: p.studentCount,
    perStudent: money(p.revenuePerStudentMinor, r.minorUnit, r.currency),
  }));

const toStudentSummary = (s: ApiStudentSummary): StudentSummary => ({
  enrolled: s.totalEnrolled,
  completed: s.totalCompleted,
  inProgress: s.inProgress,
  dropped: s.droppedOut,
  completionRate: s.completionRatePercent,
  dropoutRate: s.dropoutRatePercent,
});

const toProgramRow = (p: ApiProgramRow): ProgramRow => ({
  id: p.programId,
  program: p.programTitle,
  enrolled: p.totalEnrolled,
  completed: p.completed,
  inProgress: p.inProgress,
  dropped: p.dropped,
  completionRate: p.completionRatePercent,
  avgDurationMonths: p.avgDurationMonths,
});

/** "2026-06" → "Jun" (or "Jun 2026" when the trend crosses a year). */
function toTrend(t: ApiTrend): TrendPoint[] {
  const years = new Set(t.points.map((p) => p.period.slice(0, 4)));
  const fmt = new Intl.DateTimeFormat("en-GB", {
    month: "short",
    year: years.size > 1 ? "numeric" : undefined,
    timeZone: "UTC",
  });
  return t.points.map((p) => ({
    month: fmt.format(new Date(`${p.period}-01T00:00:00Z`)),
    rate: p.completionRatePercent,
  }));
}

const toMentorSummary = (s: ApiMentorSummary): MentorSummary => ({
  avgResponseHours: msToHours(s.averageLatencyMs),
  responseRate: s.responseRatePercent,
  answered: s.answeredQueries,
  pending: s.pendingQueries,
  total: s.totalQueries,
});

const toMentorRow = (m: ApiMentorRow): MentorRow => ({
  id: m.mentorUserId,
  mentor: m.mentorName,
  program: m.programTitle,
  responseRate: m.responseRatePercent,
  avgResponseHours: msToHours(m.averageLatencyMs),
  answered: m.answeredQueries,
  pending: m.pendingQueries,
  total: m.totalQueries,
  status: mentorStatus(m.status, m.responseRatePercent),
});

const toSeries = (s: ApiSeries): ResponseDay[] =>
  s.points.map((p) => ({
    date: new Date(`${p.day}T00:00:00Z`),
    avgResponseHours: msToHours(p.averageLatencyMs),
    samples: p.sampleCount,
  }));

// ---- Queries ----------------------------------------------------------------------

const ROOT = "reports-insights";

/** Every page of a cursor-paged list (one row per program or mentor — small). */
async function fetchAllCursor<T>(path: string, query: Record<string, string | undefined> = {}): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | undefined;
  do {
    const res = await api<CursorPage<T>>(path, { query: { ...query, limit: 20, cursor } });
    items.push(...res.items);
    cursor = res.hasNext && res.nextCursor ? res.nextCursor : undefined;
  } while (cursor);
  return items;
}

export function useOverview() {
  return useQuery({
    queryKey: [ROOT, "overview"],
    queryFn: async () => toOverview(await api<ApiOverview>(`${BASE}/overview`)),
  });
}

export function useFinancialSummary(range: RangeId) {
  return useQuery({
    queryKey: [ROOT, "financial", "summary", { range }],
    queryFn: async () => toFinancialSummary(await api<ApiFinancialSummary>(`${BASE}/financial/summary`, { query: { range } })),
  });
}

export function useRevenueByProgram(range: RangeId) {
  return useQuery({
    queryKey: [ROOT, "financial", "by-program", { range }],
    queryFn: async () =>
      toProgramRevenue(await api<ApiRevenueByProgram>(`${BASE}/financial/revenue-by-program`, { query: { range } })),
  });
}

export function useStudentSummary(range: RangeId) {
  return useQuery({
    queryKey: [ROOT, "students", "summary", { range }],
    queryFn: async () => toStudentSummary(await api<ApiStudentSummary>(`${BASE}/student-success/summary`, { query: { range } })),
  });
}

/** All-time per-program figures — the endpoint takes no range. */
export function useProgramCompletion() {
  return useQuery({
    queryKey: [ROOT, "students", "by-program"],
    queryFn: async () => (await fetchAllCursor<ApiProgramRow>(`${BASE}/student-success/by-program`)).map(toProgramRow),
  });
}

/** Last six months — the endpoint takes no range. */
export function useCompletionTrend() {
  return useQuery({
    queryKey: [ROOT, "students", "trend"],
    queryFn: async () => toTrend(await api<ApiTrend>(`${BASE}/student-success/completion-trend`)),
  });
}

export function useMentorSummary(range: RangeId) {
  return useQuery({
    queryKey: [ROOT, "mentors", "summary", { range }],
    queryFn: async () => toMentorSummary(await api<ApiMentorSummary>(`${BASE}/mentor-response/summary`, { query: { range } })),
  });
}

export function useMentorSeries(range: RangeId) {
  return useQuery({
    queryKey: [ROOT, "mentors", "series", { range }],
    queryFn: async () => toSeries(await api<ApiSeries>(`${BASE}/mentor-response/series`, { query: { range } })),
  });
}

export function useMentorRows(range: RangeId) {
  return useQuery({
    queryKey: [ROOT, "mentors", "by-mentor", { range }],
    queryFn: async () =>
      (await fetchAllCursor<ApiMentorRow>(`${BASE}/mentor-response/by-mentor`, { range })).map(toMentorRow),
  });
}

// ---- Export -----------------------------------------------------------------------

export type ExportTab = "financial" | "student-success" | "mentor-response";

/** Asks the browser to save a downloaded file. */
function saveFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  // Give the browser a moment to start the download before freeing the blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Downloads a tab's report as an Excel workbook (.xlsx) built by the backend. */
export function useExportReport() {
  return useMutation({
    mutationFn: async ({ tab, range }: { tab: ExportTab; range: RangeId }) => {
      const file = await apiDownload(`${BASE}/${tab}/export`, { query: { range } });
      saveFile(file.blob, file.filename ?? `${tab}-report-${range}.xlsx`);
    },
  });
}
