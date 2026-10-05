import { Link, createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CreditCard,
  DollarSign,
  GraduationCap,
  Grid2X2,
  Info,
  LogOut,
  Network,
  UserRoundCog,
  WalletCards,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import adminAvatar from "@/assets/admin-avatar.jpg";
import logoAsset from "@/assets/logo.svg.asset.json";
import logoMarkAsset from "@/assets/logo-mark.png.asset.json";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/financial-ops")({
  head: () => ({
    meta: [
      { title: "Financial Operations — Talent Cona" },
      { name: "description", content: "Manage Talent Cona transactions, wallets, withdrawals, and loan repayments." },
      { property: "og:title", content: "Financial Operations — Talent Cona" },
      { property: "og:description", content: "Manage Talent Cona transactions, wallets, withdrawals, and loan repayments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FinancialOperationsPage,
});

type FinanceTab = "ledger" | "wallets" | "withdrawals" | "loans";

const navItems = [
  { label: "Dashboard", icon: Grid2X2 },
  { label: "Admin Management", icon: UserRoundCog, to: "/" as const },
  { label: "Manage Programs", icon: GraduationCap, to: "/manage-programs" as const },
  { label: "Financial Ops", icon: WalletCards, to: "/financial-ops" as const },
  { label: "Referrals", icon: Network, to: "/referrals" as const },
];

const metrics = [
  { label: "Total Revenue (MTD)", value: "$76,240", note: "+18% from last month", icon: DollarSign, iconClass: "text-finance-positive", noteClass: "text-finance-positive" },
  { label: "Total Revenue (YTD)", value: "$342,800", note: "+24% from last year", icon: DollarSign, iconClass: "text-primary", noteClass: "text-primary" },
  { label: "Available Funds", value: "$48,500", note: "Operational wallet", icon: DollarSign, iconClass: "text-finance-blue", noteClass: "text-muted-foreground" },
  { label: "Restricted Funds", value: "$23,800", note: "Fundraising & loans", icon: CreditCard, iconClass: "text-finance-orange", noteClass: "text-muted-foreground" },
  { label: "Pending Payouts", value: "$1,245", note: "3 requests", icon: Clock3, iconClass: "text-finance-purple", noteClass: "text-muted-foreground" },
];

const chartData = [
  { month: "Jan", revenue: 41000, expenses: 28000 },
  { month: "Feb", revenue: 47500, expenses: 31000 },
  { month: "Mar", revenue: 54500, expenses: 34000 },
  { month: "Apr", revenue: 61000, expenses: 37000 },
  { month: "May", revenue: 68000, expenses: 41000 },
  { month: "Jun", revenue: 76000, expenses: 45000 },
];

const ledgerRows = [
  ["Payment", "Sarah Johnson", "$500", "Stripe", "2024-02-16", "Completed"],
  ["Mentor Payout", "Dr. James Wilson", "$350", "Bank Transfer", "2024-02-15", "Completed"],
  ["Fundraising", "Adebayo Ojo", "$150", "Platform", "2024-02-14", "Restricted"],
  ["Loan Disbursement", "Michael Chen", "$1200", "Restricted Wallet", "2024-02-13", "Completed"],
  ["Referral Reward", "Emily Rodriguez", "$25", "Paystack", "2024-02-12", "Pending"],
];

const withdrawalRows = [
  ["Sarah Johnson", "$500", "2024-02-16", "Completed"],
  ["Dr. James Wilson", "$350", "2024-02-15", "Completed"],
  ["Adebayo Ojo", "$150", "2024-02-14", "Restricted"],
  ["Michael Chen", "$1200", "2024-02-13", "Completed"],
  ["Emily Rodriguez", "$25", "2024-02-12", "Pending"],
];

const loanRows = [
  ["Michael Chen", "Full-Stack Development", "$1,200", "External Partner A", "2024-01-15", "Pending"],
  ["David Kim", "Data Science", "$950", "External Partner B", "2024-01-20", "Approved"],
  ["Lisa Chang", "UI/UX Design", "$1,100", "External Partner A", "2024-01-18", "Rejected"],
  ["Sarah Johnson", "Full-Stack Development", "$1,500", "External Partner C", "2024-02-01", "Approved"],
  ["James Wilson", "Mobile Development", "$1,300", "External Partner B", "2024-02-10", "Pending"],
];

function FinancialOperationsPage() {
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState<FinanceTab>("ledger");

  return (
    <div className="min-h-screen bg-app-canvas text-foreground">
      <header className="fixed inset-x-0 top-0 z-40 flex h-[76px] items-center border-b border-border bg-background px-5 sm:px-10">
        <div className={collapsed ? "w-14" : "w-[210px]"}>
          <img src={collapsed ? logoMarkAsset.url : logoAsset.url} alt="Talent Cona" className={collapsed ? "size-9 rounded-md object-contain" : "h-12 w-auto object-contain"} />
        </div>
        <div className="flex-1" />
        <div className="ml-auto flex items-center gap-5">
          <Button size="icon" variant="ghost" className="relative rounded-full" aria-label="Notifications" onClick={() => toast.success("You’re all caught up")}><Bell className="size-5" /><span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-notification" /></Button>
          <img src={adminAvatar} alt="Administrator profile" width={816} height={816} className="size-8 rounded-full border-2 border-border object-cover" />
        </div>
      </header>

      <aside className={`fixed bottom-0 left-0 top-[76px] z-30 flex flex-col border-r border-border bg-background transition-[width] duration-200 ${collapsed ? "w-[76px]" : "w-[224px]"}`}>
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-7">
          {navItems.map((item) => item.to ? (
            <Button key={item.label} asChild variant="ghost" className={`h-11 w-full justify-start gap-4 px-3 text-[13px] shadow-none ${item.to === "/financial-ops" ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" : "text-nav-foreground hover:bg-muted"}`}>
              <Link to={item.to} title={collapsed ? item.label : undefined}><item.icon className="size-[19px] shrink-0" strokeWidth={1.8} />{!collapsed && <span>{item.label}</span>}</Link>
            </Button>
          ) : (
            <Button key={item.label} variant="ghost" className="h-11 w-full justify-start gap-4 px-3 text-[13px] text-nav-foreground shadow-none hover:bg-muted" title={collapsed ? item.label : undefined} onClick={() => toast.success(`${item.label} selected`)}><item.icon className="size-[19px] shrink-0" strokeWidth={1.8} />{!collapsed && <span>{item.label}</span>}</Button>
          ))}
        </nav>
        <div className="p-4 pb-7"><Button variant="destructive" className="h-12 w-full justify-start gap-4 px-4 shadow-none" onClick={() => toast.success("Logged out successfully")}><LogOut className="size-[18px]" />{!collapsed && <span>Logout</span>}</Button></div>
        <Button size="icon" className="absolute -right-[15px] top-[184px] size-[31px] rounded-full border-2 border-background shadow-none" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>{collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}</Button>
      </aside>

      <main className={`min-h-screen pt-[76px] transition-[padding] duration-200 ${collapsed ? "pl-[76px]" : "pl-[224px]"}`}>
        <div className="mx-auto max-w-[1280px] px-6 py-7 lg:px-10">
          <div className="mb-6"><h1 className="text-[27px] font-bold leading-tight text-heading">Financial Operations</h1><p className="mt-1 text-[13px]">Manage transactions, wallets, and loan repayments</p></div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
          </div>

          <section className="mt-6 rounded-lg border border-border bg-card p-5 shadow-card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[14px] font-bold text-heading">Revenue vs Expenses</h2>
              <div className="flex items-center gap-4 text-[10px] text-muted-foreground"><span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full bg-finance-positive" />Revenue ($)</span><span className="inline-flex items-center gap-1.5"><i className="size-2 rounded-full bg-finance-expense" />Expenses</span></div>
            </div>
            <div className="h-[285px] w-full" aria-label="Revenue and expenses chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 12, right: 14, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={{ stroke: "var(--border)" }} />
                  <YAxis domain={[0, 80000]} ticks={[0, 20000, 40000, 60000, 80000]} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={45} />
                  <Tooltip contentStyle={{ border: "1px solid var(--border)", borderRadius: 6, fontSize: 11 }} formatter={(value) => [`$${Number(value).toLocaleString()}`, ""]} />
                  <Line type="monotone" dataKey="revenue" name="Revenue" stroke="var(--finance-positive)" strokeWidth={2} dot={{ r: 3, fill: "var(--background)", strokeWidth: 2 }} activeDot={{ r: 4 }} isAnimationActive={false} />
                  <Line type="monotone" dataKey="expenses" name="Expenses" stroke="var(--finance-expense)" strokeWidth={2} dot={{ r: 3, fill: "var(--background)", strokeWidth: 2 }} activeDot={{ r: 4 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="mt-6 overflow-hidden rounded-lg border border-border bg-card shadow-card">
            <div className="flex min-h-[54px] gap-4 overflow-x-auto border-b border-border px-5" role="tablist" aria-label="Financial operations views">
              <FinanceTabButton label="Transaction Ledger" active={tab === "ledger"} onClick={() => setTab("ledger")} />
              <FinanceTabButton label="Wallet Management" active={tab === "wallets"} onClick={() => setTab("wallets")} />
              <FinanceTabButton label="Withdrawal Requests" active={tab === "withdrawals"} onClick={() => setTab("withdrawals")} />
              <FinanceTabButton label="Loan Repayments" active={tab === "loans"} onClick={() => setTab("loans")} />
            </div>
            {tab === "ledger" && <DataTable columns={["TYPE", "USER", "AMOUNT", "METHOD", "DATE", "STATUS"]} rows={ledgerRows} />}
            {tab === "wallets" && <WalletManagement />}
            {tab === "withdrawals" && <WithdrawalTable />}
            {tab === "loans" && <LoanRepayments />}
          </section>
        </div>
      </main>
    </div>
  );
}

function MetricCard({ label, value, note, icon: Icon, iconClass, noteClass }: { label: string; value: string; note: string; icon: typeof DollarSign; iconClass: string; noteClass: string }) {
  return <article className="relative min-h-[104px] rounded-md border border-border bg-card p-4 shadow-card"><p className="text-[10px] text-muted-foreground">{label}</p><p className="mt-1 text-[21px] font-extrabold leading-none text-heading">{value}</p><p className={`mt-3 text-[9px] ${noteClass}`}>{note}</p><Icon className={`absolute right-3 top-7 size-7 ${iconClass}`} strokeWidth={2} /></article>;
}

function FinanceTabButton({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return <Button type="button" variant="ghost" role="tab" aria-selected={active} onClick={onClick} className={`relative h-[54px] shrink-0 rounded-none px-2 text-[12px] shadow-none hover:bg-transparent ${active ? "font-semibold text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary" : "text-muted-foreground"}`}>{label}</Button>;
}

function StatusBadge({ status }: { status: string }) {
  const style = status === "Completed" || status === "Repaid" || status === "Approved" ? "bg-finance-positive-soft text-finance-positive" : status === "Restricted" || status === "Active" ? "bg-finance-info text-finance-blue" : status === "Rejected" ? "bg-expired text-expired-foreground" : "bg-pending text-pending-foreground";
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[9px] font-semibold ${style}`}>{status}</span>;
}

function DataTable({ columns, rows }: { columns: string[]; rows: string[][] }) {
  return <div className="overflow-x-auto"><table className="w-full min-w-[760px] border-collapse"><thead><tr className="bg-table-head">{columns.map((column) => <th key={column} className="px-6 py-4 text-left text-[9px] font-semibold text-table-label">{column}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row[0]} className="border-t border-border">{row.map((cell, index) => <td key={`${row[0]}-${columns[index]}`} className={`px-6 py-4 text-[11px] ${index === 2 ? "font-bold text-heading" : "text-foreground"}`}>{index === row.length - 1 ? <StatusBadge status={cell} /> : cell}</td>)}</tr>)}</tbody></table></div>;
}

function WalletCard({ title, amount, amountClass, rows, notice }: { title: string; amount: string; amountClass: string; rows: [string, string][]; notice?: ReactNode }) {
  return <article className="rounded-md border border-border bg-background p-6"><h3 className="text-[14px] font-bold text-heading">{title}</h3><p className={`mt-3 text-[27px] font-extrabold ${amountClass}`}>{amount}</p><div className="mt-4 space-y-2">{rows.map(([label, value]) => <div key={label} className="flex items-center justify-between gap-4 text-[11px]"><span className="text-muted-foreground">{label}</span><strong className="text-heading">{value}</strong></div>)}</div>{notice}</article>;
}

function WalletManagement() {
  return <div className="grid gap-5 p-6 md:grid-cols-2"><WalletCard title="Available Wallet" amount="$48,500" amountClass="text-finance-positive" rows={[["Student Payments", "$38,200"], ["Other Revenue", "$1,900"]]} /><WalletCard title="Restricted Wallet" amount="$23,800" amountClass="text-finance-orange" rows={[["Fundraising Funds", "$12,400"], ["Referral Disbursements", "$11,400"]]} notice={<div className="mt-5 flex items-center gap-2 rounded-md bg-finance-warning px-3 py-2.5 text-[9px] text-finance-orange"><Info className="size-3.5 shrink-0" />These funds are earmarked for specific purposes</div>} /></div>;
}

function WithdrawalTable() {
  return <div className="overflow-x-auto"><table className="w-full min-w-[700px] border-collapse"><thead><tr className="bg-table-head">{["USER", "AMOUNT", "DATE", "STATUS", "ACTION"].map((column) => <th key={column} className="px-6 py-4 text-left text-[9px] font-semibold text-table-label">{column}</th>)}</tr></thead><tbody>{withdrawalRows.map(([user = "", amount = "", date = "", status = ""]) => <tr key={user} className="border-t border-border"><td className="px-6 py-4 text-[11px]">{user}</td><td className="px-6 py-4 text-[11px] font-bold text-heading">{amount}</td><td className="px-6 py-4 text-[11px]">{date}</td><td className="px-6 py-4"><StatusBadge status={status} /></td><td className="px-6 py-4"><Button variant="link" className="h-auto p-0 text-[11px] text-primary" onClick={() => toast.success(`Viewing ${user}’s withdrawal request`)}>View</Button></td></tr>)}</tbody></table></div>;
}

const loanFilters = [
  { label: "All Requests", count: 5 },
  { label: "Pending", count: 2 },
  { label: "Approved", count: 2 },
  { label: "Rejected", count: 1 },
  { label: "Repayment Tracking", count: 2 },
  { label: "Fully Paid", count: 2 },
] as const;

function LoanRepayments() {
  const [filter, setFilter] = useState<(typeof loanFilters)[number]["label"]>("All Requests");
  const visibleRows = filter === "All Requests" || filter === "Repayment Tracking" || filter === "Fully Paid"
    ? loanRows
    : loanRows.filter((row) => row[5] === filter);

  return <div><div className="m-5 rounded-md border border-finance-blue bg-finance-info px-4 py-3"><div className="flex gap-2.5"><Info className="mt-0.5 size-4 shrink-0 text-finance-blue" /><div><p className="text-[11px] font-semibold text-primary">Loan Monitoring Only</p><p className="mt-1 text-[9px] leading-relaxed text-finance-blue">Loans are managed by external partners. This dashboard provides oversight of loan requests, approval status, repayment tracking, and completion records.</p></div></div></div><div className="flex gap-2 overflow-x-auto border-b border-border px-5" role="tablist" aria-label="Loan request filters">{loanFilters.map((item) => <Button key={item.label} variant="ghost" role="tab" aria-selected={filter === item.label} onClick={() => setFilter(item.label)} className={`relative h-11 shrink-0 rounded-none px-2 text-[9px] shadow-none hover:bg-transparent ${filter === item.label ? "text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary" : "text-muted-foreground"}`}>{item.label} ({item.count})</Button>)}</div>{filter === "Pending" ? <div className="space-y-3 p-5">{visibleRows.map(([student = "", program = "", amount = "", provider = "", requestDate = "", statusValue = ""]) => <article key={student} className="rounded-md border border-pending bg-finance-warning px-6 py-5"><div className="flex items-start justify-between gap-4"><div><h3 className="text-[12px] font-bold text-heading">{student}</h3><p className="mt-1 text-[10px] text-muted-foreground">{program}</p></div><StatusBadge status={statusValue} /></div><div className="mt-5 grid gap-4 text-[9px] sm:grid-cols-3"><div><p className="text-muted-foreground">Loan Amount</p><p className="mt-1 text-[12px] font-bold text-heading">{amount}</p></div><div><p className="text-muted-foreground">Request Date</p><p className="mt-1 font-semibold text-heading">{requestDate}</p></div><div><p className="text-muted-foreground">Loan Provider</p><p className="mt-1 font-semibold text-heading">{provider}</p></div></div></article>)}</div> : <DataTable columns={["STUDENT", "PROGRAM", "AMOUNT", "PROVIDER", "REQUEST DATE", "STATUS"]} rows={visibleRows} />}</div>;
}