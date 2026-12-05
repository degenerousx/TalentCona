"use client";

import { useState } from "react";
import {
  Award,
  CircleAlert,
  CircleCheckBig,
  Clock,
  DollarSign,
  Download,
  TrendingUp,
  Users,
} from "lucide-react";
import { BarChartView, ChartCard, LineChartView, PieChartView, type Datum, type Slice } from "./Charts";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { MetricTile } from "@/components/ui/MetricTile";
import { Pill, type PillTone } from "@/components/ui/Pill";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StatCard } from "@/components/ui/StatCard";
import { Spinner } from "@/components/ui/Spinner";
import { EmptyState, ErrorState, LoadingState, QueryState } from "@/components/ui/States";
import { TabPanel, Tabs, type TabItem } from "@/components/ui/Tabs";
import {
  useCompletionTrend,
  useExportReport,
  useFinancialSummary,
  useMentorRows,
  useMentorSeries,
  useMentorSummary,
  useOverview,
  useProgramCompletion,
  useRevenueByProgram,
  useStudentSummary,
  type ExportTab,
} from "./api";
import { COSTS, RANGES, type MentorRow, type MentorStatus, type Money, type ProgramRow, type RangeId, type ResponseDay } from "./data";

type TabId = "financial" | "students" | "mentors";

const tabs: TabItem<TabId>[] = [
  { id: "financial", label: "Financial Report" },
  { id: "students", label: "Student Success Report" },
  { id: "mentors", label: "Mentors Response Rate Report" },
];

const ID = "reports";
const tileIcon = { strokeWidth: 1.67 } as const;
const PERCENT_TICKS = [0, 25, 50, 75, 100];

// ---- Formatting -------------------------------------------------------------------

const formatMoney = (m: Money) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: m.currency,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0,
  }).format(m.amount);

/** "₦896K" — for chart axes. */
const compactMoney = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);

const round1 = (n: number) => Math.round(n * 10) / 10;
const pct = (n: number | null) => (n == null ? "—" : `${round1(n)}%`);
const signedPct = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${round1(Math.abs(n))}%`;
const hrs = (n: number | null) => (n == null ? "—" : `${n} ${n === 1 ? "hr" : "hrs"}`);
const count = (n: number) => n.toLocaleString("en-US");
const rangeLabel = (r: RangeId) => RANGES.find((x) => x.id === r)!.label;

/** Footnote colour for a change: green up, red down. */
const changeClass = (n: number | null, neutral: string) =>
  n == null || n === 0 ? neutral : n > 0 ? "text-green-600" : "text-red-600";

/** Five evenly spaced, round y-axis ticks from 0 up to at least `max`. */
function niceTicks(max: number): number[] {
  if (!(max > 0)) return [0, 1, 2, 3, 4];
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((f) => f * mag).find((s) => s >= raw)!;
  return [0, 1, 2, 3, 4].map((i) => round1(i * step));
}

// ---- Shared bits ------------------------------------------------------------------

function ReportHeader({
  title,
  tab,
  range,
  onRangeChange,
}: {
  title: string;
  tab: ExportTab;
  range: RangeId;
  onRangeChange: (r: RangeId) => void;
}) {
  const exporter = useExportReport();
  const runExport = () => exporter.mutate({ tab, range });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-lg leading-7 font-semibold text-gray-900">{title}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <span>Period</span>
            <select
              value={range}
              onChange={(e) => {
                exporter.reset();
                onRangeChange(e.target.value as RangeId);
              }}
              className="h-10 rounded-lg border border-hairline bg-white px-3 text-sm text-slate-700 focus:border-accent focus:outline-none"
            >
              {RANGES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
          <Button
            variant="primary"
            size="md"
            onClick={runExport}
            disabled={exporter.isPending}
            icon={
              exporter.isPending ? (
                <Spinner size="sm" />
              ) : (
                <Download aria-hidden className="size-4" strokeWidth={1.33} />
              )
            }
          >
            {exporter.isPending ? "Exporting…" : "Export Report"}
          </Button>
        </div>
      </div>
      {exporter.isError && (
        <ErrorState error={exporter.error} title="Couldn't export the report" onRetry={runExport} retrying={exporter.isPending} />
      )}
    </div>
  );
}

function TileGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

type ReportProps = { range: RangeId; onRangeChange: (r: RangeId) => void };

// ---- Financial --------------------------------------------------------------------

function FinancialReport({ range, onRangeChange }: ReportProps) {
  const summary = useFinancialSummary(range);
  const revenue = useRevenueByProgram(range);

  return (
    <div className="flex flex-col gap-7">
      <ReportHeader title="Financial Breakdown" tab="financial" range={range} onRangeChange={onRangeChange} />

      <QueryState query={summary} errorTitle="Couldn't load the financial summary" loading={<LoadingState variant="block" />}>
        {(s) => {
          const slices: (Slice & { amount: Money })[] = COSTS.map((c) => ({
            label: c.label,
            value: s.costs[c.key].amount,
            amount: s.costs[c.key],
            color: c.color,
          }));
          const costTotal = slices.reduce((sum, x) => sum + x.value, 0);
          const share = (v: number) => (costTotal > 0 ? `${round1((v / costTotal) * 100)}%` : "0%");
          return (
            <>
              <TileGrid>
                <MetricTile tone="green" icon={<DollarSign {...tileIcon} />} label="Total Revenue" value={formatMoney(s.totalRevenue)} caption="From all programs" />
                <MetricTile
                  tone="blue"
                  icon={<TrendingUp {...tileIcon} />}
                  label="Highest Revenue"
                  value={s.highestRevenue ? formatMoney(s.highestRevenue.revenue) : "—"}
                  caption={s.highestRevenue?.program ?? "No revenue in this period"}
                />
                <MetricTile tone="purple" icon={<DollarSign {...tileIcon} />} label="Avg Revenue/Student" value={formatMoney(s.avgRevenuePerStudent)} caption="Platform average" />
                <MetricTile
                  tone="orange"
                  icon={<Award {...tileIcon} />}
                  label="Best Value"
                  value={s.bestValue?.program ?? "—"}
                  caption={s.bestValue ? `${formatMoney(s.bestValue.perStudent)}/student avg` : "No revenue in this period"}
                />
              </TileGrid>

              <section aria-label="Cost breakdown" className="flex flex-col items-center gap-8 lg:flex-row">
                <div className="w-full lg:w-[455px] lg:shrink-0">
                  {costTotal > 0 ? (
                    <PieChartView data={slices} />
                  ) : (
                    <EmptyState title="No fees or costs" description={`Nothing recorded for ${rangeLabel(range).toLowerCase()}.`} />
                  )}
                </div>
                <ul className="flex w-full flex-col gap-4">
                  {slices.map((b) => (
                    <li key={b.label} className="flex min-h-[76px] items-center justify-between gap-4 rounded-lg bg-gray-50 px-4 py-3">
                      <span className="flex items-center gap-3 text-base leading-6 font-medium text-slate-500">
                        <span aria-hidden="true" className="size-4 shrink-0 rounded" style={{ backgroundColor: b.color }} />
                        {b.label}
                      </span>
                      <span className="flex flex-col items-end">
                        <span className="text-base leading-6 font-bold text-gray-900">{formatMoney(b.amount)}</span>
                        <span className="text-sm leading-5 text-slate-900">{share(b.value)}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="flex flex-col gap-2 rounded-lg bg-blue-50 p-6">
                <h3 className="text-lg leading-[27px] font-semibold text-blue-900">Summary</h3>
                <ul className="flex flex-col gap-1 text-sm leading-5 text-blue-700">
                  <li>
                    Total platform fees collected: <strong className="font-bold">{formatMoney(s.costs.platformFees)}</strong>
                  </li>
                  <li>
                    Total mentor payouts: <strong className="font-bold">{formatMoney(s.costs.mentorPayouts)}</strong>
                  </li>
                  <li>
                    Total referral costs: <strong className="font-bold">{formatMoney(s.costs.referralCosts)}</strong>
                  </li>
                  <li>
                    Net operating income: <strong className="font-bold">{formatMoney(s.netOperatingIncome)}</strong>
                  </li>
                </ul>
              </section>
            </>
          );
        }}
      </QueryState>

      <ChartCard title="Revenue by Program">
        <QueryState
          query={revenue}
          errorTitle="Couldn't load revenue by program"
          loading={<LoadingState variant="block" />}
          isEmpty={(rows) => rows.length === 0}
          empty={<EmptyState title="No revenue yet" description={`No program earned revenue in ${rangeLabel(range).toLowerCase()}.`} />}
        >
          {(rows) => {
            const currency = rows[0].revenue.currency;
            const data: Datum[] = rows.map((r) => ({ label: r.program, value: r.revenue.amount }));
            return (
              <BarChartView
                data={data}
                color="#10b981"
                yLabel={`Revenue (${currency})`}
                yTicks={niceTicks(Math.max(...data.map((x) => x.value)))}
                format={(v) => formatMoney({ amount: v, currency })}
                tickFormat={(v) => compactMoney(v, currency)}
              />
            );
          }}
        </QueryState>
      </ChartCard>
    </div>
  );
}

// ---- Student success --------------------------------------------------------------

const programColumns: Column<ProgramRow>[] = [
  { key: "program", header: "Program", rowHeader: true, className: "min-w-[150px]" },
  { key: "enrolled", header: "Total Enrolled", className: "font-medium" },
  { key: "completed", header: "Completed", className: "font-medium text-green-600" },
  { key: "inProgress", header: "In Progress", className: "font-medium text-blue-600" },
  { key: "dropped", header: "Dropped", className: "font-medium text-red-600" },
  { key: "completionRate", header: "Completion Rate", className: "font-semibold", render: (r) => pct(r.completionRate) },
  {
    key: "avgDurationMonths",
    header: "Avg Duration",
    render: (r) => (r.avgDurationMonths == null ? "—" : `${round1(r.avgDurationMonths)} months`),
  },
];

function StudentSuccessReport({ range, onRangeChange }: ReportProps) {
  const summary = useStudentSummary(range);
  const programs = useProgramCompletion();
  const trend = useCompletionTrend();

  return (
    <div className="flex flex-col gap-7">
      <ReportHeader title="Program Completion Rate Report" tab="student-success" range={range} onRangeChange={onRangeChange} />

      <QueryState query={summary} errorTitle="Couldn't load the student summary" loading={<LoadingState variant="block" />}>
        {(s) => (
          <TileGrid>
            <MetricTile tone="purple" icon={<Users {...tileIcon} />} label="Total Enrolled" value={count(s.enrolled)} caption="Across all programs" />
            <MetricTile tone="green" icon={<CircleCheckBig {...tileIcon} />} label="Total Completed" value={count(s.completed)} caption={`${pct(s.completionRate)} overall rate`} />
            <MetricTile tone="blue" icon={<Clock {...tileIcon} />} label="In Progress" value={count(s.inProgress)} caption="Currently active" />
            <MetricTile tone="red" icon={<CircleAlert {...tileIcon} />} label="Dropped Out" value={count(s.dropped)} caption={`${pct(s.dropoutRate)} dropout rate`} />
          </TileGrid>
        )}
      </QueryState>

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <ChartCard title="Completion Rate by Program">
          <QueryState
            query={programs}
            errorTitle="Couldn't load completion by program"
            loading={<LoadingState variant="block" />}
            isEmpty={(rows) => rows.length === 0}
            empty={<EmptyState title="No enrollments yet" />}
          >
            {(rows) => (
              <BarChartView
                data={rows.map((r) => ({ label: r.program, value: r.completionRate ?? 0 }))}
                color="#3b82f6"
                yLabel="Completion Rate (%)"
                yTicks={PERCENT_TICKS}
                format={(v) => `${v}%`}
              />
            )}
          </QueryState>
        </ChartCard>
        <ChartCard title="Completion Rate Trend (6 Months)">
          <QueryState
            query={trend}
            errorTitle="Couldn't load the completion trend"
            loading={<LoadingState variant="block" />}
            isEmpty={(points) => points.every((p) => p.rate == null)}
            empty={<EmptyState title="No completions yet" description="The trend appears once cohorts finish." />}
          >
            {(points) => (
              <LineChartView
                // Months with no finishing cohort have no rate; leave them out rather than plot 0%.
                data={points.flatMap((p) => (p.rate == null ? [] : [{ label: p.month, value: p.rate }]))}
                color="#10b981"
                yLabel="Completion Rate (%)"
                yTicks={PERCENT_TICKS}
                format={(v) => `${v}%`}
              />
            )}
          </QueryState>
        </ChartCard>
      </div>

      <QueryState
        query={programs}
        errorTitle="Couldn't load completion by program"
        isEmpty={(rows) => rows.length === 0}
        empty={<EmptyState title="No programs to show" description="Programs appear here once students enroll." />}
      >
        {(rows) => <DataTable caption="Completion by program" columns={programColumns} rows={rows} rowKey={(r) => r.id} />}
      </QueryState>
    </div>
  );
}

// ---- Mentors ----------------------------------------------------------------------

const statusTone: Record<MentorStatus, PillTone> = {
  Excellent: "green",
  Good: "blue",
  "Needs Attention": "orange",
};

const statusBar: Record<MentorStatus, string> = {
  Excellent: "bg-green-600",
  Good: "bg-blue-600",
  "Needs Attention": "bg-orange-600",
};

const mentorColumns: Column<MentorRow>[] = [
  { key: "mentor", header: "Mentor", rowHeader: true, className: "min-w-[160px]" },
  { key: "program", header: "Program", className: "text-gray-600", render: (m) => m.program ?? "—" },
  {
    key: "responseRate",
    header: "Response Rate",
    render: (m) =>
      m.responseRate == null ? (
        "—"
      ) : (
        <span className="flex items-center gap-2">
          <ProgressBar
            value={m.responseRate}
            label={`${m.mentor} response rate`}
            barClassName={m.status ? statusBar[m.status] : "bg-slate-400"}
            className="w-32"
          />
          <span className="font-semibold">{pct(m.responseRate)}</span>
        </span>
      ),
  },
  { key: "avgResponseHours", header: "Avg Response Time", render: (m) => hrs(m.avgResponseHours) },
  { key: "status", header: "Status", render: (m) => (m.status ? <Pill tone={statusTone[m.status]}>{m.status}</Pill> : "—") },
];

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Average response time per weekday across the period, weighted by how many replies each day had. */
function byWeekday(days: ResponseDay[]): Datum[] {
  const totals = WEEKDAYS.map(() => ({ hours: 0, samples: 0 }));
  for (const d of days) {
    if (d.avgResponseHours == null || d.samples === 0) continue;
    const t = totals[(d.date.getUTCDay() + 6) % 7]; // Monday first
    t.hours += d.avgResponseHours * d.samples;
    t.samples += d.samples;
  }
  return totals.flatMap((t, i) => (t.samples ? [{ label: WEEKDAYS[i], value: round1(t.hours / t.samples) }] : []));
}

function MentorResponseReport({ range, onRangeChange }: ReportProps) {
  const summary = useMentorSummary(range);
  const series = useMentorSeries(range);
  const mentors = useMentorRows(range);

  return (
    <div className="flex flex-col gap-7">
      <ReportHeader title="Mentor Response Rate Report" tab="mentor-response" range={range} onRangeChange={onRangeChange} />

      <QueryState query={summary} errorTitle="Couldn't load the mentor summary" loading={<LoadingState variant="block" />}>
        {(s) => (
          <TileGrid>
            <MetricTile tone="blue" icon={<Clock {...tileIcon} />} label="Avg Response Time" value={hrs(s.avgResponseHours)} caption="Across all mentors" />
            <MetricTile
              tone="green"
              icon={<CircleCheckBig {...tileIcon} />}
              label="Avg Response Rate"
              value={pct(s.responseRate)}
              caption={`${count(s.answered)} of ${count(s.total)} queries`}
            />
            <MetricTile tone="orange" icon={<CircleAlert {...tileIcon} />} label="Pending Queries" value={count(s.pending)} caption="Awaiting response" />
            <MetricTile tone="purple" icon={<Users {...tileIcon} />} label="Total Queries" value={count(s.total)} caption={rangeLabel(range)} />
          </TileGrid>
        )}
      </QueryState>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Response Rate by Mentor">
          <QueryState
            query={mentors}
            errorTitle="Couldn't load response rates"
            loading={<LoadingState variant="block" />}
            isEmpty={(rows) => rows.every((m) => m.responseRate == null)}
            empty={<EmptyState title="No mentor queries" description={`No queries in ${rangeLabel(range).toLowerCase()}.`} />}
          >
            {(rows) => (
              <BarChartView
                data={rows.flatMap((m) => (m.responseRate == null ? [] : [{ label: m.mentor, value: m.responseRate }]))}
                color="#3b82f6"
                yLabel="Response Rate (%)"
                yTicks={PERCENT_TICKS}
                format={(v) => `${v}%`}
              />
            )}
          </QueryState>
        </ChartCard>
        <ChartCard title="Average Response Time by Day">
          <QueryState
            query={series}
            errorTitle="Couldn't load response times"
            loading={<LoadingState variant="block" />}
            isEmpty={(days) => byWeekday(days).length === 0}
            empty={<EmptyState title="No replies yet" description={`No mentor replied to a query in ${rangeLabel(range).toLowerCase()}.`} />}
          >
            {(days) => {
              const data = byWeekday(days);
              return (
                <LineChartView
                  data={data}
                  color="#3b82f6"
                  yLabel="Avg Response Time (hrs)"
                  yTicks={niceTicks(Math.max(...data.map((x) => x.value)))}
                  format={(v) => hrs(v)}
                />
              );
            }}
          </QueryState>
        </ChartCard>
      </div>

      <QueryState
        query={mentors}
        errorTitle="Couldn't load mentors"
        isEmpty={(rows) => rows.length === 0}
        empty={<EmptyState title="No mentors to show" description={`No mentor had queries in ${rangeLabel(range).toLowerCase()}.`} />}
      >
        {(rows) => <DataTable caption="Response rate by mentor" columns={mentorColumns} rows={rows} rowKey={(m) => m.id} />}
      </QueryState>
    </div>
  );
}

// ---- Page -------------------------------------------------------------------------

function OverviewCards() {
  const overview = useOverview();
  return (
    <QueryState query={overview} errorTitle="Couldn't load the overview" loading={<LoadingState variant="block" />}>
      {(o) => (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            tone="default"
            label="Total Revenue (YTD)"
            value={formatMoney(o.revenueYtd)}
            valueClassName="text-gray-900"
            icon={<DollarSign className="text-green-500" strokeWidth={2.67} />}
            footnote={o.revenueYtdChange == null ? "Year to date" : `${signedPct(o.revenueYtdChange)} from last year`}
            footnoteClassName={changeClass(o.revenueYtdChange, "text-green-600")}
          />
          <StatCard
            tone="default"
            label="Total Revenue (MTD)"
            value={formatMoney(o.revenueMtd)}
            valueClassName="text-gray-900"
            icon={<DollarSign className="text-yellow-400" strokeWidth={2.67} />}
            footnote={o.revenueMtdChange == null ? "Month to date" : `${signedPct(o.revenueMtdChange)} from last month`}
            footnoteClassName={changeClass(o.revenueMtdChange, "text-[#deb315]")}
          />
          <StatCard
            tone="default"
            label="Platform Growth"
            value={o.enrollmentGrowth == null ? "—" : signedPct(o.enrollmentGrowth)}
            valueClassName="text-gray-900"
            icon={<TrendingUp className="text-blue-500" strokeWidth={2.67} />}
            footnote={o.enrollmentLabel}
          />
          <StatCard
            tone="default"
            label="Completion Rate"
            value={pct(o.completionRate)}
            valueClassName="text-gray-900"
            icon={<Users className="text-purple-500" strokeWidth={2.67} />}
            footnote={o.completionRateChange == null ? "Program completions" : `${signedPct(o.completionRateChange)} from last month`}
            footnoteClassName={changeClass(o.completionRateChange, "text-purple-600")}
          />
        </div>
      )}
    </QueryState>
  );
}

export function ReportsView() {
  const [tab, setTab] = useState<TabId>("financial");
  const [range, setRange] = useState<RangeId>("this_month");

  return (
    <div className="flex flex-col gap-8">
      <OverviewCards />

      <Card className="overflow-hidden">
        <Tabs idBase={ID} label="Reports" tabs={tabs} value={tab} onChange={setTab} />
        <TabPanel idBase={ID} id={tab} className="p-4 sm:p-6">
          {tab === "financial" && <FinancialReport range={range} onRangeChange={setRange} />}
          {tab === "students" && <StudentSuccessReport range={range} onRangeChange={setRange} />}
          {tab === "mentors" && <MentorResponseReport range={range} onRangeChange={setRange} />}
        </TabPanel>
      </Card>
    </div>
  );
}
