import { createFileRoute } from "@tanstack/react-router";
import { FormEvent, useMemo, useState } from "react";
import {
  Bell,
  BookOpenCheck,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  FileChartColumn,
  Grid2X2,
  Laptop,
  LogOut,
  Menu,
  Network,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  UserCog,
  Users,
  UsersRound,
  X,
} from "lucide-react";
import avatar from "@/assets/profile-avatar.jpg";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

type LaptopItem = {
  id: number;
  brand: string;
  model: string;
  specs: string[];
  amount: number;
  status: "Published" | "Pending";
  updated: string;
};

const initialLaptops: LaptopItem[] = [
  { id: 1, brand: "Dell", model: "XPS 13 Plus", specs: ["i7-1360P", "16GB", "512GB SSD"], amount: 500, status: "Published", updated: "2024-02-16" },
  { id: 2, brand: "Apple", model: "MacBook Air M2", specs: ["Apple M2", "16GB", "512GB SSD"], amount: 500, status: "Published", updated: "2024-02-16" },
  { id: 3, brand: "HP", model: "EliteBook 840 G9", specs: ["i7-1360P", "16GB", "512GB SSD"], amount: 500, status: "Pending", updated: "2024-02-16" },
];

const navItems = [
  ["Dashboard", Grid2X2], ["User Management", Users], ["Admin Management", UserCog],
  ["Admissions & Routing", BookOpenCheck], ["Manage Programs", BriefcaseBusiness],
  ["Talent Corner", Sparkles], ["Financial Ops", CircleDollarSign], ["Laptops", Laptop],
  ["Communities", UsersRound], ["Referrals", Network], ["Reports & Insights", FileChartColumn],
] as const;

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Laptops | Talent Cona" },
    { name: "description", content: "Manage Talent Cona laptop inventory, pricing, and publication status." },
    { property: "og:title", content: "Laptops | Talent Cona" },
    { property: "og:description", content: "Manage Talent Cona laptop inventory, pricing, and publication status." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: LaptopDashboard,
});

function BrandLogo({ compact = false }: { compact?: boolean }) {
  return <div className="flex items-center gap-2" aria-label="Talent Cona">
    <div className="relative size-11 shrink-0 rounded-full border-2 border-primary">
      <span className="absolute inset-[4px] rounded-full border-2 border-primary" />
      <span className="absolute inset-[9px] rounded-full border-2 border-brand-cyan" />
      <span className="absolute inset-[14px] rounded-full border-2 border-brand-orange" />
      <span className="absolute inset-[18px] rounded-full bg-primary" />
    </div>
    {!compact && <div className="text-[22px] font-semibold leading-[19px]"><div className="text-primary">Talent</div><div className="text-brand-cyan">Cona</div></div>}
  </div>;
}

function Sidebar({ collapsed, mobileOpen, onCollapse, onMobileClose }: { collapsed: boolean; mobileOpen: boolean; onCollapse: () => void; onMobileClose: () => void }) {
  return <>
    {mobileOpen && <button aria-label="Close navigation" className="fixed inset-0 z-30 bg-overlay md:hidden" onClick={onMobileClose} />}
    <aside className={cn("fixed bottom-0 left-0 top-[84px] z-40 flex flex-col border-r border-border bg-sidebar transition-[width,transform] duration-300 md:translate-x-0", collapsed ? "md:w-[86px]" : "md:w-[268px]", mobileOpen ? "w-[268px] translate-x-0" : "w-[268px] -translate-x-full")}>
      <Button variant="ghost" size="icon" aria-label="Close navigation" onClick={onMobileClose} className="absolute right-3 top-3 md:hidden"><X /></Button>
      <Button variant="default" size="icon" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={onCollapse} className="absolute -right-5 top-[159px] hidden size-10 rounded-full border-4 border-background shadow-none md:flex">
        {collapsed ? <ChevronRight /> : <ChevronLeft />}
      </Button>
      <nav className="flex-1 space-y-1 overflow-y-auto px-5 py-7">
        {navItems.map(([label, Icon]) => {
          const active = label === "Laptops";
          return <button key={label} title={collapsed ? label : undefined} onClick={onMobileClose} className={cn("flex h-14 w-full items-center gap-4 rounded-lg px-4 text-left text-[15px] font-medium transition-colors", active ? "bg-primary text-primary-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent", collapsed && "md:justify-center md:px-0")}>
            <Icon className="size-5 shrink-0" strokeWidth={1.8} />
            <span className={cn(collapsed && "md:hidden")}>{label}</span>
          </button>;
        })}
      </nav>
      <div className="p-5 pt-2">
        <Button variant="destructive" className={cn("h-14 w-full justify-start gap-4 px-4 text-base shadow-none", collapsed && "md:justify-center md:px-0")}><LogOut className="size-5"/><span className={cn(collapsed && "md:hidden")}>Logout</span></Button>
      </div>
    </aside>
  </>;
}

function LaptopForm({ laptop, onSave }: { laptop?: LaptopItem; onSave: (data: Omit<LaptopItem, "id" | "updated">) => void }) {
  const [status, setStatus] = useState<LaptopItem["status"]>(laptop?.status ?? "Pending");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave({ brand: String(data.get("brand")), model: String(data.get("model")), specs: String(data.get("specs")).split(",").map(v => v.trim()).filter(Boolean), amount: Number(data.get("amount")), status });
  }
  return <form onSubmit={submit} className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField label="Brand" name="brand" defaultValue={laptop?.brand} placeholder="e.g. Dell" />
      <FormField label="Model" name="model" defaultValue={laptop?.model} placeholder="e.g. XPS 13 Plus" />
    </div>
    <FormField label="Specifications" name="specs" defaultValue={laptop?.specs.join(", ")} placeholder="i7-1360P, 16GB, 512GB SSD" />
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField label="Amount ($)" name="amount" defaultValue={String(laptop?.amount ?? "")} placeholder="500" type="number" />
      <label className="space-y-2 text-sm font-semibold">Status<Select value={status} onValueChange={(value) => setStatus(value as LaptopItem["status"])}><SelectTrigger className="h-11 font-normal"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Published">Published</SelectItem><SelectItem value="Pending">Pending</SelectItem></SelectContent></Select></label>
    </div>
    <DialogFooter><Button type="submit" className="h-11 px-6">{laptop ? "Save Changes" : "Add Laptop"}</Button></DialogFooter>
  </form>;
}

function FormField({ label, name, defaultValue, placeholder, type = "text" }: { label: string; name: string; defaultValue?: string | undefined; placeholder: string; type?: string }) {
  return <label className="space-y-2 text-sm font-semibold">{label}<Input required name={name} type={type} min={type === "number" ? 1 : undefined} defaultValue={defaultValue} placeholder={placeholder} className="h-11 font-normal" /></label>;
}

function LaptopDashboard() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [laptops, setLaptops] = useState(initialLaptops);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [brand, setBrand] = useState("All");
  const [sort, setSort] = useState("updated");
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<LaptopItem>();
  const [deleting, setDeleting] = useState<LaptopItem>();

  const brands = [...new Set(laptops.map(item => item.brand))];
  const filtered = useMemo(() => laptops.filter(item => {
    const term = `${item.brand} ${item.model} ${item.specs.join(" ")}`.toLowerCase();
    return term.includes(query.toLowerCase()) && (status === "All" || item.status === status) && (brand === "All" || item.brand === brand);
  }).sort((a, b) => sort === "brand" ? a.brand.localeCompare(b.brand) : sort === "amount" ? a.amount - b.amount : b.updated.localeCompare(a.updated)), [laptops, query, status, brand, sort]);

  return <TooltipProvider delayDuration={250}>
    <div className="min-h-screen bg-background text-foreground">
      <header className="fixed inset-x-0 top-0 z-50 flex h-[84px] items-center justify-between border-b border-border bg-background px-5 md:px-8">
        <div className="flex items-center gap-3"><Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu /></Button><BrandLogo /></div>
        <div className="flex items-center gap-5">
          <Button variant="ghost" size="icon" className="relative rounded-full" aria-label="Notifications"><Bell className="size-6"/><span className="absolute right-2 top-2 size-2 rounded-full bg-destructive ring-2 ring-background" /></Button>
          <img src={avatar} alt="User profile" width={816} height={816} className="size-10 rounded-full object-cover ring-1 ring-border" />
        </div>
      </header>
      <Sidebar collapsed={collapsed} mobileOpen={mobileOpen} onCollapse={() => setCollapsed(v => !v)} onMobileClose={() => setMobileOpen(false)} />
      <main className={cn("min-h-screen pt-[84px] transition-[padding] duration-300", collapsed ? "md:pl-[86px]" : "md:pl-[268px]")}>
        <div className="mx-auto max-w-[1440px] px-5 py-9 lg:px-12 lg:py-12">
          <div className="mb-8 flex items-start justify-between gap-5">
            <div><h1 className="text-[32px] font-bold leading-tight">Laptops</h1><p className="mt-2 text-sm text-muted-foreground">Manage transactions, wallets, and loan repayments</p></div>
            <Button onClick={() => setAddOpen(true)} className="h-11 shrink-0 px-5 shadow-none"><span className="text-lg leading-none">+</span><span className="hidden sm:inline">Add Laptop</span><span className="sm:hidden">Add</span></Button>
          </div>
          <section aria-label="Laptop inventory">
            <div className="mb-6 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="relative w-full xl:max-w-[510px]"><Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search brand, model, SKU..." className="h-12 bg-card pl-11 shadow-none" /></div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FilterSelect value={status} onChange={setStatus} prefix="Status" options={["All", "Published", "Pending"]}/>
                <FilterSelect value={brand} onChange={setBrand} prefix="Brand" options={["All", ...brands]}/>
                <FilterSelect value={sort} onChange={setSort} prefix="Sort" options={["updated", "brand", "amount"]} labels={{ updated: "Last updated", brand: "Brand", amount: "Amount" }}/>
              </div>
            </div>
            <div className="overflow-hidden rounded-lg border border-border bg-card shadow-table">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[930px] border-collapse text-left">
                  <thead className="bg-table-header text-[12px] font-semibold uppercase text-muted-foreground"><tr><th className="w-[19%] px-6 py-4">Brand / Model</th><th className="w-[21%] px-6 py-4">Specs</th><th className="w-[15%] px-6 py-4">Amount</th><th className="w-[17%] px-6 py-4">Status</th><th className="w-[17%] px-6 py-4">Last Updated</th><th className="px-6 py-4">Actions</th></tr></thead>
                  <tbody key={`${query}-${status}-${brand}-${sort}`}>{filtered.map((item, index) => <tr key={item.id} className="animate-row-in border-t border-border text-sm" style={{ animationDelay: `${index * 70}ms` }}>
                    <td className="px-6 py-5"><div className="font-bold">{item.brand}</div><div className="mt-1 text-xs text-muted-foreground">{item.model}</div></td>
                    <td className="px-6 py-5"><div className="flex max-w-[190px] flex-wrap gap-1.5">{item.specs.map(spec => <span key={spec} className="rounded border border-chip-border bg-chip px-2 py-1 text-[11px] leading-none text-chip-foreground">{spec}</span>)}</div></td>
                    <td className="px-6 py-5 font-bold">${item.amount.toLocaleString()}</td>
                    <td className="px-6 py-5"><span className={cn("inline-flex rounded-full px-3 py-1 text-xs font-semibold", item.status === "Published" ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground")}>{item.status}</span></td>
                    <td className="px-6 py-5 text-muted-foreground">{item.updated}</td>
                    <td className="px-6 py-5"><div className="flex gap-2"><ActionButton label="Edit laptop" className="text-action-edit hover:bg-action-edit-soft" onClick={() => setEditing(item)}><Pencil /></ActionButton><ActionButton label="Delete laptop" className="text-destructive hover:bg-destructive-soft" onClick={() => setDeleting(item)}><Trash2 /></ActionButton></div></td>
                  </tr>)}</tbody>
                </table>
                {filtered.length === 0 && <div className="flex min-h-48 flex-col items-center justify-center text-center"><Search className="mb-3 size-7 text-muted-foreground"/><p className="font-semibold">No laptops found</p><p className="mt-1 text-sm text-muted-foreground">Try changing your search or filters.</p></div>}
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
    <Dialog open={addOpen} onOpenChange={setAddOpen}><DialogContent><DialogHeader><DialogTitle>Add Laptop</DialogTitle><DialogDescription>Add a laptop to the inventory.</DialogDescription></DialogHeader><LaptopForm onSave={data => { setLaptops(items => [...items, { ...data, id: Date.now(), updated: new Date().toISOString().slice(0, 10) }]); setAddOpen(false); }} /></DialogContent></Dialog>
    <Dialog open={Boolean(editing)} onOpenChange={open => !open && setEditing(undefined)}><DialogContent><DialogHeader><DialogTitle>Edit Laptop</DialogTitle><DialogDescription>Update the laptop details below.</DialogDescription></DialogHeader>{editing && <LaptopForm laptop={editing} onSave={data => { setLaptops(items => items.map(item => item.id === editing.id ? { ...item, ...data, updated: new Date().toISOString().slice(0, 10) } : item)); setEditing(undefined); }} />}</DialogContent></Dialog>
    <AlertDialog open={Boolean(deleting)} onOpenChange={open => !open && setDeleting(undefined)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete {deleting?.brand} {deleting?.model}?</AlertDialogTitle><AlertDialogDescription>This laptop will be permanently removed from the inventory. This action cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { if (deleting) setLaptops(items => items.filter(item => item.id !== deleting.id)); setDeleting(undefined); }}>Delete Laptop</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </TooltipProvider>;
}

function FilterSelect({ value, onChange, prefix, options, labels = {} }: { value: string; onChange: (v: string) => void; prefix: string; options: string[]; labels?: Record<string, string> }) {
  return <Select value={value} onValueChange={onChange}><SelectTrigger className="h-12 min-w-[130px] bg-card shadow-none"><span className="flex gap-1"><span>{prefix}:</span><SelectValue /></span></SelectTrigger><SelectContent>{options.map(option => <SelectItem key={option} value={option}>{labels[option] ?? option}</SelectItem>)}</SelectContent></Select>;
}

function ActionButton({ label, className, onClick, children }: { label: string; className: string; onClick: () => void; children: React.ReactNode }) {
  return <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" className={cn("size-9", className)} aria-label={label} onClick={onClick}>{children}</Button></TooltipTrigger><TooltipContent>{label}</TooltipContent></Tooltip>;
}