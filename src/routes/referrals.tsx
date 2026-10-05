import { Link, createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  ArrowLeft, Award, Bell, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Copy, DollarSign, Download, Eye,
  GraduationCap, Grid2X2, Link2, LogOut, Network, RefreshCcw, Search, TrendingUp, UserRoundCog, Users, WalletCards,
} from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import adminAvatar from "@/assets/admin-avatar.jpg";
import logoAsset from "@/assets/logo.svg.asset.json";
import logoMarkAsset from "@/assets/logo-mark.png.asset.json";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export const Route = createFileRoute("/referrals")({
  head: () => ({
    meta: [
      { title: "Referral & Commission Engine — Talent Cona" },
      { name: "description", content: "Manage viral growth, referral earnings, withdrawals, and commission settings." },
      { property: "og:title", content: "Referral & Commission Engine — Talent Cona" },
      { property: "og:description", content: "Manage viral growth, referral earnings, withdrawals, and commission settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReferralsPage,
});

const navItems = [
  { label: "Dashboard", icon: Grid2X2 },
  { label: "Admin Management", icon: UserRoundCog, to: "/" as const },
  { label: "Manage Programs", icon: GraduationCap, to: "/manage-programs" as const },
  { label: "Financial Ops", icon: WalletCards, to: "/financial-ops" as const },
  { label: "Referrals", icon: Network, to: "/referrals" as const },
];

type Tab = "overview" | "ledger" | "queue" | "settings";

const growth = [
  { m: "Aug", a: 45, b: 38 }, { m: "Sep", a: 62, b: 54 }, { m: "Oct", a: 78, b: 68 }, { m: "Nov", a: 95, b: 82 },
  { m: "Dec", a: 124, b: 106 }, { m: "Jan", a: 158, b: 138 }, { m: "Feb", a: 192, b: 165 },
];

type Referrer = { rank: number; name: string; type: "Student" | "Mentor"; referrals: number; paid: number; earnings: string; email: string; code: string };
const referrers: Referrer[] = [
  { rank: 1, name: "Sarah Johnson", type: "Student", referrals: 24, paid: 22, earnings: "₦330,000", email: "sarah.j@email.com", code: "SARAH2026" },
  { rank: 2, name: "Dr. James Wilson", type: "Mentor", referrals: 18, paid: 18, earnings: "₦270,000", email: "james.w@email.com", code: "JAMES2026" },
  { rank: 3, name: "Michael Chen", type: "Student", referrals: 16, paid: 14, earnings: "₦210,000", email: "michael.c@email.com", code: "MICHAEL2026" },
  { rank: 4, name: "Emily Rodriguez", type: "Student", referrals: 12, paid: 11, earnings: "₦165,000", email: "emily.r@email.com", code: "EMILY2026" },
  { rank: 5, name: "David Kim", type: "Mentor", referrals: 10, paid: 10, earnings: "₦150,000", email: "david.k@email.com", code: "DAVID2026" },
];
const rankColors = ["bg-finance-orange/90", "bg-muted-foreground/60", "bg-finance-expense", "bg-brand", "bg-brand"];

const history = [
  ["Alice Smith", "STU-5678", "Web Development", "₦100,000", "₦15,000", "Paid", "2024-02-10"],
  ["Bob Brown", "STU-8765", "Data Science", "₦120,000", "₦18,000", "Pending", "2024-02-15"],
  ["Charlie Davis", "STU-9876", "UX Design", "₦95,000", "₦14,250", "Paid", "2024-01-28"],
  ["Diana Prince", "STU-3456", "Mobile Dev", "₦110,000", "₦16,500", "Pending", "2024-03-01"],
  ["Ethan Hunt", "STU-7890", "Web Development", "₦100,000", "₦15,000", "Paid", "2024-02-20"],
];
const perf = [{ m: "Jan", v: 3 }, { m: "Feb", v: 12 }, { m: "Mar", v: 9 }];

type Withdrawal = { name: string; userId: string; amount: number; referrals: number; requested: string; account: string; bank: string; accountNumber: string };
const initialWithdrawals: Withdrawal[] = [
  { name: "Sarah Johnson", userId: "STU-1234", amount: 150000, referrals: 10, requested: "2026-02-16 10:30", account: "****5678", bank: "First Bank of Nigeria", accountNumber: "1234567890" },
  { name: "Michael Chen", userId: "STU-5678", amount: 85000, referrals: 6, requested: "2026-02-15 14:20", account: "****4321", bank: "Access Bank", accountNumber: "0987654321" },
];

type LedgerEntry = { referrer: string; referrerId: string; referee: string; refereeId: string; code: string; program: string; amount: number; commission: number; status: "Paid" | "Processing" | "Pending" | "No Commission"; date: string };
const ledgerEntries: LedgerEntry[] = [
  { referrer: "John Doe", referrerId: "STU-1234", referee: "Alice Smith", refereeId: "STU-5678", code: "JOHN2026", program: "Frontend Engineering", amount: 100000, commission: 15000, status: "Paid", date: "2026-02-10" },
  { referrer: "Jane Mentor", referrerId: "MNT-4321", referee: "Bob Brown", refereeId: "STU-8765", code: "JANE15", program: "Data Science", amount: 120000, commission: 20000, status: "Pending", date: "2026-02-15" },
  { referrer: "Sam Lee", referrerId: "STU-9999", referee: "Charlie Verified", refereeId: "STU-1111", code: "SAMREF", program: "UI/UX Design", amount: 95000, commission: 0, status: "No Commission", date: "2026-02-01" },
];
const ledgerStatuses: LedgerEntry["status"][] = ["Paid", "Processing", "Pending", "No Commission"];
const ledgerPrograms = ["Frontend Engineering", "Data Science", "UI/UX Design"];
const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;

function ReferralsPage() {
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");
  const [selected, setSelected] = useState<Referrer | null>(null);
  const [queue, setQueue] = useState(initialWithdrawals);

  return (
    <div className="min-h-screen bg-app-canvas text-foreground">
      <header className="fixed inset-x-0 top-0 z-40 flex h-[76px] items-center border-b border-border bg-background px-5 sm:px-10">
        <div className={collapsed ? "w-14" : "w-[210px]"}>
          <img src={collapsed ? logoMarkAsset.url : logoAsset.url} alt="Talent Cona" className={collapsed ? "size-9 rounded-md object-contain" : "h-12 w-auto object-contain"} />
        </div>
        <div className="ml-auto flex items-center gap-5">
          <Button size="icon" variant="ghost" className="relative rounded-full" aria-label="Notifications" onClick={() => toast.success("You’re all caught up")}><Bell className="size-5" /><span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-notification" /></Button>
          <img src={adminAvatar} alt="Administrator profile" width={816} height={816} className="size-8 rounded-full border-2 border-border object-cover" />
        </div>
      </header>

      <aside className={`fixed bottom-0 left-0 top-[76px] z-30 flex flex-col border-r border-border bg-background transition-[width] duration-200 ${collapsed ? "w-[76px]" : "w-[224px]"}`}>
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-7">
          {navItems.map((item) => item.to ? (
            <Button key={item.label} asChild variant="ghost" className={`h-11 w-full justify-start gap-4 px-3 text-[13px] shadow-none ${item.to === "/referrals" ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" : "text-nav-foreground hover:bg-muted"}`}>
              <Link to={item.to} title={collapsed ? item.label : undefined}><item.icon className="size-[19px] shrink-0" strokeWidth={1.8} />{!collapsed && <span>{item.label}</span>}</Link>
            </Button>
          ) : (
            <Button key={item.label} variant="ghost" className="h-11 w-full justify-start gap-4 px-3 text-[13px] text-nav-foreground shadow-none hover:bg-muted" title={collapsed ? item.label : undefined} onClick={() => toast.success(`${item.label} selected`)}><item.icon className="size-[19px] shrink-0" strokeWidth={1.8} />{!collapsed && <span>{item.label}</span>}</Button>
          ))}
        </nav>
        <div className="p-4 pb-7"><Button variant="destructive" className="h-12 w-full justify-start gap-4 px-4 shadow-none" onClick={() => toast.success("Logged out successfully")}><LogOut className="size-[18px]" />{!collapsed && <span>Logout</span>}</Button></div>
        <Button size="icon" className="absolute -right-[15px] top-[184px] size-[31px] rounded-full border-2 border-background shadow-none" onClick={() => setCollapsed((v) => !v)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>{collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}</Button>
      </aside>

      <main className={`min-h-screen pt-[76px] transition-[padding] duration-200 ${collapsed ? "pl-[76px]" : "pl-[224px]"}`}>
        <div className="mx-auto max-w-[1280px] px-6 py-7 lg:px-10">
          {selected ? <ReferrerDetail referrer={selected} onBack={() => setSelected(null)} /> : (
            <>
              <div className="mb-5"><h1 className="text-[27px] font-bold leading-tight text-heading">Referral &amp; Commission Engine</h1><p className="mt-1 text-[13px]">Manage viral growth and track referral earnings</p></div>
              <div className="mb-6 flex gap-6 overflow-x-auto border-b border-border" role="tablist">
                {([["overview", "Overview Dashboard"], ["ledger", "Referral Ledger"], ["queue", "Withdrawal Queue"], ["settings", "Commission Settings"]] as const).map(([id, label]) => (
                  <Button key={id} variant="ghost" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`relative h-11 shrink-0 gap-2 rounded-none px-1 text-[13px] shadow-none hover:bg-transparent ${tab === id ? "font-semibold text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary" : "font-medium text-heading"}`}>
                    {label}{id === "queue" && <span className="text-[10px] text-muted-foreground">{queue.length}</span>}
                  </Button>
                ))}
              </div>
              {tab === "overview" && <Overview onView={setSelected} />}
              {tab === "ledger" && <Ledger />}
               {tab === "queue" && <Queue rows={queue} onDone={(name) => { setQueue((q) => q.filter((r) => r.name !== name)); toast.success(`Withdrawal for ${name} marked as processed`); }} />}
              {tab === "settings" && <Settings />}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function Stat({ label, value, note, icon, noteClass = "text-muted-foreground" }: { label: string; value: string; note: string; icon: ReactNode; noteClass?: string }) {
  return <article className="relative rounded-lg border border-border bg-card p-4 shadow-card"><p className="text-[11px] text-muted-foreground">{label}</p><p className="mt-1 text-[22px] font-extrabold text-heading">{value}</p><p className={`mt-2 text-[10px] ${noteClass}`}>{note}</p><span className="absolute right-4 top-4">{icon}</span></article>;
}

function Card({ title, action, children, className = "" }: { title: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`overflow-hidden rounded-lg border border-border bg-card shadow-card ${className}`}><div className="flex items-center justify-between border-b border-border px-5 py-4"><h2 className="text-[14px] font-bold text-heading">{title}</h2>{action}</div>{children}</section>;
}

function Overview({ onView }: { onView: (r: Referrer) => void }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Viral Coefficient" value="1.8" note="Avg new users per referrer" icon={<TrendingUp className="size-5 text-finance-positive" />} />
        <Stat label="Conversion Value" value="₦12.4M" note="Revenue from referrals" icon={<DollarSign className="size-5 text-finance-blue" />} />
        <Stat label="Pending Payouts" value="₦2.3M" note="Awaiting lock-in period" icon={<Clock3 className="size-5 text-finance-orange" />} />
        <Stat label="Active Referrers" value="342" note="Users with referrals" icon={<Users className="size-5 text-finance-purple" />} />
      </div>
      <Card title="Viral Growth Trend">
        <div className="h-[260px] p-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={growth} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="m" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
              <YAxis domain={[0, 200]} ticks={[0, 50, 100, 150, 200]} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 6 }} />
              <Line dataKey="a" name="Signups" type="monotone" stroke="var(--finance-blue)" strokeWidth={2} dot={{ r: 3, fill: "var(--background)" }} isAnimationActive={false} />
              <Line dataKey="b" name="Conversions" type="monotone" stroke="var(--finance-positive)" strokeWidth={2} dot={{ r: 3, fill: "var(--background)" }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card title="Top Referrers Leaderboard" action={<Button variant="ghost" size="sm" className="text-primary" onClick={() => toast.success("Leaderboard exported")}><Download /> Export</Button>}>
        <div className="space-y-2 p-4">
          {referrers.map((r, i) => (
            <div key={r.name} className="flex items-center gap-4 rounded-md bg-table-head px-4 py-3">
              <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold text-primary-foreground ${rankColors[i]}`}>{r.rank}</span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-[13px] font-bold text-heading">{r.name}<TypePill type={r.type} /></p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{r.referrals} referrals · <span className="text-finance-positive">{r.paid} paid</span></p>
              </div>
              <div className="text-right"><p className="text-[14px] font-extrabold text-heading">{r.earnings}</p><p className="text-[10px] text-muted-foreground">Total Earnings</p></div>
              <Button variant="ghost" size="sm" className="text-primary" onClick={() => onView(r)}><Eye /> View</Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function TypePill({ type }: { type: string }) {
  return <span className={`rounded-full px-2 py-0.5 text-[9px] font-medium ${type === "Mentor" ? "bg-role text-role-foreground" : "bg-finance-info text-finance-blue"}`}>{type}</span>;
}

function Badge({ status }: { status: string }) {
  const paid = status === "Paid" || status === "Completed";
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${paid ? "bg-finance-positive-soft text-finance-positive" : "bg-pending text-pending-foreground"}`}>{paid ? <CheckCircle2 className="size-3" /> : <Clock3 className="size-3" />}{status}</span>;
}

function HistoryTable({ withReferrer = false }: { withReferrer?: boolean }) {
  const cols = [...(withReferrer ? ["REFERRER"] : []), "REFEREE", "PROGRAM", "AMOUNT PAID", "COMMISSION", "STATUS", "DATE"];
  return (
    <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left">
      <thead className="bg-table-head"><tr>{cols.map((c) => <th key={c} className="px-5 py-3 text-[9px] font-semibold text-table-label">{c}</th>)}</tr></thead>
      <tbody>{history.map((h, i) => (
        <tr key={h[1]} className="border-t border-border text-[11px]">
          {withReferrer && <td className="px-5 py-4 font-medium">{referrers[i]?.name}</td>}
          <td className="px-5 py-4"><p className="font-bold text-heading">{h[0]}</p><p className="text-[9px] text-muted-foreground">{h[1]}</p></td>
          <td className="px-5 py-4">{h[2]}</td><td className="px-5 py-4 font-semibold">{h[3]}</td>
          <td className="px-5 py-4 font-semibold text-finance-positive">{h[4]}</td><td className="px-5 py-4"><Badge status={h[5]!} /></td><td className="px-5 py-4">{h[6]}</td>
        </tr>
      ))}</tbody>
    </table></div>
  );
}

function Ledger() {
  const [search, setSearch] = useState("");
  const [programs, setPrograms] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);
  const filtered = ledgerEntries.filter((row) => {
    const query = search.trim().toLowerCase();
    return (!query || [row.referrer, row.referrerId, row.referee, row.refereeId, row.code, row.program].some((field) => field.toLowerCase().includes(query)))
      && (programs.length === 0 || programs.includes(row.program)) && (statuses.length === 0 || statuses.includes(row.status));
  });
  const exportCsv = () => {
    const columns = ["Referrer", "Referrer ID", "Referee", "Referee ID", "Code", "Program", "Amount Paid", "Commission", "Status", "Date"];
    const lines = [columns, ...filtered.map((r) => [r.referrer, r.referrerId, r.referee, r.refereeId, r.code, r.program, String(r.amount), String(r.commission), r.status, r.date])];
    const csv = lines.map((line) => line.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "referral-ledger.csv"; link.click(); URL.revokeObjectURL(url);
  };
  const toggle = (value: string, values: string[], setValues: (next: string[]) => void) => setValues(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);
  return <section className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
    <div className="flex flex-wrap items-center gap-3 border-b border-border p-4 sm:px-5">
      <div className="relative min-w-[210px] flex-1"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Search referrals" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, code, or program..." className="h-10 pl-9" /></div>
      <div className="flex flex-wrap gap-2">
        <Popover><PopoverTrigger asChild><Button variant="outline" className="min-w-36 justify-between font-normal">{programs.length ? `${programs.length} Program${programs.length > 1 ? "s" : ""}` : "All Programs"}<ChevronRight className="size-4 rotate-90" /></Button></PopoverTrigger><PopoverContent align="start" className="w-56 space-y-3 p-3"><p className="text-xs font-semibold">All Programs</p>{ledgerPrograms.map((p) => <div key={p} className="flex items-center gap-2"><Checkbox id={`program-${p}`} checked={programs.includes(p)} onCheckedChange={() => toggle(p, programs, setPrograms)} /><Label htmlFor={`program-${p}`} className="cursor-pointer text-xs">{p}</Label></div>)}</PopoverContent></Popover>
        <Popover><PopoverTrigger asChild><Button variant="outline" className="min-w-32 justify-between font-normal">{statuses.length ? `${statuses.length} Status${statuses.length > 1 ? "es" : ""}` : "All Statuses"}<ChevronRight className="size-4 rotate-90" /></Button></PopoverTrigger><PopoverContent align="start" className="w-44 space-y-3 p-3"><p className="text-xs font-semibold">All Statuses</p>{ledgerStatuses.map((s) => <div key={s} className="flex items-center gap-2"><Checkbox id={`status-${s}`} checked={statuses.includes(s)} onCheckedChange={() => toggle(s, statuses, setStatuses)} /><Label htmlFor={`status-${s}`} className="cursor-pointer text-xs">{s}</Label></div>)}</PopoverContent></Popover>
        <Button variant="secondary" onClick={exportCsv}><Download className="size-4" />Export CSV</Button>
      </div>
    </div>
    <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left"><thead className="bg-table-head"><tr>{["REFERRER", "REFEREE", "CODE", "PROGRAM", "AMOUNT PAID", "COMMISSION", "STATUS", "DATE"].map((head) => <th key={head} className="px-4 py-4 text-[10px] font-semibold text-table-label">{head}</th>)}</tr></thead><tbody>
      {filtered.map((row) => <tr key={row.code} className="border-t border-border text-xs">
        <td className="px-4 py-5"><p className="font-bold text-heading">{row.referrer}</p><p className="text-[10px] text-muted-foreground">{row.referrerId}</p></td>
        <td className="px-4 py-5"><p className="font-bold text-heading">{row.referee}</p><p className="text-[10px] text-muted-foreground">{row.refereeId}</p></td>
        <td className="px-4 py-5"><div className="flex items-center gap-1"><span className="rounded bg-table-head px-2 py-1 text-[11px]">{row.code}</span><Button variant="ghost" size="icon" className="size-7" aria-label={`Copy ${row.code}`} onClick={() => { navigator.clipboard?.writeText(row.code); toast.success("Referral code copied"); }}><Copy className="size-3.5" /></Button></div></td>
        <td className="px-4 py-5 font-medium text-heading">{row.program}</td><td className="px-4 py-5 font-semibold text-heading">{naira(row.amount)}</td><td className="px-4 py-5 font-bold text-finance-positive">{naira(row.commission)}</td>
        <td className="px-4 py-5"><span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium ${row.status === "Paid" ? "bg-finance-positive-soft text-finance-positive" : row.status === "Pending" ? "bg-pending text-pending-foreground" : "bg-muted text-muted-foreground"}`}>{row.status === "Paid" ? <CheckCircle2 className="size-3" /> : <Clock3 className="size-3" />}{row.status}</span></td><td className="px-4 py-5 text-muted-foreground">{row.date}</td>
      </tr>)}
      {!filtered.length && <tr><td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">No referrals match your filters.</td></tr>}
    </tbody></table></div>
  </section>;
}

const extra: Record<string, { email: string; phone: string; age: string; prev: number }> = {
  "STU-1234": { email: "sarah.j@email.com", phone: "+1 (555) 123-4567", age: "42 days", prev: 2 },
  "STU-5678": { email: "michael.c@email.com", phone: "+1 (555) 987-6543", age: "35 days", prev: 1 },
};

function DetailField({ label, value }: { label: string; value: ReactNode }) {
  return <div><p className="text-[11px] text-muted-foreground">{label}</p><p className="text-xs font-semibold text-heading">{value}</p></div>;
}

function Queue({ rows, onDone }: { rows: Withdrawal[]; onDone: (name: string) => void }) {
  const [confirming, setConfirming] = useState<Withdrawal | null>(null);
  const [details, setDetails] = useState<Withdrawal | null>(null);
  const confirmDialog = <Dialog open={!!confirming} onOpenChange={(open) => { if (!open) setConfirming(null); }}><DialogContent className="max-w-md"><DialogHeader><DialogTitle className="text-base text-heading">Confirm Approval</DialogTitle></DialogHeader>{confirming && <><DialogDescription className="text-xs text-foreground">You are about to approve and process a withdrawal of <strong>{naira(confirming.amount)}</strong> to:</DialogDescription><div className="rounded-md bg-table-head p-4 text-xs"><p className="text-muted-foreground">Bank Account</p><p className="font-semibold text-heading">{confirming.bank}</p><p>{confirming.accountNumber}</p><p>{confirming.name}</p></div><div className="grid grid-cols-2 gap-2"><Button variant="outline" onClick={() => setConfirming(null)}>Cancel</Button><Button className="bg-finance-positive text-primary-foreground hover:bg-finance-positive/90" onClick={() => { onDone(confirming.name); setConfirming(null); setDetails(null); }}>Confirm &amp; Process</Button></div></>}</DialogContent></Dialog>;
  if (details) {
    const x = extra[details.userId];
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between"><button onClick={() => setDetails(null)} className="flex items-center gap-1 text-xs font-semibold text-heading"><ArrowLeft className="size-3.5" />Back</button><span className="rounded-full bg-pending/20 px-3 py-1 text-[11px] font-semibold text-heading">Pending</span></div>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-3 rounded-md border border-border bg-card p-5 shadow-card"><div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-finance-blue text-xs font-bold text-primary-foreground">{details.name.split(" ").map((n) => n[0]).join("")}</span><div><p className="text-sm font-bold text-heading">{details.name}</p><p className="text-[11px] text-muted-foreground">{details.userId}</p></div></div><DetailField label="Email" value={x?.email} /><DetailField label="Phone" value={x?.phone} /><DetailField label="Account Age" value={x?.age} /><DetailField label="Previous Withdrawals" value={x?.prev} /></div>
          <div className="space-y-3 rounded-md border border-border bg-card p-5 shadow-card"><p className="flex items-center gap-2 text-sm font-bold text-heading"><DollarSign className="size-4 text-finance-positive" />Withdrawal Details</p><div><p className="text-[11px] text-muted-foreground">Amount Requested</p><p className="text-xl font-bold text-heading">{naira(details.amount)}</p></div><DetailField label="Requested On" value={details.requested} /><DetailField label="Successful Referrals" value={`${details.referrals} conversions`} /></div>
          <div className="space-y-3 rounded-md border border-border bg-card p-5 shadow-card"><p className="flex items-center gap-2 text-sm font-bold text-heading"><WalletCards className="size-4 text-brand" />Bank Account</p><DetailField label="Bank Name" value={details.bank} /><DetailField label="Account Number" value={details.accountNumber} /><DetailField label="Account Name" value={details.name} /></div>
        </div>
        <Button className="w-full bg-finance-positive text-primary-foreground hover:bg-finance-positive/90" onClick={() => setConfirming(details)}><CheckCircle2 className="size-4" />Approve &amp; Process Withdrawal</Button>
        {confirmDialog}
      </div>
    );
  }
  return (
    <div className="space-y-4">
        {rows.length === 0 && <p className="rounded-lg border border-border bg-card py-10 text-center text-sm text-muted-foreground">No pending withdrawal requests</p>}
        {rows.map((r) => (
          <article key={r.userId} className="overflow-hidden rounded-md border border-border bg-card shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4"><div className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-finance-blue text-xs font-bold text-primary-foreground">{r.name.split(" ").map((n) => n[0]).join("")}</span><div><p className="text-sm font-bold text-heading">{r.name}</p><p className="text-xs text-muted-foreground">User ID: {r.userId}</p></div></div><div className="text-right"><p className="text-xl font-bold text-heading">{naira(r.amount)}</p><p className="text-xs text-muted-foreground">{r.referrals} successful referrals</p></div></div>
            <div className="grid gap-3 px-5 pt-4 sm:grid-cols-2"><div className="rounded-md bg-table-head px-4 py-3"><p className="text-[11px] text-muted-foreground">Requested</p><p className="text-xs font-semibold text-heading">{r.requested}</p></div><div className="rounded-md bg-table-head px-4 py-3"><p className="text-[11px] text-muted-foreground">Bank Account</p><p className="text-xs font-semibold text-heading">{r.account}</p></div></div>
            <div className="flex flex-wrap justify-end gap-2 px-5 py-4"><Button className="bg-finance-positive text-primary-foreground hover:bg-finance-positive/90" onClick={() => setConfirming(r)}><CheckCircle2 className="size-4" />Approve &amp; Process</Button><Button variant="outline" onClick={() => setDetails(r)}>View Details</Button></div>
          </article>
        ))}
      {confirmDialog}
    </div>
  );
}

function Settings() {
  const [rate, setRate] = useState("15");
  const n = Number(rate) || 0;
  return (
    <Card title="Global Reward Configuration">
      <form className="grid gap-2 p-5" onSubmit={(e) => { e.preventDefault(); if (!rate || n < 0 || n > 100) { toast.error("Enter a rate between 0 and 100."); return; } toast.success(`Global reward rate set to ${n}%`); }}>
        <Label htmlFor="rate" className="text-[11px]">Global Reward Rate (%)</Label>
        <Input id="rate" type="number" min={0} max={100} value={rate} onChange={(e) => setRate(e.target.value)} />
        <p className="text-[10px] text-muted-foreground">Example: If a referred student pays ₦100,000 and rate is {n}%, referrer earns {naira((100000 * n) / 100)}</p>
        <Button type="submit" className="mt-3 w-full bg-brand text-primary-foreground hover:bg-brand/90">Save Settings</Button>
      </form>
    </Card>
  );
}

function ReferrerDetail({ referrer, onBack }: { referrer: Referrer; onBack: () => void }) {
  const [code, setCode] = useState(referrer.code);
  const initials = referrer.name.replace("Dr. ", "").split(" ").map((p) => p[0]).join("").slice(0, 2);
  const link = `https://angt.hub/join/${code.toLowerCase()}`;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft /> Back</Button>
        <Button size="sm" onClick={() => toast.success("Report exported")}><Download /> Export Report</Button>
      </div>
      <section className="rounded-lg bg-brand p-5 text-primary-foreground">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="grid size-12 place-items-center rounded-full bg-background text-lg font-bold text-heading">{initials}</span>
            <div><p className="text-[17px] font-bold">{referrer.name}</p><p className="text-[11px] opacity-90">{referrer.type} • Member since 1/15/2024</p><p className="text-[11px] opacity-80">{referrer.email}</p></div>
          </div>
          <div className="text-right"><p className="text-[10px] opacity-80">Total Earnings</p><p className="text-[26px] font-extrabold">{referrer.earnings}</p></div>
        </div>
        <div className="mt-4 rounded-md bg-background p-4 text-foreground">
          <div className="mb-2 flex items-center justify-between"><p className="text-[13px] font-bold text-heading">Unique Referral Code</p>
            <button className="inline-flex items-center gap-1 text-[11px] font-medium" onClick={() => { const c = `${referrer.name.replace("Dr. ", "").split(" ")[0]!.toUpperCase()}${Math.floor(1000 + Math.random() * 9000)}`; setCode(c); toast.success("Referral code reset"); }}><RefreshCcw className="size-3.5" /> Reset Code</button>
          </div>
          <div className="flex items-center gap-3"><Input readOnly value={code} className="h-9 font-semibold text-primary" />
            <button className="inline-flex items-center gap-1 text-[12px] font-medium text-primary" onClick={() => { navigator.clipboard?.writeText(code); toast.success("Referral code copied"); }}><Copy className="size-4" /> Copy</button>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground"><Link2 className="size-3.5" />{link}</p>
        </div>
      </section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Link Clicks" value="145" note="Total link visits" icon={<TrendingUp className="size-5 text-finance-blue" />} />
        <Stat label="Referrals" value={String(referrer.referrals)} note={`${referrer.paid} paid conversions`} icon={<Users className="size-5 text-finance-purple" />} />
        <Stat label="Conversion Rate" value="91.7%" note="Above platform avg" icon={<Award className="size-5 text-finance-positive" />} />
        <Stat label="Available Balance" value="₦198K" note="Ready for withdrawal" icon={<DollarSign className="size-5 text-finance-orange" />} />
      </div>
      <Card title="Referral Performance Over Time">
        <div className="h-[240px] p-4"><ResponsiveContainer width="100%" height="100%">
          <LineChart data={perf} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis dataKey="m" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
            <YAxis domain={[0, 12]} ticks={[0, 3, 6, 9, 12]} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
            <Tooltip contentStyle={{ fontSize: 11, borderRadius: 6 }} />
            <Line dataKey="v" name="Referrals" type="monotone" stroke="var(--finance-positive)" strokeWidth={2} dot={{ r: 3, fill: "var(--background)" }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer></div>
      </Card>
      <div className="grid gap-4 md:grid-cols-3">
        <article className="rounded-lg border border-border bg-card p-5 shadow-card"><div className="flex justify-between"><p className="text-[13px] font-bold text-heading">Available Balance</p><CheckCircle2 className="size-5 text-finance-positive" /></div><p className="mt-2 text-[24px] font-extrabold text-finance-positive">₦198,000</p><p className="text-[11px] text-muted-foreground">Ready for withdrawal</p><Button size="sm" className="mt-3 bg-finance-positive hover:bg-finance-positive/90" onClick={() => toast.success("Withdrawal processed")}>Process Withdrawal</Button></article>
        <article className="rounded-lg border border-border bg-card p-5 shadow-card"><div className="flex justify-between"><p className="text-[13px] font-bold text-heading">Pending Balance</p><Clock3 className="size-5 text-finance-orange" /></div><p className="mt-2 text-[24px] font-extrabold text-finance-orange">₦132,000</p><p className="text-[11px] text-muted-foreground">In lock-in period</p><p className="mt-3 text-[10px] text-muted-foreground">Avg. 19 days until release</p></article>
        <article className="rounded-lg border border-border bg-card p-5 shadow-card"><div className="flex justify-between"><p className="text-[13px] font-bold text-heading">Total Withdrawn</p><Download className="size-5 text-muted-foreground" /></div><p className="mt-2 text-[24px] font-extrabold text-heading">₦99,000</p><p className="text-[11px] text-muted-foreground">2 transactions</p></article>
      </div>
      <Card title="Referral History (5)"><HistoryTable /></Card>
      <Card title="Withdrawal History (2)">
        <div className="space-y-2 p-4">
          {[["₦45,000", "2024-02-28 14:30"], ["₦54,000", "2024-03-15 10:20"]].map(([amt, d]) => (
            <div key={d} className="flex items-center gap-3 rounded-md bg-table-head px-4 py-3">
              <span className="grid size-8 place-items-center rounded-full bg-finance-positive-soft"><Download className="size-4 text-finance-positive" /></span>
              <div className="flex-1"><p className="text-[13px] font-bold text-heading">{amt}</p><p className="text-[10px] text-muted-foreground">****5678 · {d}</p></div>
              <Badge status="Completed" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
