/** Reports & Insights UI types. The data comes from `api.ts`. */

export type Money = { amount: number; currency: string };

/** Reporting period the summaries cover. Default `this_month`. */
export type RangeId = "this_month" | "last_30d" | "last_90d";

export const RANGES: { id: RangeId; label: string }[] = [
  { id: "this_month", label: "This month" },
  { id: "last_30d", label: "Last 30 days" },
  { id: "last_90d", label: "Last 90 days" },
];

/* Overview (KPI cards) */

export type Overview = {
  revenueYtd: Money;
  /** Percent vs. the same period last year; null when there's nothing to compare. */
  revenueYtdChange: number | null;
  revenueMtd: Money;
  revenueMtdChange: number | null;
  enrollmentGrowth: number | null;
  enrollmentLabel: string;
  completionRate: number | null;
  completionRateChange: number | null;
};

/* Financial report */

export type CostKey = "platformFees" | "mentorPayouts" | "referralCosts";

export const COSTS: { key: CostKey; label: string; color: string }[] = [
  { key: "platformFees", label: "Platform Fees", color: "#3b82f6" },
  { key: "mentorPayouts", label: "Mentor Payouts", color: "#ef4444" },
  { key: "referralCosts", label: "Referral Costs", color: "#f59e0b" },
];

export type FinancialSummary = {
  totalRevenue: Money;
  highestRevenue: { program: string; revenue: Money } | null;
  avgRevenuePerStudent: Money;
  bestValue: { program: string; perStudent: Money } | null;
  costs: Record<CostKey, Money>;
  netOperatingIncome: Money;
};

export type ProgramRevenue = {
  id: string;
  program: string;
  revenue: Money;
  students: number;
  perStudent: Money;
};

/* Student success report */

export type StudentSummary = {
  enrolled: number;
  completed: number;
  inProgress: number;
  dropped: number;
  completionRate: number | null;
  dropoutRate: number | null;
};

export type ProgramRow = {
  id: string;
  program: string;
  enrolled: number;
  completed: number;
  inProgress: number;
  dropped: number;
  completionRate: number | null;
  avgDurationMonths: number | null;
};

/** One month of the completion trend; `rate` is null when no cohort finished that month. */
export type TrendPoint = { month: string; rate: number | null };

/* Mentor response rate report */

export type MentorStatus = "Excellent" | "Good" | "Needs Attention";

export type MentorSummary = {
  avgResponseHours: number | null;
  responseRate: number | null;
  answered: number;
  pending: number;
  total: number;
};

export type MentorRow = {
  id: string;
  mentor: string;
  program: string | null;
  responseRate: number | null;
  avgResponseHours: number | null;
  answered: number;
  pending: number;
  total: number;
  /** Null when the mentor had no queries in the period. */
  status: MentorStatus | null;
};

/** Average response time for one day of the selected period. */
export type ResponseDay = { date: Date; avgResponseHours: number | null; samples: number };
